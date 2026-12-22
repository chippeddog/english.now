export const billingMonths = {
	yearly: 12,
	three_months: 3,
	monthly: 1,
} as const;
export type PaidPlanKey = keyof typeof billingMonths;

type Period = { interval: string; frequency: number };
type CatalogPrice = {
	id: string;
	productId: string;
	status: string;
	type: string;
	billingCycle: Period | null;
	quantity: { minimum: number; maximum: number };
	customData: Record<string, unknown> | null;
};

export type PaddlePlan = {
	key: PaidPlanKey;
	priceId: string;
	currencyCode: string;
	total: string;
	totalFormatted: string;
	trialDays: number | null;
	discount: {
		id: string;
		code: string | null;
		percent: string | null;
		amountFormatted: string;
		originalTotal: string;
		originalTotalFormatted: string;
		// null means the discount applies to all renewals.
		cycles: number | null;
	} | null;
};

function getPlanKey(cycle: Period | null): PaidPlanKey | undefined {
	if (!cycle) return;
	const { interval, frequency } = cycle;
	if (interval === "year" && frequency === 1) return "yearly";
	if (interval !== "month") return;
	if (frequency === 12) return "yearly";
	if (frequency === 3) return "three_months";
	if (frequency === 1) return "monthly";
}

// Only these server-selected IDs can create a signed Pro checkout. Never
// guess between products, or sell an old/experimental price by list order.
export function selectCatalogPrices(
	prices: readonly CatalogPrice[],
	productId?: string,
) {
	const candidates = prices.flatMap((price) => {
		const key = getPlanKey(price.billingCycle);
		if (
			!key ||
			price.status !== "active" ||
			price.type !== "standard" ||
			(productId && price.productId !== productId) ||
			price.quantity.minimum > 1 ||
			price.quantity.maximum < 1 ||
			price.customData?.webCheckout === false
		)
			return [];
		return [
			{
				key,
				priceId: price.id,
				productId: price.productId,
				preferred: price.customData?.webCheckout === true,
			},
		];
	});
	if (new Set(candidates.map((item) => item.productId)).size > 1) {
		throw new Error(
			"Multiple Paddle products qualify for Pro. Set PADDLE_PRODUCT_ID.",
		);
	}
	const plans = Object.keys(billingMonths).flatMap((key) => {
		const matches = candidates.filter((item) => item.key === key);
		const preferred = matches.filter((item) => item.preferred);
		const eligible = preferred.length ? preferred : matches;
		if (eligible.length > 1) {
			throw new Error(
				`Multiple Paddle prices for ${key}. Mark one with custom_data.webCheckout=true.`,
			);
		}
		return eligible;
	});
	if (!plans.length)
		throw new Error("No eligible recurring Paddle prices for Pro.");
	return plans;
}

export function getFreeTrialDays(
	trial:
		| (Period & {
				unitPrice?: { amount: string } | null;
				unitPriceOverrides?: { unitPrice: { amount: string } }[];
		  })
		| null,
) {
	if (
		Number(trial?.unitPrice?.amount ?? 0) !== 0 ||
		trial?.unitPriceOverrides?.some(
			(override) => Number(override.unitPrice.amount) !== 0,
		)
	)
		return null;
	if (trial?.interval === "day") return trial.frequency;
	if (trial?.interval === "week") return trial.frequency * 7;
	return null;
}

// The browser echoes what was displayed so checkout can reject changed terms.
// Only the freshly fetched Paddle plan supplies the transaction fields.
export function checkoutQuote(plan: PaddlePlan) {
	return {
		key: plan.key,
		priceId: plan.priceId,
		currencyCode: plan.currencyCode,
		total: plan.total,
		trialDays: plan.trialDays,
		discountId: plan.discount?.id ?? null,
		discountCycles: plan.discount?.cycles ?? null,
		originalTotal: plan.discount?.originalTotal ?? null,
	};
}

export function matchesQuote(
	plan: PaddlePlan,
	expected: ReturnType<typeof checkoutQuote>,
) {
	const actual = checkoutQuote(plan);
	return (Object.keys(actual) as (keyof typeof actual)[]).every(
		(key) => actual[key] === expected[key],
	);
}
