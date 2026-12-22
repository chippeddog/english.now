import {
	billingMonths,
	type PaddlePlan,
} from "@english.now/api/services/paddle-pricing";

export const PRO_FEATURES = [
	"Unlimited AI practice",
	"Full lesson access",
	"Full AI feedback and corrections",
	"Unlimited vocabulary practice and saves",
	"Personalized learning path",
	"Progress tracking and analytics",
];

export const FREE_FEATURES = [
	"First unit free + 1 new lesson per day",
	"3 AI practice sessions per week",
	"Conversation, pronunciation, or grammar practice",
	"Unlimited vocabulary saves and review cards",
	"Basic feedback preview",
	"Progress tracking",
];

export type BillingPeriod = "monthly" | "yearly";
export type PricingTierKey = "free" | "pro" | "business";

export type PricingTier = {
	key: PricingTierKey;
	isPopular: boolean;
	cta: "signup" | "checkout" | "contact";
};

export const pricingTiers: PricingTier[] = [
	{ key: "free", isPopular: false, cta: "signup" },
	{ key: "pro", isPopular: true, cta: "checkout" },
	{ key: "business", isPopular: false, cta: "contact" },
];

// Paddle formats the amount charged. Only the per-month comparison needs
// local formatting, using the currency's minor unit (e.g. JPY has none).
export function monthlyPrice(
	plan: PaddlePlan,
	locale: string,
	regular = false,
) {
	const months = billingMonths[plan.key];
	const original = regular && plan.discount ? plan.discount : null;
	if (months === 1)
		return original?.originalTotalFormatted ?? plan.totalFormatted;
	const formatter = new Intl.NumberFormat(locale, {
		style: "currency",
		currency: plan.currencyCode,
	});
	const decimals = formatter.resolvedOptions().maximumFractionDigits ?? 2;
	return formatter.format(
		Number(original?.originalTotal ?? plan.total) / (10 ** decimals * months),
	);
}

export function savingsPercent(plan?: PaddlePlan, monthly?: PaddlePlan) {
	if (
		!plan ||
		!monthly ||
		plan.key === "monthly" ||
		plan.currencyCode !== monthly.currencyCode
	)
		return 0;
	const baseline =
		Number(monthly.discount?.originalTotal ?? monthly.total) *
		billingMonths[plan.key];
	const regular = Number(plan.discount?.originalTotal ?? plan.total);
	return baseline > 0
		? Math.max(0, Math.round((1 - regular / baseline) * 100))
		: 0;
}

export function getBillingOptions(
	plans: PaddlePlan[] | undefined,
	period: BillingPeriod,
) {
	const monthly = plans?.find((item) => item.key === "monthly");
	const yearly = plans?.find((item) => item.key === "yearly");
	const selected =
		(period === "yearly" ? (yearly ?? monthly) : (monthly ?? yearly)) ??
		plans?.[0];
	return {
		selected,
		monthly,
		yearly,
		// A promotion has its own badge. Comparing list prices would show
		// a different saving from the offer on the selected plan.
		savings:
			yearly?.discount || monthly?.discount
				? 0
				: savingsPercent(yearly, monthly),
	};
}
