import assert from "node:assert/strict";
import { test } from "node:test";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { createPaddlePricing } from "./paddle-pricing";

const price = {
	id: "pri_monthly",
	product_id: "pro_main",
	status: "active",
	type: "standard",
	billing_cycle: { interval: "month", frequency: 1 },
	trial_period: { interval: "week", frequency: 1 },
	quantity: { minimum: 1, maximum: 1 },
	unit_price: { amount: "1000", currency_code: "USD" },
};
const discount = {
	id: "dsc_code",
	type: "flat",
	amount: "200",
	currency_code: "USD",
	status: "active",
	mode: "standard",
	code: "SUMMER",
	enabled_for_checkout: true,
	restrict_to: ["pro_main"],
	recur: true,
	maximum_recurring_intervals: 2,
	description: "Private campaign",
};
const paddle = new Paddle("dummy", { environment: Environment.sandbox });
const list = (items: unknown[]) =>
	Response.json({ data: items, meta: { pagination: { has_more: false } } });

test("Paddle SDK maps a localized price and a restricted code, then checks it again at checkout", async (t) => {
	let redeemed = false;
	let catalogReads = 0;
	const previews: Record<string, unknown>[] = [];
	t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
		const { pathname, searchParams } = new URL(url);
		if (pathname === "/prices") {
			catalogReads++;
			assert.equal(searchParams.get("recurring"), "true");
			assert.equal(searchParams.get("product_id"), price.product_id);
			return list([price]);
		}
		if (pathname === "/discounts") {
			assert.equal(searchParams.get("status"), "active");
			if (searchParams.has("code"))
				assert.equal(searchParams.get("code"), "SUMMER");
			return list(redeemed ? [] : [discount]);
		}
		assert.equal(pathname, "/pricing-preview");
		const body = JSON.parse(String(init.body));
		previews.push(body);
		assert.deepEqual(body.items, [{ price_id: price.id, quantity: 1 }]);
		assert.equal(body.customer_ip_address, "203.0.113.5");
		const discounted = body.discount_id === discount.id;
		const usd = body.currency_code === "USD";
		const totals = { total: discounted ? "800" : usd ? "1000" : "950" };
		const formatted = {
			total: discounted ? "$8.00" : usd ? "$10.00" : "€9.50",
		};
		return Response.json({
			data: {
				currency_code: usd ? "USD" : "EUR",
				details: {
					line_items: [
						{
							price,
							product: { id: price.product_id, status: "active" },
							totals,
							formatted_totals: formatted,
							unit_totals: totals,
							formatted_unit_totals: formatted,
							discounts: discounted
								? [{ discount, total: "200", formatted_total: "$2.00" }]
								: [],
						},
					],
				},
			},
		});
	});
	const getPrices = createPaddlePricing(paddle, price.product_id);
	const location = { customerIpAddress: "203.0.113.5" };
	const [regular] = await getPrices(location);
	assert.equal(regular?.totalFormatted, "€9.50");
	assert.equal(regular?.discount, null);
	assert.equal(regular?.trialDays, 7);
	const [offer] = await getPrices({ ...location, code: " summer " });
	assert.equal(offer?.currencyCode, "USD");
	assert.equal(offer?.discount?.originalTotalFormatted, "$10.00");
	assert.equal(offer?.discount?.cycles, 2);
	assert.equal(offer?.totalFormatted, "$8.00");
	assert.equal(previews.find((p) => p.discount_id)?.currency_code, "USD");
	assert.equal(catalogReads, 1);
	assert.doesNotMatch(JSON.stringify(offer), /Private campaign/);
	redeemed = true;
	await assert.rejects(
		getPrices({ ...location, code: "SUMMER", checkoutPriceId: price.id }),
		/Invalid discount/,
	);
	assert.equal(catalogReads, 2);
	assert.deepEqual(await getPrices({ checkoutPriceId: "pri_other" }), []);
});

test("a denied Paddle request never falls back to fabricated or stale offers", async (t) => {
	t.mock.method(globalThis, "fetch", async () =>
		Response.json(
			{
				error: { code: "forbidden", detail: "Missing permission" },
			},
			{ status: 403 },
		),
	);
	await assert.rejects(createPaddlePricing(paddle)(), /Missing permission/);
});
