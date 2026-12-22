import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { getClientIp } from "@english.now/api/lib/client-ip";
import { matchesQuote } from "@english.now/api/services/paddle-pricing";
import {
	getCurrentSubscription,
	getSubscriptionSummaryForUser,
} from "@english.now/api/services/subscription";
import { auth } from "@english.now/auth";
import { db, eq, sql, subscription } from "@english.now/db";
import { capabilities, env } from "@english.now/env/server";
import {
	Environment,
	type EventEntity,
	EventName,
	Paddle,
	type SubscriptionNotification,
} from "@paddle/paddle-node-sdk";
import * as Sentry from "@sentry/node";
import { type Context, Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { jsonBodyLimit } from "@/middleware/body-limit";
import { rateLimit } from "@/middleware/rate-limit";
import {
	createPaddlePricing,
	InvalidDiscount,
} from "@/services/paddle-pricing";

type PaddleRouteEnv = {
	Variables: { session: typeof auth.$Infer.Session };
};

const paddleRoutes = new Hono<PaddleRouteEnv>();

const paddle =
	capabilities.paddle && env.PADDLE_API_KEY
		? new Paddle(env.PADDLE_API_KEY, {
				environment:
					env.PADDLE_ENVIRONMENT === "production"
						? Environment.production
						: Environment.sandbox,
			})
		: null;

paddleRoutes.use("*", async (c, next) => {
	if (!paddle) {
		return c.json({ error: "Billing is not configured" }, 404);
	}
	return next();
});

const requireAuth: MiddlewareHandler<PaddleRouteEnv> = async (c, next) => {
	const session = await auth.api.getSession({ headers: c.req.raw.headers });
	if (!session?.user?.id) {
		return c.json({ error: "Unauthorized" }, 401);
	}
	c.set("session", session);
	return next();
};

function isPrivateOrLocalIp(ip: string): boolean {
	const lower = ip.toLowerCase();
	if (lower === "::1" || lower === "localhost") return true;
	const v4 = lower.startsWith("::ffff:") ? lower.slice(7) : lower;
	if (isIP(v4) === 4) {
		const parts = v4.split(".").map(Number);
		const [a, b] = parts;
		if (a === 10 || a === 127 || a === 0) return true;
		if (a === 169 && b === 254) return true;
		if (a === 192 && b === 168) return true;
		if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
		if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true;
		return false;
	}
	if (isIP(lower) === 6) {
		return (
			lower.startsWith("fc") ||
			lower.startsWith("fd") ||
			lower.startsWith("fe80") ||
			lower === "::"
		);
	}
	return true;
}

function extractPublicClientIp(c: Context<PaddleRouteEnv>): string | undefined {
	const ip = getClientIp((name) => c.req.header(name));
	if (ip && isIP(ip) !== 0 && !isPrivateOrLocalIp(ip)) {
		return ip;
	}
	return undefined;
}

function signCheckout(userId: string, priceId: string) {
	return createHmac("sha256", env.BETTER_AUTH_SECRET)
		.update(
			JSON.stringify([
				"paddle-checkout",
				env.PADDLE_ENVIRONMENT,
				userId,
				priceId,
			]),
		)
		.digest("hex");
}

const environment = z.enum(["sandbox", "production"]);
const discountCode = z.string().trim().min(1).max(32);
const validateDiscountCodeInput = z.object({ environment, code: discountCode });
const amount = z.string().regex(/^\d+$/).max(20);
const checkoutInput = z.object({
	environment,
	key: z.enum(["monthly", "three_months", "yearly"]),
	discountCycles: z.number().int().positive().nullable(),
	originalTotal: amount.nullable(),
	priceId: z.string().regex(/^pri_[a-z0-9]{26}$/),
	discountId: z
		.string()
		.regex(/^dsc_[a-z0-9]{26}$/)
		.nullable(),
	code: discountCode.optional(),
	currencyCode: z.string().regex(/^[A-Z]{3}$/),
	total: amount,
	trialDays: z.number().int().positive().nullable(),
});

const getPrices = paddle
	? createPaddlePricing(paddle, env.PADDLE_PRODUCT_ID)
	: null;
const environmentError = {
	error: "Checkout environment does not match the billing server.",
};

function pricingError(c: Context<PaddleRouteEnv>, error: unknown) {
	if (error instanceof InvalidDiscount) {
		return c.json({ error: error.message, reason: error.reason }, 400);
	}
	console.error("[Paddle] Pricing request failed:", error);
	return c.json(
		{ error: "Paddle pricing is temporarily unavailable. Please try again." },
		502,
	);
}

async function sendPrices(c: Context<PaddleRouteEnv>, code?: string) {
	if (!getPrices) return c.json({ error: "Billing is not configured" }, 404);
	try {
		const plans = await getPrices({
			customerIpAddress: extractPublicClientIp(c),
			code,
		});
		c.header("Cache-Control", "private, no-store");
		return c.json({ plans });
	} catch (error) {
		return pricingError(c, error);
	}
}

paddleRoutes.get(
	"/prices",
	rateLimit({ max: 60, windowMs: 60_000, byIp: true }),
	(c) => {
		if (c.req.query("environment") !== env.PADDLE_ENVIRONMENT)
			return c.json(environmentError, 409);
		return sendPrices(c);
	},
);

paddleRoutes.post(
	"/discounts/validate",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 12, windowMs: 60_000 }),
	async (c) => {
		const parsed = validateDiscountCodeInput.safeParse(
			await c.req.json().catch(() => null),
		);
		if (!parsed.success)
			return c.json({ error: "Invalid discount code." }, 400);
		if (parsed.data.environment !== env.PADDLE_ENVIRONMENT)
			return c.json(environmentError, 409);
		return sendPrices(c, parsed.data.code);
	},
);

paddleRoutes.post(
	"/checkout",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 8, windowMs: 60_000 }),
	async (c) => {
		if (!paddle || !getPrices)
			return c.json({ error: "Billing is not configured" }, 404);
		const parsed = checkoutInput.safeParse(
			await c.req.json().catch(() => null),
		);
		if (!parsed.success)
			return c.json({ error: "Invalid checkout request" }, 400);
		if (parsed.data.environment !== env.PADDLE_ENVIRONMENT)
			return c.json(environmentError, 409);

		const { id: userId } = c.get("session").user;
		const summary = await getSubscriptionSummaryForUser(userId);
		if (summary.isPro)
			return c.json({ error: "Your account already has Pro access" }, 409);

		try {
			const [plan] = await getPrices({
				customerIpAddress: extractPublicClientIp(c),
				checkoutPriceId: parsed.data.priceId,
				code: parsed.data.code,
			});
			if (!plan || !matchesQuote(plan, parsed.data)) {
				return c.json(
					{ error: "This offer changed. Please review the latest prices." },
					409,
				);
			}
			const transaction = await paddle.transactions.create({
				items: [{ priceId: plan.priceId, quantity: 1 }],
				currencyCode: plan.currencyCode,
				...(plan.discount ? { discountId: plan.discount.id } : {}),
				customData: {
					userId,
					checkoutSignature: signCheckout(userId, plan.priceId),
				},
			});
			return c.json({ transactionId: transaction.id });
		} catch (error) {
			return pricingError(c, error);
		}
	},
);

paddleRoutes.post("/customer-portal", requireAuth, async (c) => {
	if (!paddle) return c.json({ error: "Billing is not configured" }, 404);

	const session = c.get("session");
	const currentSubscription = await getCurrentSubscription(session.user.id);
	const customerId = currentSubscription?.paddleCustomerId;

	if (!customerId) {
		return c.json({ error: "No Paddle customer found" }, 404);
	}

	try {
		const portalSession = await paddle.customerPortalSessions.create(
			customerId,
			currentSubscription?.paddleSubscriptionId
				? [currentSubscription.paddleSubscriptionId]
				: [],
		);

		return c.json({
			url: portalSession.urls.general.overview,
		});
	} catch (error) {
		console.error(
			"[Paddle Portal] Failed to create customer portal session:",
			error,
		);
		return c.json({ error: "Failed to create customer portal session" }, 500);
	}
});

const SUBSCRIPTION_EVENTS = new Set<string>([
	EventName.SubscriptionCreated,
	EventName.SubscriptionUpdated,
	EventName.SubscriptionActivated,
	EventName.SubscriptionTrialing,
	EventName.SubscriptionCanceled,
	EventName.SubscriptionPaused,
	EventName.SubscriptionResumed,
	EventName.SubscriptionPastDue,
]);

/**
 * Paddle Webhook Handler
 *
 * Receives webhook events from Paddle and updates the local subscription
 * table accordingly. The webhook secret is used to verify the signature
 * of each incoming request.
 */
paddleRoutes.post("/webhook", jsonBodyLimit, async (c) => {
	if (!paddle || !env.PADDLE_WEBHOOK_SECRET) {
		return c.json({ error: "Billing is not configured" }, 404);
	}

	const signature = c.req.header("paddle-signature");
	if (!signature) {
		return c.json({ error: "Missing Paddle-Signature header" }, 400);
	}

	const rawBody = await c.req.text();

	let event: EventEntity;
	try {
		event = await paddle.webhooks.unmarshal(
			rawBody,
			env.PADDLE_WEBHOOK_SECRET,
			signature,
		);
	} catch (e) {
		console.error("[Paddle Webhook] Signature verification failed:", e);
		return c.json({ error: "Invalid signature" }, 403);
	}

	try {
		if (SUBSCRIPTION_EVENTS.has(event.eventType)) {
			await upsertSubscription(
				event.data as SubscriptionNotification,
				new Date(event.occurredAt),
			);
		} else {
			console.log(`[Paddle Webhook] Unhandled event type: ${event.eventType}`);
		}
	} catch (e) {
		console.error("[Paddle Webhook] Error processing event:", e);
		return c.json({ error: "Webhook processing failed" }, 500);
	}

	return c.json({ received: true }, 200);
});

/**
 * Upserts a subscription record from a Paddle subscription notification.
 * The userId is extracted from customData that was passed during checkout.
 * Events older than the last applied one are ignored, since Paddle does not
 * guarantee delivery order.
 */
async function upsertSubscription(
	data: SubscriptionNotification,
	occurredAt: Date,
) {
	const priceId = data.items?.[0]?.price?.id ?? null;
	const [existing] = await db
		.select({ userId: subscription.userId })
		.from(subscription)
		.where(eq(subscription.paddleSubscriptionId, data.id))
		.limit(1);
	const customData = data.customData as Record<string, unknown> | null;
	const candidate = customData?.userId;
	const signature = customData?.checkoutSignature;
	const verifiedUserId =
		typeof candidate === "string" &&
		priceId &&
		typeof signature === "string" &&
		/^[a-f0-9]{64}$/.test(signature) &&
		timingSafeEqual(
			Buffer.from(signature, "hex"),
			Buffer.from(signCheckout(candidate, priceId), "hex"),
		)
			? candidate
			: null;
	const userId = existing?.userId ?? verifiedUserId;
	if (!userId) {
		const message = `[Paddle Webhook] No verified account binding for subscription ${data.id}`;
		console.error(message);
		Sentry.captureMessage(message, {
			level: "error",
			extra: { subscriptionId: data.id, customerId: data.customerId },
		});
		return;
	}

	const periodStart = data.currentBillingPeriod?.startsAt
		? new Date(data.currentBillingPeriod.startsAt)
		: null;
	const periodEnd = data.currentBillingPeriod?.endsAt
		? new Date(data.currentBillingPeriod.endsAt)
		: null;
	const canceledAt = data.canceledAt ? new Date(data.canceledAt) : null;
	const now = new Date();

	const result = await db
		.insert(subscription)
		.values({
			id: crypto.randomUUID(),
			userId,
			paddleSubscriptionId: data.id,
			paddleCustomerId: data.customerId,
			paddlePriceId: priceId,
			status: data.status,
			currentPeriodStart: periodStart,
			currentPeriodEnd: periodEnd,
			canceledAt,
			paddleEventOccurredAt: occurredAt,
		})
		.onConflictDoUpdate({
			target: subscription.paddleSubscriptionId,
			set: {
				status: data.status,
				paddlePriceId: priceId,
				currentPeriodStart: periodStart,
				currentPeriodEnd: periodEnd,
				canceledAt,
				paddleEventOccurredAt: occurredAt,
				updatedAt: now,
			},
			setWhere: sql`${subscription.paddleEventOccurredAt} is null or ${subscription.paddleEventOccurredAt} < ${occurredAt.toISOString()}::timestamp`,
		})
		.returning({ id: subscription.id });

	if (result.length === 0) {
		console.log(
			`[Paddle Webhook] Ignored stale event for subscription ${data.id} (${occurredAt.toISOString()})`,
		);
		return;
	}

	console.log(
		`[Paddle Webhook] Subscription ${data.id} upserted with status: ${data.status}`,
	);
}

export default paddleRoutes;
