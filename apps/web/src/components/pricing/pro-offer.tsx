import type {
	PaddlePlan,
	PaidPlanKey,
} from "@english.now/api/services/paddle-pricing";
import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import {
	AudioWaveform,
	BookmarkCheck,
	BookOpen,
	Compass,
	LockKeyhole,
	PhoneCall,
	TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaddlePlans } from "@/lib/paddle";
import { savingsPercent as getSavingsPercent, monthlyPrice } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { DiscountBadge } from "./discount-badge";
import { RenewalNote } from "./renewal-note";

// The Pro offer in pieces, shared by the upgrade dialog and onboarding.

type ProFeature = {
	key:
		| "conversations"
		| "lessons"
		| "feedback"
		| "vocabulary"
		| "learningPath"
		| "analytics";
	icon: typeof PhoneCall;
};

const PRO_FEATURES: readonly ProFeature[] = [
	{ key: "conversations", icon: PhoneCall },
	{ key: "lessons", icon: BookOpen },
	{ key: "feedback", icon: AudioWaveform },
	{ key: "vocabulary", icon: BookmarkCheck },
	{ key: "learningPath", icon: Compass },
	{ key: "analytics", icon: TrendingUp },
];

function formatTrialEndDate(
	days: number,
	locale: string,
	timeZone?: string | null,
): string {
	const endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
	try {
		return new Intl.DateTimeFormat(locale, {
			day: "numeric",
			month: "long",
			year: "numeric",
			...(timeZone ? { timeZone } : {}),
		}).format(endDate);
	} catch {
		return new Intl.DateTimeFormat("en-US", {
			day: "numeric",
			month: "long",
			year: "numeric",
		}).format(endDate);
	}
}

/** The plans on sale and the one the learner has picked. */
export function useProOffer(enabled = true) {
	const query = usePaddlePlans(enabled);
	const [selectedKey, select] = useState<PaidPlanKey>("yearly");
	const plans = query.data ?? [];
	const selected = plans.find((item) => item.key === selectedKey) ?? plans[0];
	return {
		plans,
		selected,
		select,
		isLoading: query.isPending && !selected,
		isFetching: query.isFetching,
		refetch: query.refetch,
	};
}

export type ProOffer = ReturnType<typeof useProOffer>;

/** Plan choices, then what today and the renewal will cost. */
export function ProPlans({
	offer,
	disabled,
	timezone,
}: {
	offer: ProOffer;
	disabled: boolean;
	timezone?: string | null;
}) {
	const { t, i18n } = useTranslation("app");
	const locale = i18n.resolvedLanguage || i18n.language || "en-US";
	const { plans, selected, isLoading } = offer;
	const monthly = plans.find((item) => item.key === "monthly");
	const plan = selected?.key;

	const getPlanName = (key: PaidPlanKey) => {
		if (key === "yearly") return t("upgrade.yearly");
		if (key === "three_months") return t("upgrade.threeMonths");
		return t("upgrade.monthly");
	};
	const getPlanBillingSubtitle = (pricing: PaddlePlan) => {
		const { key, totalFormatted: price, discount } = pricing;
		if (discount) {
			const i18nKey =
				key === "yearly"
					? "upgrade.billedYearlyDiscounted"
					: key === "three_months"
						? "upgrade.billedThreeMonthsDiscounted"
						: "upgrade.billedMonthlyDiscounted";
			return (
				<Trans
					t={t}
					i18nKey={i18nKey}
					values={{ originalPrice: discount.originalTotalFormatted, price }}
					components={{ old: <del aria-hidden="true" /> }}
				/>
			);
		}
		if (key === "yearly") return t("upgrade.billedYearly", { price });
		if (key === "three_months")
			return t("upgrade.billedThreeMonths", { price });
		return t("upgrade.billedMonthly");
	};

	const trialBillingConfig = (() => {
		if (!selected?.trialDays) return null;
		const { trialDays: days, key, discount } = selected;
		const i18nKey =
			discount?.cycles === 1
				? (`upgrade.trialBillingOnce.${key}` as const)
				: discount?.cycles
					? (`upgrade.trialBillingLimited.${key}` as const)
					: (`upgrade.trialBilling.${key}` as const);
		return {
			i18nKey,
			values: {
				todayPrice: new Intl.NumberFormat(locale, {
					style: "currency",
					currency: selected.currencyCode,
				}).format(0),
				days,
				date: formatTrialEndDate(days, locale, timezone),
				price: selected.totalFormatted,
				regularPrice: discount?.originalTotalFormatted,
				cycles: discount?.cycles,
			},
		};
	})();

	return (
		<div>
			{isLoading ? (
				<div className="grid gap-2" aria-busy="true">
					{[0, 1, 2].map((index) => (
						<Skeleton key={index} className="h-[72px] rounded-2xl bg-mist" />
					))}
				</div>
			) : !selected ? (
				<div
					role="alert"
					className="rounded-2xl bg-mist p-5 text-center text-sm"
				>
					<p>{t("upgrade.unavailable")}</p>
					<Button
						variant="outline"
						className="mt-3"
						disabled={offer.isFetching}
						onClick={() => void offer.refetch()}
					>
						{t("upgrade.retry")}
					</Button>
				</div>
			) : (
				<fieldset disabled={disabled} className="grid min-w-0 gap-2">
					<legend className="sr-only">{t("home:pricing.billing.label")}</legend>
					{plans.map((pricing) => {
						const { key, discount } = pricing;
						const savings =
							!discount && !monthly?.discount
								? getSavingsPercent(pricing, monthly)
								: 0;
						return (
							<label
								key={key}
								className="relative flex min-h-[72px] w-full cursor-pointer items-center rounded-2xl border-2 border-transparent bg-mist px-3.5 py-3 text-start hover:bg-track has-disabled:cursor-wait has-checked:border-sky-bottom has-checked:bg-[#EEF7FF] has-focus-visible:ring-2 has-focus-visible:ring-cobalt has-focus-visible:ring-offset-2 sm:px-4"
							>
								<input
									type="radio"
									name="pro-plan"
									value={key}
									checked={plan === key}
									onChange={() => offer.select(key)}
									className="sr-only"
								/>
								<span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 sm:gap-y-1">
									<span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 font-semibold text-base leading-tight [overflow-wrap:anywhere] sm:gap-x-2">
										<bdi>{getPlanName(key)}</bdi>
										{discount ? (
											<DiscountBadge
												discount={discount}
												selected={plan === key}
											/>
										) : savings > 0 ? (
											<span className="text-cobalt text-xs">
												{t("upgrade.save", { percent: savings })}
											</span>
										) : null}
									</span>
									<span className="col-span-2 row-start-2 text-[#5B6478] text-xs tabular-nums leading-snug sm:col-span-1 sm:text-[13px]">
										<bdi>{getPlanBillingSubtitle(pricing)}</bdi>
									</span>
									<span
										dir="ltr"
										className="col-start-2 row-start-1 whitespace-nowrap text-[#5B6478] text-[13px] tabular-nums leading-tight sm:row-span-2 sm:row-start-1"
									>
										<bdi className="font-semibold text-ink text-lg leading-tight tracking-tight sm:text-xl">
											{monthlyPrice(pricing, locale)}
										</bdi>
										{t("upgrade.perMonthShort")}
									</span>
								</span>
							</label>
						);
					})}
				</fieldset>
			)}

			{(selected || isLoading) && (
				<div
					aria-live="polite"
					dir="auto"
					className="mt-4 text-pretty text-center text-[#5B6478] text-[13px] tabular-nums leading-snug"
				>
					{isLoading ? (
						<Skeleton className="mx-auto h-9 w-4/5 rounded-xl bg-mist" />
					) : trialBillingConfig ? (
						<Trans
							t={t}
							i18nKey={trialBillingConfig.i18nKey}
							values={trialBillingConfig.values}
							components={{
								bold: <strong className="font-semibold text-ink" />,
							}}
						/>
					) : selected ? (
						<>
							{selected.key === "monthly"
								? `${selected.totalFormatted}${t("upgrade.perMonth")}`
								: getPlanBillingSubtitle(selected)}
							{selected.discount?.cycles && (
								<span className="block">
									<RenewalNote plan={selected} />
								</span>
							)}
						</>
					) : null}
				</div>
			)}
		</div>
	);
}

export function ProFeatures({ className }: { className?: string }) {
	const { t } = useTranslation("app");
	return (
		<div className={className}>
			<ul className="mx-auto grid w-fit gap-3 text-sm sm:text-[15px]">
				{PRO_FEATURES.map(({ key, icon: Icon }) => (
					<li key={key} className="flex items-center gap-3">
						<Icon
							aria-hidden="true"
							className="size-[18px] shrink-0 text-cobalt"
						/>
						<span>{t(`upgrade.features.${key}`)}</span>
					</li>
				))}
			</ul>
			<p className="mt-5 flex items-center justify-center gap-1.5 text-[#5B6478] text-xs">
				<LockKeyhole aria-hidden="true" className="size-3.5" />
				{t("upgrade.secureCheckout")}
			</p>
		</div>
	);
}

export function ProCheckoutButton({
	offer,
	loading,
	disabled = false,
	onCheckout,
}: {
	offer: ProOffer;
	loading: boolean;
	disabled?: boolean;
	onCheckout: (plan: PaddlePlan) => void;
}) {
	const { t } = useTranslation("app");
	const { selected } = offer;
	return (
		<Button
			variant="cobalt"
			size="xl"
			loading={loading}
			disabled={disabled || !selected || offer.isFetching}
			onClick={() => selected && onCheckout(selected)}
			className="min-h-[52px] w-full rounded-full text-base"
		>
			{selected?.trialDays === 7
				? t("upgrade.startTrial")
				: t("upgrade.checkout")}
		</Button>
	);
}

export function ProLegal({ className }: { className?: string }) {
	const { t } = useTranslation("app");
	return (
		<p
			className={cn(
				"text-balance text-ink text-xs leading-snug [&_a]:underline [&_a]:decoration-ink/25 [&_a]:underline-offset-2 [&_a]:hover:text-cobalt",
				className,
			)}
		>
			<Trans
				t={t}
				i18nKey="upgrade.legal"
				components={{
					terms: <Link target="_blank" to="/terms" />,
					privacy: <Link target="_blank" to="/privacy" />,
					refund: <Link target="_blank" to="/refund" />,
				}}
			/>
		</p>
	);
}
