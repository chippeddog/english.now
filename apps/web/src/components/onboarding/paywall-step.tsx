import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import {
	ArrowRight,
	Check,
	Loader2,
	RefreshCw,
	ShieldCheck,
	Sparkles,
} from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPricePreviews } from "@/lib/paddle";
import _plans, {
	type BillingPeriod,
	getMonthlyEquivalent,
	getYearlySavingsPercent,
	pricingTiers,
} from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ELEVATED_CARD_SHADOW } from "./onboarding-data";

export type SelectedPaywallPlan = "free" | "monthly" | "yearly";

const freePlan = _plans.find((p) => p.key === "free");
const monthlyPlan = _plans.find((p) => p.key === "monthly");
const yearlyPlan = _plans.find((p) => p.key === "yearly");
const proTier = pricingTiers.find((tier) => tier.key === "pro");

const paidPriceIds = [
	monthlyPlan?.paddlePriceId,
	yearlyPlan?.paddlePriceId,
].filter((id): id is string => Boolean(id));

function formatCurrency(value: number) {
	return value === 0 ? "$0" : `$${value.toFixed(2)}`;
}

export default function PaywallStep({
	billingPeriod,
	onBillingPeriodChange,
	onSelectPro,
	onSelectFree,
	submittingPlan,
	error,
}: {
	billingPeriod: BillingPeriod;
	onBillingPeriodChange: (period: BillingPeriod) => void;
	onSelectPro: (period: BillingPeriod) => void;
	onSelectFree: () => void;
	submittingPlan: SelectedPaywallPlan | null;
	error: string | null;
}) {
	const { t } = useTranslation("onboarding");
	const { t: tHome } = useTranslation("home");

	const { data: pricePreviews, isPending: isPricePreviewsPending } = useQuery({
		queryKey: ["paddle-price-previews", paidPriceIds],
		queryFn: () => getPricePreviews({ priceIds: paidPriceIds }),
		enabled: typeof window !== "undefined" && paidPriceIds.length > 0,
		staleTime: 1000 * 60 * 5,
	});

	const savingsPercent = useMemo(
		() => (proTier ? getYearlySavingsPercent(proTier) : 25),
		[],
	);

	const activePaidPlan = billingPeriod === "yearly" ? yearlyPlan : monthlyPlan;
	const activePricePreview = activePaidPlan?.paddlePriceId
		? pricePreviews?.[activePaidPlan.paddlePriceId]
		: undefined;

	const monthlyPriceDisplay = useMemo(() => {
		if (!proTier) return "$9.99";
		const equiv = getMonthlyEquivalent(proTier, billingPeriod);
		return equiv !== null ? formatCurrency(equiv) : "$9.99";
	}, [billingPeriod]);

	const yearlyTotalDisplay =
		yearlyPlan?.paddlePriceId && pricePreviews?.[yearlyPlan.paddlePriceId]
			? pricePreviews[yearlyPlan.paddlePriceId].totalFormatted
			: formatCurrency(yearlyPlan?.price ?? 89.99);

	const proDisplayPrice =
		billingPeriod === "monthly" && activePricePreview?.totalFormatted
			? activePricePreview.totalFormatted
			: monthlyPriceDisplay;

	const freeFeatures =
		(tHome("pricing.plans.free.features", {
			returnObjects: true,
		}) as string[]) ||
		freePlan?.features ||
		[];

	const proFeatures =
		(tHome("pricing.plans.pro.features", {
			returnObjects: true,
		}) as string[]) ||
		yearlyPlan?.features ||
		[];

	const isBusy = submittingPlan !== null;

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
			<div className="mx-auto mb-7 max-w-xl text-center">
				<h1 className="font-geist-serif font-normal text-[#16152a] text-[2.25rem] leading-[1.1] tracking-[-0.035em] sm:text-[2.85rem]">
					{t("paywall.title")}
				</h1>

				{/* Monthly / Yearly Segmented Control */}
				<div className="mt-6 flex flex-col items-center gap-2.5">
					<fieldset className="relative inline-grid grid-cols-2 rounded-full bg-[rgba(23,32,51,0.06)] p-1 ring-1 ring-[rgba(23,32,51,0.06)]">
						<legend className="sr-only">Billing period</legend>
						<span
							aria-hidden="true"
							className={cn(
								"absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out",
								billingPeriod === "yearly" && "translate-x-full",
							)}
						/>
						{(["monthly", "yearly"] as const).map((period) => (
							<button
								key={period}
								type="button"
								disabled={isBusy}
								aria-pressed={billingPeriod === period}
								onClick={() => onBillingPeriodChange(period)}
								className={cn(
									"relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2 font-medium text-sm transition-colors",
									billingPeriod === period
										? "text-[#172033]"
										: "text-[#5B6478] hover:text-[#172033]",
								)}
							>
								<span>{t(`paywall.${period}`)}</span>
								{period === "yearly" && savingsPercent > 0 ? (
									<span className="rounded-full bg-[#EEF7FF] px-1.5 py-0.5 font-semibold text-[#0062CC] text-[10px]">
										-{savingsPercent}%
									</span>
								) : null}
							</button>
						))}
					</fieldset>
				</div>
			</div>

			{error ? (
				<div className="mx-auto mb-6 w-full max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-rose-700 text-sm">
					{error}
				</div>
			) : null}

			{/* Side-by-side Pro & Free cards (Pro first on mobile, right-highlighted on desktop) */}
			<div className="grid gap-5 md:grid-cols-2">
				{/* Free Card */}
				<div
					className={cn(
						"order-2 flex flex-col rounded-[28px] bg-white p-6 md:order-1",
						ELEVATED_CARD_SHADOW,
					)}
				>
					<div>
						<h2 className="font-geist-serif font-normal text-2xl text-[#16152a] tracking-[-0.02em]">
							{t("paywall.plans.free.name")}
						</h2>
						<p className="mt-1 text-[#5B6478] text-sm">
							{t("paywall.plans.free.description")}
						</p>
					</div>

					<div className="mt-5 flex items-baseline gap-1.5">
						<span className="font-semibold text-3xl text-[#172033] tabular-nums tracking-tight">
							$0
						</span>
						<span className="text-[#5B6478] text-sm">/forever</span>
					</div>
					<p className="mt-1 text-[#5B6478] text-xs">
						{t("paywall.freeForever")}
					</p>

					<Button
						size="lg"
						variant="outline"
						disabled={isBusy}
						onClick={onSelectFree}
						className="mt-6 h-11 w-full cursor-pointer rounded-xl border-[rgba(23,32,51,0.14)] font-medium text-[#172033] shadow-none hover:bg-[#F5F7FA]"
					>
						{submittingPlan === "free" ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							t("paywall.getStarted")
						)}
					</Button>

					<ul className="mt-6 space-y-2.5 text-[#172033] text-sm">
						{freeFeatures.map((feature) => (
							<li key={feature} className="flex items-start gap-2.5">
								<Check className="mt-0.5 size-4 shrink-0 text-[#8892A4]" />
								<span>{feature}</span>
							</li>
						))}
					</ul>
				</div>

				{/* Pro Card */}
				<div
					className={cn(
						"relative order-1 flex flex-col rounded-[28px] border-[#28A4FE] border-[1.5px] bg-white p-6 md:order-2",
						ELEVATED_CARD_SHADOW,
					)}
				>
					<div className="flex items-center justify-between gap-2">
						<h2 className="font-geist-serif font-normal text-2xl text-[#16152a] tracking-[-0.02em]">
							{t("paywall.plans.pro.name")}
						</h2>
						<span className="inline-flex items-center gap-1 rounded-full bg-[#EEF7FF] px-2.5 py-1 font-semibold text-[#0062CC] text-xs">
							<Sparkles className="size-3" />
							{t("paywall.mostPopular")}
						</span>
					</div>
					<p className="mt-1 text-[#5B6478] text-sm">
						{t("paywall.plans.pro.description")}
					</p>

					<div className="mt-5 flex min-h-9 items-baseline gap-2">
						{isPricePreviewsPending && paidPriceIds.length > 0 ? (
							<Skeleton className="h-9 w-36 rounded-lg" />
						) : (
							<>
								{billingPeriod === "yearly" && monthlyPlan ? (
									<span className="text-[#8892A4] text-lg tabular-nums line-through">
										{formatCurrency(monthlyPlan.price)}
									</span>
								) : null}
								<span className="font-semibold text-3xl text-[#172033] tabular-nums tracking-tight">
									{proDisplayPrice}
								</span>
								<span className="text-[#5B6478] text-sm">/month</span>
							</>
						)}
					</div>
					<p className="mt-1 text-[#5B6478] text-xs">
						{billingPeriod === "yearly"
							? t("paywall.billedYearly", { price: yearlyTotalDisplay })
							: t("paywall.billedMonthly")}
					</p>

					<Button
						size="lg"
						variant="gradientBlue"
						disabled={isBusy}
						onClick={() => onSelectPro(billingPeriod)}
						className="mt-6 h-11 w-full cursor-pointer rounded-xl font-medium text-[15px]"
					>
						{submittingPlan === "monthly" || submittingPlan === "yearly" ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<>
								{t("paywall.startTrial")}
								<ArrowRight className="size-4" />
							</>
						)}
					</Button>

					<ul className="mt-6 space-y-2.5 text-[#172033] text-sm">
						{proFeatures.map((feature) => (
							<li key={feature} className="flex items-start gap-2.5">
								<span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC]">
									<Check className="size-3" strokeWidth={3} />
								</span>
								<span>{feature}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			{/* Trust strip */}
			<div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[#5B6478] text-xs">
				<span className="inline-flex items-center gap-1.5">
					<ShieldCheck className="size-3.5 text-[#1D92FB]" />
					{t("paywall.securePayment")}
				</span>
				<span className="inline-flex items-center gap-1.5">
					<RefreshCw className="size-3.5 text-[#1D92FB]" />
					{t("paywall.moneyBack")}
				</span>
				<span>{t("paywall.trialNote")}</span>
			</div>
		</div>
	);
}
