import {
	type DiscountValidationReason,
	findDiscountByCode,
	normalizeDiscountCode,
	type SelectedPaddleDiscount,
	selectAutomaticDiscounts,
} from "@english.now/api/services/paddle-discounts";
import {
	getFreeTrialDays,
	type PaddlePlan,
	selectCatalogPrices,
} from "@english.now/api/services/paddle-pricing";
import type {
	CurrencyCode,
	Paddle,
	PricingPreview,
} from "@paddle/paddle-node-sdk";

const discountMessages: Record<DiscountValidationReason, string> = {
	expired: "This discount code has expired.",
	usage_limit_reached: "This discount code has reached its redemption limit.",
	not_eligible: "This discount code doesn't apply to the available plans.",
	disabled: "This discount code cannot be redeemed at checkout.",
	not_found: "Invalid discount code.",
};

export class InvalidDiscount extends Error {
	constructor(readonly reason: DiscountValidationReason) {
		super(discountMessages[reason]);
	}
}

// Cache only catalog metadata, never a customer's location, totals, or entered code.
function cacheCatalog<T>(load: () => Promise<T>) {
	let pending: Promise<T> | undefined;
	let expiresAt = 0;
	return (fresh: boolean) => {
		if (!fresh && pending && Date.now() < expiresAt) return pending;
		const request = load().catch((error) => {
			if (pending === request) pending = undefined;
			throw error;
		});
		expiresAt = Date.now() + 30_000;
		pending = request;
		return request;
	};
}

function findItem(preview: PricingPreview, priceId: string) {
	const item = preview.details.lineItems.find(
		(line) => line.price.id === priceId,
	);
	if (
		!item ||
		item.product.status !== "active" ||
		item.price.status !== "active" ||
		!/^\d+$/.test(item.totals.total) ||
		!item.formattedTotals.total
	) {
		throw new Error("Paddle returned an unavailable or incomplete price.");
	}
	return item;
}

export function createPaddlePricing(paddle: Paddle, productId?: string) {
	const getCatalog = cacheCatalog(async () => {
		const prices = await Array.fromAsync(
			paddle.prices.list({
				status: ["active"],
				type: ["standard"],
				recurring: true,
				...(productId ? { productId: [productId] } : {}),
				perPage: 100,
			}),
		);
		return selectCatalogPrices(prices, productId);
	});

	const getPromotions = cacheCatalog(async () => {
		const promotions = [];
		for await (const discount of paddle.discounts.list({
			status: ["active"],
			mode: "standard",
			perPage: 100,
		})) {
			if (discount.customData?.autoApply === true) promotions.push(discount);
		}
		return promotions;
	});

	return async function getPrices(
		options: {
			customerIpAddress?: string;
			code?: string;
			checkoutPriceId?: string;
		} = {},
	) {
		const { customerIpAddress, checkoutPriceId } = options;
		const fresh = Boolean(checkoutPriceId);
		const code =
			options.code === undefined ? null : normalizeDiscountCode(options.code);
		if (options.code !== undefined && !code)
			throw new InvalidDiscount("not_found");

		const [catalog, promotions, matches] = await Promise.all([
			getCatalog(fresh),
			getPromotions(fresh),
			code
				? paddle.discounts
						.list({ code: [code], status: ["active"], mode: "standard" })
						.next()
				: [],
		]);
		const plans = catalog.filter(
			(plan) => !checkoutPriceId || plan.priceId === checkoutPriceId,
		);
		if (!plans.length) return [];
		const ids = plans.map((plan) => plan.priceId);
		const products = Object.fromEntries(
			plans.map((plan) => [plan.priceId, plan.productId]),
		);
		const discountsByPriceId = selectAutomaticDiscounts(
			promotions,
			ids,
			products,
		);
		if (code) {
			const result = findDiscountByCode(matches, code, ids, products);
			if (!result.ok) throw new InvalidDiscount(result.reason);
			for (const priceId of result.discount.eligiblePriceIds) {
				discountsByPriceId[priceId] = result.discount;
			}
		}

		function preview(
			priceIds: string[],
			discount?: SelectedPaddleDiscount,
			currencyCode?: CurrencyCode,
		) {
			return paddle.pricingPreview.preview({
				items: priceIds.map((priceId) => ({ priceId, quantity: 1 })),
				...(customerIpAddress ? { customerIpAddress } : {}),
				...(discount ? { discountId: discount.id } : {}),
				...(currencyCode ? { currencyCode } : {}),
			});
		}

		// Each offer is a separate purchase. A flat discount on a multi-item
		// preview would be split across its lines by Paddle.
		const regularPrices = new Map<
			CurrencyCode | undefined,
			Promise<PricingPreview>
		>();
		return Promise.all(
			plans.map(async ({ key, priceId }) => {
				const offer = discountsByPriceId[priceId];
				const currency =
					offer?.type !== "percentage" && offer?.currencyCode
						? (offer.currencyCode as CurrencyCode)
						: undefined;
				let regular = regularPrices.get(currency);
				if (!regular) {
					regular = preview(ids, undefined, currency);
					regularPrices.set(currency, regular);
				}
				const [base, discounted] = await Promise.all([
					regular,
					offer ? preview([priceId], offer, currency) : null,
				]);
				const current = discounted ?? base;
				const item = findItem(current, priceId);
				const plan = {
					key,
					priceId,
					currencyCode:
						current.currencyCode ?? item.price.unitPrice.currencyCode,
					total: item.totals.total,
					totalFormatted: item.formattedTotals.total,
					trialDays: getFreeTrialDays(item.price.trialPeriod),
				};
				if (!offer) return { ...plan, discount: null };
				const applied = item.discounts.find(
					(entry) => entry.discount.id === offer.id,
				);
				const before = findItem(base, priceId);
				const baseCurrency =
					base.currencyCode ?? before.price.unitPrice.currencyCode;
				if (
					!applied ||
					baseCurrency !== plan.currencyCode ||
					(currency && currency !== plan.currencyCode) ||
					Number(before.totals.total) <= Number(item.totals.total)
				) {
					throw new InvalidDiscount("not_eligible");
				}
				return {
					...plan,
					discount: {
						id: offer.id,
						code: offer.code,
						percent:
							applied.discount.type === "percentage"
								? applied.discount.amount
								: null,
						amountFormatted: applied.formattedTotal,
						originalTotal: before.totals.total,
						originalTotalFormatted: before.formattedTotals.total,
						cycles: applied.discount.recur
							? applied.discount.maximumRecurringIntervals
							: 1,
					},
				} satisfies PaddlePlan;
			}),
		);
	};
}
