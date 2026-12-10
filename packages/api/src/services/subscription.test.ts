import { describe, expect, it } from "vitest";
import {
	getSubscriptionSummary,
	type NativeSubscriptionRecord,
	type SubscriptionRecord,
} from "./subscription";

function sub(status: string): SubscriptionRecord {
	return {
		id: "sub",
		userId: "user",
		paddleSubscriptionId: "paddle-sub",
		paddleCustomerId: null,
		paddlePriceId: null,
		status,
		currentPeriodStart: null,
		currentPeriodEnd: null,
		canceledAt: null,
		paddleEventOccurredAt: null,
		createdAt: new Date(),
		updatedAt: new Date(),
	};
}

describe("getSubscriptionSummary", () => {
	it("is Pro only for active or trialing subscriptions when billing is on", () => {
		expect(getSubscriptionSummary(sub("active"), true).isPro).toBe(true);
		expect(getSubscriptionSummary(sub("trialing"), true).isPro).toBe(true);
		expect(getSubscriptionSummary(sub("past_due"), true).isPro).toBe(false);
		expect(getSubscriptionSummary(sub("canceled"), true).isPro).toBe(false);
		expect(getSubscriptionSummary(null, true)).toMatchObject({
			isPro: false,
			plan: "free",
		});
	});

	it("gives everyone full access on self-hosted instances without billing", () => {
		expect(getSubscriptionSummary(null, false)).toMatchObject({
			isPro: true,
			plan: "pro",
		});
	});

	it("preserves access when either billing provider still covers the account", () => {
		const native: NativeSubscriptionRecord = {
			userId: "user",
			environment: "production",
			store: "app_store",
			status: "trialing",
			currentPeriodEnd: new Date(2_000),
			accessUntil: new Date(2_000),
			graceTransactionId: null,
			gracePeriodEnd: null,
			syncedAt: new Date(1_000),
		};
		expect(
			getSubscriptionSummary(sub("canceled"), true, native, 1_500),
		).toMatchObject({
			isPro: true,
			provider: "app_store",
			status: "trialing",
		});
		expect(
			getSubscriptionSummary(sub("active"), true, native, 2_000),
		).toMatchObject({
			isPro: true,
			provider: "paddle",
		});
		expect(getSubscriptionSummary(null, true, native, 2_000).isPro).toBe(false);
	});
});
