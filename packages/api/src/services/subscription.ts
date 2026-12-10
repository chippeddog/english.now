import {
	and,
	db,
	desc,
	eq,
	revenueCatSubscription,
	sql,
	subscription,
} from "@english.now/db";
import { capabilities, env } from "@english.now/env/server";

export type SubscriptionRecord = typeof subscription.$inferSelect;
export type NativeSubscriptionRecord =
	typeof revenueCatSubscription.$inferSelect;

export type SubscriptionSummary = {
	status: string | null;
	provider: "paddle" | "app_store" | "play_store" | "test_store" | null;
	isPro: boolean;
	plan: "free" | "pro";
	currentPeriodEnd: Date | null;
	canceledAt: Date | null;
};

export function getSubscriptionSummary(
	sub: SubscriptionRecord | null,
	billingEnabled: boolean = capabilities.billing,
	native: NativeSubscriptionRecord | null = null,
	now = Date.now(),
): SubscriptionSummary {
	const paddleIsPro = sub?.status === "active" || sub?.status === "trialing";
	const nativeIsPro =
		!!native?.accessUntil && native.accessUntil.getTime() > now;
	const useNative = nativeIsPro && !paddleIsPro;
	// Self-hosted instances without billing give every learner full access.
	const isPro = !billingEnabled || paddleIsPro || nativeIsPro;
	const nativeStore = native?.store;

	return {
		status: useNative ? native.status : (sub?.status ?? null),
		provider:
			useNative &&
			(nativeStore === "app_store" ||
				nativeStore === "play_store" ||
				nativeStore === "test_store")
				? nativeStore
				: sub
					? "paddle"
					: null,
		isPro,
		plan: isPro ? "pro" : "free",
		currentPeriodEnd: useNative
			? native.currentPeriodEnd
			: (sub?.currentPeriodEnd ?? null),
		canceledAt: useNative ? null : (sub?.canceledAt ?? null),
	};
}

export async function getCurrentSubscription(userId: string) {
	const [sub] = await db
		.select()
		.from(subscription)
		.where(eq(subscription.userId, userId))
		.orderBy(
			sql`CASE
				WHEN ${subscription.status} = 'active' THEN 0
				WHEN ${subscription.status} = 'trialing' THEN 1
				WHEN ${subscription.status} = 'paused' THEN 2
				WHEN ${subscription.status} = 'past_due' THEN 3
				WHEN ${subscription.status} = 'canceled' THEN 4
				ELSE 5
			END`,
			desc(subscription.createdAt),
		)
		.limit(1);

	return sub ?? null;
}

export async function getSubscriptionSummaryForUser(userId: string) {
	const [currentSubscription, [native]] = await Promise.all([
		getCurrentSubscription(userId),
		capabilities.revenueCat
			? db
					.select()
					.from(revenueCatSubscription)
					.where(
						and(
							eq(revenueCatSubscription.userId, userId),
							eq(
								revenueCatSubscription.environment,
								env.REVENUECAT_ENVIRONMENT,
							),
						),
					)
			: [],
	]);
	return getSubscriptionSummary(
		currentSubscription,
		capabilities.billing,
		native,
	);
}
