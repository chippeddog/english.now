import { describe, expect, it } from "vitest";
import {
	findDiscountByCode,
	getEligiblePriceIds,
	normalizeDiscountCode,
	type PaddleDiscountCandidate,
	selectAutomaticDiscounts,
} from "./paddle-discounts";

const PRICE_MONTHLY = "pri_monthly";
const PRICE_3M = "pri_3m";
const PRICE_YEARLY = "pri_yearly";
const PRODUCT_PRO = "pro_main";

const ALLOWED_PRICES = [PRICE_MONTHLY, PRICE_3M, PRICE_YEARLY];
const PRICE_TO_PRODUCT: Record<string, string> = {
	[PRICE_MONTHLY]: PRODUCT_PRO,
	[PRICE_3M]: PRODUCT_PRO,
	[PRICE_YEARLY]: PRODUCT_PRO,
};

const NOW = Date.parse("2026-12-21T12:00:00.000Z");

function makeDiscount(
	overrides: Partial<PaddleDiscountCandidate> = {},
): PaddleDiscountCandidate {
	return {
		id: "dsc_01active1234567890abcdef",
		status: "active",
		mode: "standard",
		description: "Holiday 20% off",
		enabledForCheckout: true,
		code: "HOLIDAY20",
		type: "percentage",
		amount: "20",
		currencyCode: null,
		recur: false,
		maximumRecurringIntervals: null,
		usageLimit: null,
		timesUsed: 0,
		restrictTo: null,
		expiresAt: null,
		customData: { autoApply: true },
		createdAt: "2026-12-20T10:00:00.000Z",
		updatedAt: "2026-12-20T10:00:00.000Z",
		...overrides,
	};
}

describe("normalizeDiscountCode", () => {
	it("trims and uppercases valid alphanumeric codes", () => {
		expect(normalizeDiscountCode("  save20  ")).toBe("SAVE20");
		expect(normalizeDiscountCode("bf2026")).toBe("BF2026");
	});

	it("rejects empty, non-alphanumeric, or overly long codes", () => {
		expect(normalizeDiscountCode("")).toBeNull();
		expect(normalizeDiscountCode("   ")).toBeNull();
		expect(normalizeDiscountCode("SAVE-20")).toBeNull();
		expect(normalizeDiscountCode("SAVE 20")).toBeNull();
		expect(normalizeDiscountCode("A".repeat(33))).toBeNull();
	});
});

describe("getEligiblePriceIds", () => {
	it("returns all allowed prices when restrictTo is null or empty", () => {
		expect(
			getEligiblePriceIds(
				{ restrictTo: null },
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
			),
		).toEqual(ALLOWED_PRICES);
		expect(
			getEligiblePriceIds({ restrictTo: [] }, ALLOWED_PRICES, PRICE_TO_PRODUCT),
		).toEqual(ALLOWED_PRICES);
	});

	it("matches both specific price IDs and parent product IDs", () => {
		expect(
			getEligiblePriceIds(
				{ restrictTo: [PRICE_YEARLY] },
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
			),
		).toEqual([PRICE_YEARLY]);

		expect(
			getEligiblePriceIds(
				{ restrictTo: [PRODUCT_PRO] },
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
			),
		).toEqual(ALLOWED_PRICES);

		expect(
			getEligiblePriceIds(
				{ restrictTo: ["pri_other", "pro_other"] },
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
			),
		).toEqual([]);
	});
});

describe("selectAutomaticDiscounts", () => {
	it("applies a single active standard discount across eligible prices without exposing code", () => {
		const discount = makeDiscount();
		const result = selectAutomaticDiscounts(
			[discount],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result[PRICE_MONTHLY]?.code).toBeNull();
		expect(result[PRICE_YEARLY]?.id).toBe(discount.id);
		expect(result[PRICE_3M]?.id).toBe(discount.id);
		expect(result[PRICE_MONTHLY]?.id).toBe(discount.id);
	});

	it("maps plan-restricted discounts only to matching plans", () => {
		const yearlyDiscount = makeDiscount({
			id: "dsc_yearly",
			restrictTo: [PRICE_YEARLY],
		});
		const threeMonthDiscount = makeDiscount({
			id: "dsc_3m",
			restrictTo: [PRICE_3M],
		});

		const result = selectAutomaticDiscounts(
			[yearlyDiscount, threeMonthDiscount],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result[PRICE_YEARLY]?.id).toBe("dsc_yearly");
		expect(result[PRICE_3M]?.id).toBe("dsc_3m");
		expect(result[PRICE_MONTHLY]).toBeUndefined();
	});

	it("prefers the most recently updated discount when multiple overlap", () => {
		const older = makeDiscount({
			id: "dsc_older",
			updatedAt: "2026-12-01T00:00:00.000Z",
		});
		const newer = makeDiscount({
			id: "dsc_newer",
			updatedAt: "2026-12-21T00:00:00.000Z",
		});

		const result = selectAutomaticDiscounts(
			[older, newer],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result[PRICE_YEARLY]?.id).toBe("dsc_newer");
	});

	it("respects customData.autoApply opt-out and opt-in flags", () => {
		const privateCode = makeDiscount({
			id: "dsc_private",
			customData: { autoApply: false },
			updatedAt: "2026-12-21T10:00:00.000Z",
		});
		const publicPromo = makeDiscount({
			id: "dsc_public",
			customData: { autoApply: true },
			updatedAt: "2026-12-10T00:00:00.000Z",
		});
		const untaggedNewer = makeDiscount({
			id: "dsc_untagged",
			customData: null,
			updatedAt: "2026-12-21T09:00:00.000Z",
		});

		const result = selectAutomaticDiscounts(
			[privateCode, publicPromo, untaggedNewer],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result[PRICE_YEARLY]?.id).toBe("dsc_public");
	});

	it("never promotes untagged private codes or disabled internal offers", () => {
		const result = selectAutomaticDiscounts(
			[
				makeDiscount({ customData: null }),
				makeDiscount({
					customData: null,
					enabledForCheckout: false,
					code: null,
				}),
				makeDiscount({ customData: { autoApply: false } }),
			],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);
		expect(result).toEqual({});
	});

	it("ignores expired, usage-exhausted, non-active, and custom discounts", () => {
		const expired = makeDiscount({
			id: "dsc_expired",
			expiresAt: "2026-12-20T00:00:00.000Z",
		});
		const exhausted = makeDiscount({
			id: "dsc_exhausted",
			usageLimit: 10,
			timesUsed: 10,
		});
		const archived = makeDiscount({
			id: "dsc_archived",
			status: "archived",
		});
		const custom = makeDiscount({
			id: "dsc_custom",
			mode: "custom",
		});

		const result = selectAutomaticDiscounts(
			[expired, exhausted, archived, custom],
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result).toEqual({});
	});
});

describe("findDiscountByCode", () => {
	it("matches codes case-insensitively and returns code in public payload", () => {
		const discount = makeDiscount({ code: "SAVE30", amount: "30" });
		const result = findDiscountByCode(
			[discount],
			" save30 ",
			ALLOWED_PRICES,
			PRICE_TO_PRODUCT,
			NOW,
		);

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.discount.id).toBe(discount.id);
			expect(result.discount.code).toBe("SAVE30");
			expect(result.discount.eligiblePriceIds).toEqual(ALLOWED_PRICES);
		}
	});

	it("returns specific rejection reasons for invalid discount states", () => {
		expect(
			findDiscountByCode(
				[makeDiscount({ enabledForCheckout: false, code: "INTERNAL" })],
				"INTERNAL",
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
				NOW,
			),
		).toEqual({ ok: false, reason: "disabled" });

		expect(
			findDiscountByCode(
				[
					makeDiscount({
						code: "EXPIRED",
						expiresAt: "2026-12-01T00:00:00.000Z",
					}),
				],
				"EXPIRED",
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
				NOW,
			),
		).toEqual({ ok: false, reason: "expired" });

		expect(
			findDiscountByCode(
				[makeDiscount({ code: "MAXED", usageLimit: 5, timesUsed: 5 })],
				"MAXED",
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
				NOW,
			),
		).toEqual({ ok: false, reason: "usage_limit_reached" });

		expect(
			findDiscountByCode(
				[makeDiscount({ code: "OTHERPLAN", restrictTo: ["pri_unrelated"] })],
				"OTHERPLAN",
				ALLOWED_PRICES,
				PRICE_TO_PRODUCT,
				NOW,
			),
		).toEqual({ ok: false, reason: "not_eligible" });
	});
});
