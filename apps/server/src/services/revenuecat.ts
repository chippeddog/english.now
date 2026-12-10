import {
	and,
	db,
	eq,
	isNull,
	lt,
	or,
	revenueCatSubscription,
} from "@english.now/db";
import { env } from "@english.now/env/server";
import { z } from "zod";

const subscriptionPage = z.object({
	items: z.array(
		z.object({
			store_subscription_identifier: z.union([
				z.string(),
				z.number().int().transform(String),
			]),
			store: z.string(),
			environment: z.string(),
			status: z.string(),
			gives_access: z.boolean(),
			ends_at: z.number().nullable(),
			current_period_ends_at: z.number().nullable(),
			entitlements: z.object({ items: z.array(z.object({ id: z.string() })) }),
		}),
	),
	next_page: z.string().nullable(),
});

type RevenueCatSubscription = z.infer<typeof subscriptionPage>["items"][number];

type GracePeriod = { transactionId: string; expiresAt: number };

export async function syncRevenueCatSubscription(
	userId: string,
	grace?: GracePeriod,
) {
	const environment = env.REVENUECAT_ENVIRONMENT;
	const syncedAt = new Date();
	const key = [
		revenueCatSubscription.userId,
		revenueCatSubscription.environment,
	];
	if (grace) {
		const graceDetails = {
			graceTransactionId: grace.transactionId,
			gracePeriodEnd: new Date(grace.expiresAt),
		};
		// Save the webhook deadline independently so overlapping customer lookups
		// cannot replace it with a snapshot that only has the regular period end.
		await db
			.insert(revenueCatSubscription)
			.values({ userId, environment, syncedAt: new Date(0), ...graceDetails })
			.onConflictDoUpdate({
				target: key,
				set: graceDetails,
				setWhere: or(
					isNull(revenueCatSubscription.gracePeriodEnd),
					lt(
						revenueCatSubscription.gracePeriodEnd,
						graceDetails.gracePeriodEnd,
					),
				),
			});
	}
	const base = "https://api.revenuecat.com";
	const path = `/v2/projects/${encodeURIComponent(env.REVENUECAT_PROJECT_ID ?? "")}/customers/${encodeURIComponent(userId)}/subscriptions`;
	let next: URL | null = new URL(
		`${path}?environment=${environment}&limit=100`,
		base,
	);
	const subscriptions: RevenueCatSubscription[] = [];
	const firstPage = next.href;
	const signal = AbortSignal.timeout(8_000);
	while (next) {
		if (next.origin !== base || next.pathname !== path) {
			throw new Error("Unexpected RevenueCat pagination URL");
		}
		const response = await fetch(next, {
			headers: { Authorization: `Bearer ${env.REVENUECAT_API_KEY}` },
			redirect: "error",
			signal,
		});
		if (response.status === 404 && next.href === firstPage) break;
		if (!response.ok)
			throw new Error(
				`RevenueCat subscriptions request failed (${response.status})`,
			);
		const page = subscriptionPage.parse(await response.json());
		subscriptions.push(...page.items);
		next = page.next_page ? new URL(page.next_page, base) : null;
	}

	let active: RevenueCatSubscription | undefined;
	let accessUntil = syncedAt.getTime();
	const [previous] = await db
		.select({
			transactionId: revenueCatSubscription.graceTransactionId,
			expiresAt: revenueCatSubscription.gracePeriodEnd,
		})
		.from(revenueCatSubscription)
		.where(
			and(
				eq(revenueCatSubscription.userId, userId),
				eq(revenueCatSubscription.environment, environment),
			),
		);
	for (const sub of subscriptions) {
		const isNativeStore =
			sub.store === "app_store" ||
			sub.store === "play_store" ||
			(environment === "sandbox" && sub.store === "test_store");
		if (
			!isNativeStore ||
			sub.environment !== environment ||
			!sub.gives_access ||
			!sub.entitlements.items.some(
				({ id }) => id === env.REVENUECAT_ENTITLEMENT_ID,
			)
		)
			continue;
		let end = sub.ends_at ?? sub.current_period_ends_at ?? 0;
		if (sub.status === "in_grace_period") {
			// RevenueCat reports access during grace even when the regular billing
			// period has ended. Keep the store's grace deadline across refreshes.
			if (
				previous?.transactionId === sub.store_subscription_identifier &&
				previous.expiresAt
			) {
				end = Math.max(end, previous.expiresAt.getTime());
			} else if (end <= syncedAt.getTime()) {
				end = syncedAt.getTime() + 60 * 60_000;
			}
		}
		if (end > accessUntil) {
			active = sub;
			accessUntil = end;
		}
	}

	const snapshot = {
		store: active?.store ?? null,
		status: active?.status ?? null,
		currentPeriodEnd: active?.current_period_ends_at
			? new Date(active.current_period_ends_at)
			: null,
		accessUntil: active ? new Date(accessUntil) : null,
		syncedAt,
	};
	// Preserve the latest lookup when a webhook and a client refresh overlap.
	await db
		.insert(revenueCatSubscription)
		.values({ userId, environment, ...snapshot })
		.onConflictDoUpdate({
			target: key,
			set: snapshot,
			setWhere: lt(revenueCatSubscription.syncedAt, syncedAt),
		});
}
