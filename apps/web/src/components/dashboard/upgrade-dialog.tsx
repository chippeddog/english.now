import type {
	PaddlePlan,
	PaidPlanKey,
} from "@english.now/api/services/paddle-pricing";
import { Trans, useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	AudioWaveform,
	BookmarkCheck,
	BookOpen,
	Check,
	Compass,
	LockKeyhole,
	PhoneCall,
	TrendingUp,
	Zap,
} from "lucide-react";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { DiscountBadge } from "@/components/pricing/discount-badge";
import { RenewalNote } from "@/components/pricing/renewal-note";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { openCheckout, usePaddlePlans } from "@/lib/paddle";
import { savingsPercent as getSavingsPercent, monthlyPrice } from "@/lib/plans";
import { useTRPC } from "@/utils/trpc";
import { Button } from "../ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../ui/dialog";
import { Skeleton } from "../ui/skeleton";
import { UpgradeMarquee } from "./upgrade-marquee";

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

type UpgradeDialogContextValue = {
	open: boolean;
	openDialog: () => void;
	closeDialog: () => void;
	setOpen: (open: boolean) => void;
};

const UpgradeDialogContext = createContext<UpgradeDialogContextValue | null>(
	null,
);

export function useUpgradeDialog() {
	const context = useContext(UpgradeDialogContext);

	if (!context) {
		throw new Error(
			"useUpgradeDialog must be used within UpgradeDialogProvider",
		);
	}

	return context;
}

export function UpgradeDialogProvider({ children }: { children: ReactNode }) {
	const posthog = usePostHog();
	const { paddle } = useCapabilities();
	const [open, setOpen] = useState(false);
	const value = useMemo(
		() => ({
			open,
			openDialog: () => {
				if (!paddle) {
					toast.info("Web checkout is unavailable.");
					return;
				}
				posthog.capture("upgrade_dialog_opened");
				setOpen(true);
			},
			closeDialog: () => setOpen(false),
			setOpen,
		}),
		[open, paddle, posthog],
	);

	return (
		<UpgradeDialogContext.Provider value={value}>
			{children}
			{open && <UpgradeDialog open={open} onOpenChange={setOpen} />}
		</UpgradeDialogContext.Provider>
	);
}

export function UpgradeDialogButton() {
	const trpc = useTRPC();
	const { openDialog } = useUpgradeDialog();
	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const canLoadProfile = !isSessionPending && Boolean(session?.user);
	const { data: profile, isPending: isProfilePending } = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: canLoadProfile,
	});

	if (isSessionPending || !session?.user) {
		return null;
	}
	if (isProfilePending || profile?.subscription?.isPro) {
		return null;
	}

	return (
		<button
			type="button"
			aria-label="Upgrade now"
			onClick={openDialog}
			className="hidden cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-logo-gradient px-2.5 py-1.5 font-semibold text-white text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition duration-150 ease-in-out hover:brightness-115 focus:outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] md:flex"
		>
			<Zap className="size-3.5 fill-current text-[#76D9FF]" />
			Pro
		</button>
	);
}

export default function UpgradeDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const trpc = useTRPC();
	const posthog = usePostHog();
	const { t, i18n } = useTranslation("app");
	const locale = i18n.resolvedLanguage || i18n.language || "en-US";
	const [isLoading, setIsLoading] = useState(false);
	const [selectedKey, setSelectedKey] = useState<PaidPlanKey>("yearly");
	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const { data: profile, isPending: isProfilePending } = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: open && Boolean(session?.user),
	});
	const pricingQuery = usePaddlePlans(
		open && Boolean(session?.user) && !profile?.subscription?.isPro,
	);
	if (
		isSessionPending ||
		!session?.user ||
		isProfilePending ||
		profile?.subscription?.isPro
	)
		return null;

	const plans = pricingQuery.data ?? [];
	const selected = plans.find((item) => item.key === selectedKey) ?? plans[0];
	const monthly = plans.find((item) => item.key === "monthly");
	const plan = selected?.key;
	const isInitialPricingLoading = pricingQuery.isPending && !selected;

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

	const handleCheckout = async () => {
		if (!session?.user || !selected) return;
		posthog.capture("checkout_started", {
			plan,
			price_id: selected.priceId,
			discount_id: selected.discount?.id ?? null,
		});
		setIsLoading(true);
		try {
			if (await openCheckout(selected, session.user.email)) {
				onOpenChange(false);
			} else {
				void pricingQuery.refetch();
			}
		} finally {
			setIsLoading(false);
		}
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
				date: formatTrialEndDate(days, locale, profile?.timezone),
				price: selected.totalFormatted,
				regularPrice: discount?.originalTotalFormatted,
				cycles: discount?.cycles,
			},
		};
	})();

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				onOpenAutoFocus={(event) => {
					if (event.target instanceof HTMLElement) {
						event.preventDefault();
						event.target.focus({ preventScroll: true });
					}
				}}
				className="upgrade-dialog flex max-h-[min(94dvh,850px)] flex-col gap-0 overflow-hidden rounded-[28px] bg-white p-0 text-ink sm:max-w-[480px]"
			>
				<div className="min-h-0 grow scroll-pb-6 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
					<UpgradeMarquee />
					<div className="px-4 pb-6 sm:px-6">
						<div className="mx-auto max-w-88 pt-5 pb-5 text-center">
							<DialogTitle className="font-geist-serif font-semibold text-[1.75rem] leading-[1.1] tracking-[-0.03em] sm:text-[2.25rem] dark:text-ink">
								{t("upgrade.title")}
							</DialogTitle>
							<DialogDescription
								dir="auto"
								className="mt-2 text-balance leading-snug dark:text-[#5B6478]"
							>
								{selected?.trialDays === 7
									? t("upgrade.trialCallout")
									: t("upgrade.cancelAnytime")}
							</DialogDescription>
						</div>

						{isInitialPricingLoading ? (
							<div className="grid gap-2" aria-busy="true">
								{[0, 1, 2].map((index) => (
									<Skeleton
										key={index}
										className="h-[72px] rounded-2xl bg-mist"
									/>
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
									disabled={pricingQuery.isFetching}
									onClick={() => void pricingQuery.refetch()}
								>
									{t("upgrade.retry")}
								</Button>
							</div>
						) : (
							<fieldset disabled={isLoading} className="grid min-w-0 gap-2">
								<legend className="sr-only">
									{t("home:pricing.billing.label")}
								</legend>
								{plans.map((pricing) => {
									const { key, discount } = pricing;
									const savings =
										!discount && !monthly?.discount
											? getSavingsPercent(pricing, monthly)
											: 0;
									return (
										<label
											key={key}
											className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 rounded-2xl border-2 border-transparent bg-mist px-3.5 py-3 text-start hover:bg-track has-disabled:cursor-wait has-checked:border-sky-bottom has-checked:bg-[#EEF7FF] has-focus-visible:ring-2 has-focus-visible:ring-cobalt has-focus-visible:ring-offset-2 sm:gap-4 sm:px-4"
										>
											<span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 sm:gap-y-1">
												<span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 font-semibold text-base leading-tight [overflow-wrap:anywhere] sm:gap-x-2">
													<bdi>{getPlanName(key)}</bdi>
													{discount ? (
														<DiscountBadge discount={discount} />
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
											<span className="relative flex size-[22px] shrink-0 items-center justify-center">
												<input
													type="radio"
													name="upgrade-plan"
													value={key}
													checked={plan === key}
													onChange={() => setSelectedKey(key)}
													className="peer size-full cursor-pointer appearance-none rounded-full border-2 border-rule-strong bg-white outline-none checked:border-cobalt checked:bg-cobalt disabled:cursor-wait forced-colors:appearance-auto"
												/>
												<Check
													aria-hidden="true"
													className="pointer-events-none absolute hidden size-3.5 text-white peer-checked:block forced-colors:invisible"
													strokeWidth={3.5}
												/>
											</span>
										</label>
									);
								})}
							</fieldset>
						)}

						{(selected || isInitialPricingLoading) && (
							<div
								aria-live="polite"
								dir="auto"
								className="mt-4 text-pretty text-center text-[#5B6478] text-[13px] tabular-nums leading-snug"
							>
								{isInitialPricingLoading ? (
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

						<ul className="mx-auto mt-5 grid w-fit gap-3 text-sm sm:text-[15px]">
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
				</div>
				{(selected || isInitialPricingLoading) && (
					<footer className="relative shrink-0 border-ink/8 border-t bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center sm:px-6">
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-linear-to-t from-white to-transparent"
						/>
						<Button
							variant="cobalt"
							size="xl"
							loading={isLoading}
							disabled={!selected || pricingQuery.isFetching}
							onClick={() => void handleCheckout()}
							className="min-h-[52px] w-full rounded-full text-base"
						>
							{selected?.trialDays === 7
								? t("upgrade.startTrial")
								: t("upgrade.checkout")}
						</Button>
						<p className="mt-2.5 text-balance text-ink text-xs leading-snug [&_a]:underline [&_a]:decoration-ink/25 [&_a]:underline-offset-2 [&_a]:hover:text-cobalt">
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
					</footer>
				)}
			</DialogContent>
		</Dialog>
	);
}
