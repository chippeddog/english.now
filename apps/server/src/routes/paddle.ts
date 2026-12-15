import { createHmac, timingSafeEqual } from "node:crypto";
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
import { Hono } from "hono";
import { z } from "zod";
import { jsonBodyLimit } from "@/middleware/body-limit";
import { rateLimit } from "@/middleware/rate-limit";

const paddleRoutes = new Hono<{
	Variables: { session: typeof auth.$Infer.Session };
}>();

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

const allowedPrices =
	env.PADDLE_ENVIRONMENT === "production"
		? [env.PADDLE_PRICE_MONTHLY, env.PADDLE_PRICE_3M, env.PADDLE_PRICE_YEARLY]
		: [
				env.PADDLE_PRICE_MONTHLY ?? "pri_01kh1nvx0wzte3e2eh167dmpn1",
				env.PADDLE_PRICE_3M ?? "pri_01kh1nxwx4xjmzas0fgwkvjb1k",
				env.PADDLE_PRICE_YEARLY ?? "pri_01kh1nxwx4xjmzas0fgwkvjb1k",
			];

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

const checkoutInput = z.object({
	environment: z.enum(["sandbox", "production"]),
	priceId: z
		.string()
		.regex(/^pri_[a-z0-9]+$/)
		.max(64),
});

paddleRoutes.post(
	"/checkout",
	jsonBodyLimit,
	async (c, next) => {
		const session = await auth.api.getSession({ headers: c.req.raw.headers });
		if (!session) return c.json({ error: "Unauthorized" }, 401);
		c.set("session", session);
		return next();
	},
	rateLimit({ max: 8, windowMs: 60_000 }),
	async (c) => {
		if (!paddle) return c.json({ error: "Billing is not configured" }, 404);
		const parsed = checkoutInput.safeParse(
			await c.req.json().catch(() => null),
		);
		if (!parsed.success)
			return c.json({ error: "Invalid checkout request" }, 400);
		if (parsed.data.environment !== env.PADDLE_ENVIRONMENT) {
			return c.json(
				{ error: "Checkout environment does not match the billing server" },
				409,
			);
		}
		if (!allowedPrices.includes(parsed.data.priceId)) {
			return c.json({ error: "This plan is unavailable" }, 400);
		}
		const { priceId } = parsed.data;
		const { id: userId } = c.get("session").user;
		const summary = await getSubscriptionSummaryForUser(userId);
		if (summary.isPro)
			return c.json({ error: "Your account already has Pro access" }, 409);
		const transaction = await paddle.transactions.create({
			items: [{ priceId, quantity: 1 }],
			customData: { userId, checkoutSignature: signCheckout(userId, priceId) },
		});
		return c.json({ transactionId: transaction.id });
	},
);

paddleRoutes.post("/customer-portal", async (c) => {
	if (!paddle) return c.json({ error: "Billing is not configured" }, 404);

	const session = await auth.api.getSession({
		headers: c.req.raw.headers,
	});

	if (!session?.user?.id) {
		return c.json({ error: "Unauthorized" }, 401);
	}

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
