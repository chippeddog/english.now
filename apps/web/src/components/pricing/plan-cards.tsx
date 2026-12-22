import { useTranslation } from "@english.now/i18n";
import { useNavigate } from "@tanstack/react-router";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Carousel,
	CarouselContent,
	CarouselItem,
} from "@/components/ui/carousel";
import { authClient } from "@/lib/auth-client";
import { openCheckout, usePaddlePlans } from "@/lib/paddle";
import {
	type BillingPeriod,
	getBillingOptions,
	monthlyPrice,
	type PricingTier,
	type PricingTierKey,
	pricingTiers,
} from "@/lib/plans";
import { cn } from "@/lib/utils";
import { DiscountBadge } from "./discount-badge";
import { RenewalNote } from "./renewal-note";

const CARD_SHADOW =
	"0 0 0 1px rgba(0,0,0,.05),0 10px 10px -5px rgba(0,0,0,.04),0 20px 25px -5px rgba(0,0,0,.04),0 20px 32px -12px rgba(0,0,0,.04)";

export function usePlanPricing(billingPeriod: BillingPeriod) {
	const { t, i18n } = useTranslation("home");
	const query = usePaddlePlans();
	const { monthly, yearly, selected, savings } = getBillingOptions(
		query.data,
		billingPeriod,
	);
	const locale = i18n.resolvedLanguage ?? "en";
	const originalMonthly = selected?.discount
		? monthlyPrice(selected, locale, true)
		: selected?.key === "yearly" && savings > 0 && monthly
			? monthlyPrice(monthly, locale, true)
			: null;

	function getPriceLabel(tier: PricingTier) {
		if (tier.key === "business") return t("pricing.customPrice");
		if (tier.key === "free") return "$0";
		if (!selected) return query.isPending ? "…" : "—";
		return monthlyPrice(selected, locale);
	}

	function getPriceSuffix(tier: PricingTier) {
		if (tier.key === "free") return t("pricing.priceSuffix.forever");
		if (tier.key === "pro" && selected) return t("pricing.priceSuffix.month");
		return null;
	}

	function getBilledNote(tier: PricingTier) {
		if (tier.key === "business") return t("pricing.billedNote.custom");
		if (tier.key === "free") return t("pricing.billedNote.free");
		if (!selected) return query.isPending ? null : t("app:upgrade.unavailable");
		if (selected.key === "three_months")
			return t("app:upgrade.billedThreeMonths", {
				price: selected.totalFormatted,
			});
		return selected.key === "yearly"
			? t("pricing.billedNote.yearly", { price: selected.totalFormatted })
			: t("pricing.billedNote.monthly");
	}

	return {
		getPriceLabel,
		getPriceSuffix,
		getBilledNote,
		originalMonthly,
		selected,
		savings,
		canToggle: Boolean(monthly && yearly),
		isPending: query.isPending,
		refresh: query.refetch,
	};
}

type PlanPricing = ReturnType<typeof usePlanPricing>;

export function usePlanCheckout(pricing: PlanPricing) {
	const { data: session } = authClient.useSession();
	const navigate = useNavigate();
	const [checkoutTier, setCheckoutTier] = useState<PricingTierKey | null>(null);

	async function selectPlan(tier: PricingTier) {
		if (tier.cta === "contact") {
			navigate({ to: "/contact" });
			return;
		}

		if (tier.cta === "signup" || !session?.user) {
			navigate({ to: "/signup" });
			return;
		}

		if (!pricing.selected) return;
		setCheckoutTier(tier.key);
		try {
			if (!(await openCheckout(pricing.selected, session.user.email))) {
				void pricing.refresh();
			}
		} finally {
			setCheckoutTier(null);
		}
	}

	return { checkoutTier, selectPlan };
}

export function BillingToggle({
	pricing,
	value,
	onChange,
}: {
	pricing: PlanPricing;
	value: BillingPeriod;
	onChange: (period: BillingPeriod) => void;
}) {
	const { t } = useTranslation("home");

	if (!pricing.canToggle) return null;
	return (
		<div className="flex flex-col items-center justify-center gap-3">
			<fieldset className="relative inline-grid grid-cols-2 rounded-full bg-neutral-100 p-1 ring-1 ring-black/5 dark:bg-neutral-800 dark:ring-white/10">
				<legend className="sr-only">{t("pricing.billing.label")}</legend>
				<span
					aria-hidden="true"
					className={cn(
						"absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out dark:bg-neutral-700",
						value === "yearly" && "translate-x-full",
					)}
				/>
				{(["monthly", "yearly"] as const).map((period) => (
					<button
						key={period}
						type="button"
						aria-pressed={value === period}
						onClick={() => onChange(period)}
						className={cn(
							"relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 font-medium text-sm transition-colors",
							value === period
								? "text-[#172033] dark:text-white"
								: "text-muted-foreground hover:text-[#172033] dark:hover:text-white",
						)}
					>
						{t(`pricing.billing.${period}`)}
					</button>
				))}
			</fieldset>
			{pricing.savings > 0 && (
				<div className="mt-2 text-muted-foreground text-sm">
					{t("pricing.billing.yearly")} ·{" "}
					{t("pricing.billing.save", { percent: pricing.savings })}
				</div>
			)}
		</div>
	);
}

export function PlanCtaButton({
	pricing,
	tier,
	size,
	checkoutTier,
	onSelect,
}: {
	pricing: PlanPricing;
	tier: PricingTier;
	size: "sm" | "lg";
	checkoutTier: PricingTierKey | null;
	onSelect: (tier: PricingTier) => void;
}) {
	const { t } = useTranslation("home");

	function getCtaLabel() {
		if (tier.cta === "contact") return t("pricing.contactSales");
		if (tier.cta === "checkout") {
			if (!pricing.selected && !pricing.isPending)
				return t("app:upgrade.retry");
			if (pricing.selected?.trialDays === 7) return t("pricing.startTrial");
		}
		return t("pricing.getStarted");
	}

	return (
		<Button
			size={size}
			disabled={
				checkoutTier !== null || (tier.cta === "checkout" && pricing.isPending)
			}
			loading={checkoutTier === tier.key}
			variant={tier.isPopular ? "brand" : "outline"}
			onClick={() =>
				tier.cta === "checkout" && !pricing.selected
					? void pricing.refresh()
					: onSelect(tier)
			}
			className="w-full"
		>
			{getCtaLabel()}
		</Button>
	);
}

export function PlanCards({
	pricing,
	checkoutTier,
	onSelect,
}: {
	pricing: PlanPricing;
	checkoutTier: PricingTierKey | null;
	onSelect: (tier: PricingTier) => void;
}) {
	const { t } = useTranslation("home");
	const { getPriceLabel, getPriceSuffix, getBilledNote } = pricing;

	function renderPlanCard(tier: PricingTier) {
		const features = t(`pricing.plans.${tier.key}.features`, {
			returnObjects: true,
		}) as string[];
		const priceSuffix = getPriceSuffix(tier);

		return (
			<div className="p-2">
				<div
					className={cn(
						"relative flex w-full flex-col rounded-3xl bg-background p-6 md:min-h-[540px]",
						tier.isPopular && "border border-[#28A4FE]",
					)}
					style={{ boxShadow: CARD_SHADOW }}
				>
					<div className="font-bold font-geist-serif text-2xl">
						{t(`pricing.plans.${tier.key}.name`)}
					</div>
					<p className="mt-1.5 text-muted-foreground text-sm">
						{t(`pricing.plans.${tier.key}.description`)}
					</p>

					<div className="mt-6 flex items-baseline gap-1.5">
						{tier.key === "pro" && pricing.originalMonthly && (
							<span className="text-lg text-muted-foreground tabular-nums line-through decoration-1">
								{pricing.originalMonthly}
							</span>
						)}
						<span className="font-medium text-3xl tabular-nums tracking-tight">
							{getPriceLabel(tier)}
						</span>
						{priceSuffix && (
							<span className="text-muted-foreground text-sm">
								{priceSuffix}
							</span>
						)}
					</div>
					<p className="mt-1.5 text-muted-foreground text-xs">
						{tier.key === "pro" && pricing.selected?.discount && (
							<>
								<DiscountBadge discount={pricing.selected.discount} />{" "}
							</>
						)}
						{getBilledNote(tier)}
						{tier.key === "pro" && <RenewalNote plan={pricing.selected} />}
					</p>

					<div className="mt-6">
						<PlanCtaButton
							pricing={pricing}
							tier={tier}
							size="lg"
							checkoutTier={checkoutTier}
							onSelect={onSelect}
						/>
					</div>

					<div className="mt-6 mb-4 font-medium text-black/50 text-sm dark:text-white/50">
						{tier.key === "free"
							? t("pricing.whatsIncluded")
							: t(`pricing.plans.${tier.key}.includedLabel`)}
					</div>
					<ul className="space-y-3 text-sm">
						{features.map((feature) => (
							<li className="flex items-start gap-2" key={feature}>
								<CheckIcon
									className={cn(
										"mt-0.5 size-4 shrink-0",
										tier.isPopular ? "text-[#3479d7]" : "text-muted-foreground",
									)}
								/>
								{feature}
							</li>
						))}
					</ul>
				</div>
			</div>
		);
	}

	return (
		<>
			<div className="relative hidden w-full flex-row items-end justify-between gap-3 md:flex">
				{pricingTiers.map((tier) => (
					<div className="w-full" key={tier.key}>
						{renderPlanCard(tier)}
					</div>
				))}
			</div>

			<div className="overflow-hidden md:hidden">
				<Carousel opts={{ align: "center", startIndex: 1 }}>
					<CarouselContent className="items-end pb-4">
						{pricingTiers.map((tier) => (
							<CarouselItem key={tier.key} className="basis-[85%] pr-2 pl-2">
								{renderPlanCard(tier)}
							</CarouselItem>
						))}
					</CarouselContent>
				</Carousel>
			</div>
		</>
	);
}
