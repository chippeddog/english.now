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

// Use the currency's minor unit (e.g. JPY has none) for monthly equivalents.
function monthlyAmount(
	plan: PaddlePlan,
	formatter: Intl.NumberFormat,
	regular = false,
) {
	const total =
		regular && plan.discount ? plan.discount.originalTotal : plan.total;
	const decimals = formatter.resolvedOptions().maximumFractionDigits ?? 2;
	return Number(total) / (10 ** decimals * billingMonths[plan.key]);
}

export function monthlyPrice(
	plan: PaddlePlan,
	locale: string,
	regular = false,
) {
	if (plan.key === "monthly")
		return regular && plan.discount
			? plan.discount.originalTotalFormatted
			: plan.totalFormatted;
	const formatter = new Intl.NumberFormat(locale, {
		style: "currency",
		currency: plan.currencyCode,
	});
	return formatter.format(monthlyAmount(plan, formatter, regular));
}

// The public cards style the currency separately, in its localized position.
export function monthlyPriceParts(
	plan: PaddlePlan,
	locale: string,
	regular = false,
) {
	const options = {
		style: "currency",
		currency: plan.currencyCode,
		trailingZeroDisplay: "stripIfInteger",
	} as const;
	const formatter = new Intl.NumberFormat(locale, options);
	return formatter.formatToParts(monthlyAmount(plan, formatter, regular));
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

export function getPublicPlanPricing(plans: PaddlePlan[] | undefined) {
	const monthly = plans?.find((item) => item.key === "monthly");
	const yearly = plans?.find((item) => item.key === "yearly");
	const selected = yearly ?? monthly ?? plans?.[0];
	// A promotion replaces the comparison with the regular monthly plan.
	const savings =
		yearly?.discount || monthly?.discount ? 0 : savingsPercent(yearly, monthly);
	return {
		selected,
		savings,
		original: selected?.discount ? selected : savings > 0 ? monthly : undefined,
	};
}
