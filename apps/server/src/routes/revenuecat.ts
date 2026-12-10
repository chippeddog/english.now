import { createHash, timingSafeEqual } from "node:crypto";
import { getSubscriptionSummaryForUser } from "@english.now/api/services/subscription";
import { auth } from "@english.now/auth";
import { db, inArray, user } from "@english.now/db";
import { capabilities, env } from "@english.now/env/server";
import { Hono } from "hono";
import { z } from "zod";
import { jsonBodyLimit } from "@/middleware/body-limit";
import { rateLimit } from "@/middleware/rate-limit";
import { syncRevenueCatSubscription } from "@/services/revenuecat";

const revenueCatRoutes = new Hono<{
	Variables: { session: typeof auth.$Infer.Session };
}>();

revenueCatRoutes.use("*", async (c, next) => {
	if (!capabilities.revenueCat)
		return c.json({ error: "Native billing is not configured" }, 404);
	return next();
});

revenueCatRoutes.post(
	"/sync",
	jsonBodyLimit,
	async (c, next) => {
		const session = await auth.api.getSession({ headers: c.req.raw.headers });
		if (!session) return c.json({ error: "Unauthorized" }, 401);
		const expected = z
			.object({ userId: z.string().min(1).max(255) })
			.safeParse(await c.req.json().catch(() => null));
		if (!expected.success) return c.json({ error: "Invalid account" }, 400);
		if (expected.data.userId !== session.user.id) {
			return c.json({ error: "Your account changed" }, 409);
		}
		c.set("session", session);
		return next();
	},
	rateLimit({ max: 8, windowMs: 60_000 }),
	async (c) => {
		const userId = c.get("session").user.id;
		await syncRevenueCatSubscription(userId);
		return c.json(await getSubscriptionSummaryForUser(userId));
	},
);

const webhook = z.object({
	event: z.object({
		type: z.string(),
		environment: z.string().nullish(),
		store: z.string().nullish(),
		transaction_id: z.string().nullish(),
		grace_period_expiration_at_ms: z.number().int().positive().nullish(),
		app_user_id: z.string().nullish(),
		original_app_user_id: z.string().nullish(),
		aliases: z.array(z.string()).nullish(),
		transferred_from: z.array(z.string()).nullish(),
		transferred_to: z.array(z.string()).nullish(),
	}),
});

function digest(value: string) {
	return createHash("sha256").update(value).digest();
}

revenueCatRoutes.post("/webhook", jsonBodyLimit, async (c) => {
	const secret = env.REVENUECAT_WEBHOOK_SECRET;
	if (
		!secret ||
		!timingSafeEqual(
			digest(c.req.header("Authorization") ?? ""),
			digest(`Bearer ${secret}`),
		)
	) {
		return c.json({ error: "Invalid webhook authorization" }, 401);
	}
	const parsed = webhook.safeParse(await c.req.json().catch(() => null));
	if (!parsed.success) return c.json({ error: "Invalid webhook event" }, 400);
	const { event } = parsed.data;
	if (
		event.type === "TEST" ||
		(event.environment &&
			event.environment.toLowerCase() !== env.REVENUECAT_ENVIRONMENT) ||
		(event.store &&
			!["APP_STORE", "PLAY_STORE", "TEST_STORE"].includes(event.store))
	) {
		return c.json({ received: true });
	}

	// Transfers require reconciling both accounts. Re-read RevenueCat instead of
	// applying the event payload so delayed or retried events see current access.
	const ids = [
		...new Set(
			[
				event.app_user_id,
				event.original_app_user_id,
				...(event.aliases ?? []),
				...(event.transferred_from ?? []),
				...(event.transferred_to ?? []),
			].filter((id): id is string => !!id && !id.startsWith("$RCAnonymousID:")),
		),
	];
	if (ids.length) {
		const users = await db
			.select({ id: user.id })
			.from(user)
			.where(inArray(user.id, ids));
		const grace =
			event.type === "BILLING_ISSUE" &&
			event.transaction_id &&
			event.grace_period_expiration_at_ms
				? {
						transactionId: event.transaction_id,
						expiresAt: event.grace_period_expiration_at_ms,
					}
				: undefined;
		await Promise.all(
			users.map(({ id }) => syncRevenueCatSubscription(id, grace)),
		);
	}
	return c.json({ received: true });
});

export default revenueCatRoutes;
