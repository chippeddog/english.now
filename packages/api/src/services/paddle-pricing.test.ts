import { describe, expect, it } from "vitest";
import {
	checkoutQuote,
	getFreeTrialDays,
	matchesQuote,
	type PaddlePlan,
	selectCatalogPrices,
} from "./paddle-pricing";

const monthly = {
	id: "pri_monthly",
	productId: "pro_main",
	status: "active",
	type: "standard",
	billingCycle: { interval: "month", frequency: 1 },
	quantity: { minimum: 1, maximum: 1 },
	customData: null,
};
const annual = {
	...monthly,
	id: "pri_yearly",
	billingCycle: { interval: "year", frequency: 1 },
};

describe("Paddle Pro catalog", () => {
	it("orders by billing cycle and never invents a missing plan", () => {
		expect(selectCatalogPrices([monthly, annual]).map((p) => p.key)).toEqual([
			"yearly",
			"monthly",
		]);
		const quarterly = {
			...monthly,
			id: "pri_quarterly",
			billingCycle: { interval: "month", frequency: 3 },
		};
		expect(
			selectCatalogPrices([
				monthly,
				quarterly,
				{ ...annual, billingCycle: { interval: "month", frequency: 12 } },
			]).map((p) => p.priceId),
		).toEqual(["pri_yearly", "pri_quarterly", "pri_monthly"]);
	});

	it("excludes one-offs, unsupported intervals, inactive, non-catalog, bulk and hidden prices", () => {
		expect(() =>
			selectCatalogPrices([
				{ ...monthly, billingCycle: null },
				{ ...monthly, billingCycle: { interval: "week", frequency: 1 } },
				{ ...monthly, status: "archived" },
				{ ...monthly, type: "custom" },
				{ ...monthly, quantity: { minimum: 2, maximum: 5 } },
				{ ...monthly, customData: { webCheckout: false } },
			]),
		).toThrow("No eligible");
	});

	it("requires a product selector when multiple products qualify", () => {
		const prices = [monthly, { ...annual, productId: "pro_other" }];
		expect(() => selectCatalogPrices(prices)).toThrow("PADDLE_PRODUCT_ID");
		expect(
			selectCatalogPrices(prices, "pro_main").map((p) => p.priceId),
		).toEqual([monthly.id]);
	});

	it("rejects ambiguous prices unless one is explicitly selected in Paddle", () => {
		const other = { ...monthly, id: "pri_alternative" };
		expect(() => selectCatalogPrices([monthly, other])).toThrow("webCheckout");
		expect(
			selectCatalogPrices([
				monthly,
				{ ...other, customData: { webCheckout: true } },
			])[0]?.priceId,
		).toBe(other.id);
	});

	it("derives trial length from Paddle without assuming a seven day trial", () => {
		expect(getFreeTrialDays(null)).toBeNull();
		expect(
			getFreeTrialDays({
				interval: "day",
				frequency: 7,
				unitPrice: { amount: "100" },
			}),
		).toBeNull();
		expect(
			getFreeTrialDays({
				interval: "day",
				frequency: 7,
				unitPriceOverrides: [{ unitPrice: { amount: "500" } }],
			}),
		).toBeNull();
		expect(getFreeTrialDays({ interval: "day", frequency: 10 })).toBe(10);
		expect(getFreeTrialDays({ interval: "week", frequency: 2 })).toBe(14);
	});
});

describe("checkout quote", () => {
	const plan: PaddlePlan = {
		key: "monthly",
		priceId: monthly.id,
		total: "895",
		totalFormatted: "€8.95",
		currencyCode: "EUR",
		trialDays: 7,
		discount: {
			id: "dsc_test",
			code: null,
			percent: null,
			amountFormatted: "€1.00",
			originalTotal: "995",
			originalTotalFormatted: "€9.95",
			cycles: 1,
		},
	};
	const quote = checkoutQuote(plan);
	it("accepts the same Paddle quote", () =>
		expect(matchesQuote(plan, quote)).toBe(true));
	it.each([
		{ total: "995" },
		{ currencyCode: "USD" },
		{ discountId: null },
		{ discountId: "dsc_other" },
		{ priceId: annual.id },
		{ trialDays: null },
		{ discountCycles: null },
		{ originalTotal: "1200" },
	])("rejects stale or altered checkout details %o", (changes) => {
		expect(matchesQuote(plan, { ...quote, ...changes })).toBe(false);
	});
});
