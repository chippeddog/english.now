import { Trans, useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	AudioWaveform,
	BookmarkCheck,
	BookOpen,
	Compass,
	Loader2,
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
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import {
	getPricePreviews,
	openCheckout,
	type PaddlePricePreview,
} from "@/lib/paddle";
import _plans from "@/lib/plans";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { Button } from "../ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Skeleton } from "../ui/skeleton";

type PaidPlanKey = "yearly" | "three_months" | "monthly";

const TRIAL_DAYS = 7;

const yearlyPlan = _plans.find((p) => p.key === "yearly");
const threeMonthsPlan = _plans.find((p) => p.key === "three_months");
const monthlyPlan = _plans.find((p) => p.key === "monthly");

const paidPlanOrder = [yearlyPlan, threeMonthsPlan, monthlyPlan].filter(
	(plan): plan is NonNullable<typeof plan> => Boolean(plan),
);

const paidPlanPriceIds = Array.from(
	new Set(
		paidPlanOrder.flatMap((plan) =>
			plan.paddlePriceId ? [plan.paddlePriceId] : [],
		),
	),
);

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

function getCurrencyDecimals(currencyCode: string): number {
	try {
		return (
			new Intl.NumberFormat("en-US", {
				style: "currency",
				currency: currencyCode,
			}).resolvedOptions().maximumFractionDigits ?? 2
		);
	} catch {
		return 2;
	}
}

function formatCurrency(
	amount: number,
	currencyCode = "USD",
	locale = "en-US",
): string {
	const decimals = getCurrencyDecimals(currencyCode);
	try {
		return new Intl.NumberFormat(locale, {
			style: "currency",
			currency: currencyCode,
			minimumFractionDigits:
				decimals === 0 || Number.isInteger(amount) ? 0 : decimals,
			maximumFractionDigits: decimals,
		}).format(amount);
	} catch {
		return `$${amount.toFixed(2)}`;
	}
}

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

function getPreviewMonths(preview: PaddlePricePreview): number | null {
	if (!preview.billingInterval) return null;
	const frequency = preview.billingFrequency ?? 1;
	if (preview.billingInterval === "year") return frequency * 12;
	if (preview.billingInterval === "month") return frequency;
	return null;
}

function parseMinorAmount(total: string, currencyCode: string): number | null {
	const raw = Number(total);
	if (!Number.isFinite(raw)) return null;
	const decimals = getCurrencyDecimals(currencyCode);
	return raw / 10 ** decimals;
}

type ResolvedPlanPricing = {
	currencyCode: string;
	totalAmount: number;
	totalFormatted: string;
	monthlyAmount: number;
	monthlyFormatted: string;
};

function resolvePlanPricing(
	plan: (typeof paidPlanOrder)[number],
	pricePreviews: Record<string, PaddlePricePreview> | undefined,
	locale: string,
): ResolvedPlanPricing {
	const rawPreview = plan.paddlePriceId
		? pricePreviews?.[plan.paddlePriceId]
		: undefined;
	const previewMonths = rawPreview ? getPreviewMonths(rawPreview) : null;
	const previewMatchesPlan =
		Boolean(rawPreview) &&
		(previewMonths === null || previewMonths === plan.months);

	if (rawPreview && previewMatchesPlan) {
		const currencyCode = rawPreview.currencyCode;
		const totalAmount =
			parseMinorAmount(rawPreview.total, currencyCode) ?? plan.price;
		const monthlyAmount =
			plan.months > 0 ? totalAmount / plan.months : totalAmount;

		return {
			currencyCode,
			totalAmount,
			totalFormatted: rawPreview.totalFormatted,
			monthlyAmount,
			monthlyFormatted:
				plan.months === 1
					? rawPreview.totalFormatted
					: formatCurrency(monthlyAmount, currencyCode, locale),
		};
	}

	const monthlyAmount = plan.months > 0 ? plan.price / plan.months : plan.price;

	return {
		currencyCode: "USD",
		totalAmount: plan.price,
		totalFormatted: formatCurrency(plan.price, "USD", locale),
		monthlyAmount,
		monthlyFormatted: formatCurrency(monthlyAmount, "USD", locale),
	};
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
			<UpgradeDialog open={open} onOpenChange={setOpen} />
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
	const [plan, setPlan] = useState<PaidPlanKey>("yearly");

	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const canLoadProfile = !isSessionPending && Boolean(session?.user);
	const { data: profile, isPending: isProfilePending } = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: canLoadProfile,
	});

	const { data: pricePreviews, isPending: isPricePreviewsPending } = useQuery({
		queryKey: ["paddle-price-previews", paidPlanPriceIds],
		queryFn: () => getPricePreviews({ priceIds: paidPlanPriceIds }),
		enabled:
			open && typeof window !== "undefined" && paidPlanPriceIds.length > 0,
		staleTime: 1000 * 60 * 5,
	});

	const resolvedPricingByKey = useMemo(() => {
		const entries = paidPlanOrder.map((p) => [
			p.key,
			resolvePlanPricing(p, pricePreviews, locale),
		]);
		return Object.fromEntries(entries) as Record<
			PaidPlanKey,
			ResolvedPlanPricing
		>;
	}, [pricePreviews, locale]);

	const trialEndDate = useMemo(
		() =>
			open ? formatTrialEndDate(TRIAL_DAYS, locale, profile?.timezone) : "",
		[open, locale, profile?.timezone],
	);

	if (isSessionPending || !session?.user) return null;
	if (isProfilePending) return null;
	if (profile?.subscription?.isPro) return null;
	if (!monthlyPlan || !threeMonthsPlan || !yearlyPlan) return null;

	const monthlyPricing = resolvedPricingByKey.monthly;
	const selectedPricing = resolvedPricingByKey[plan];
	const trialTodayPrice = formatCurrency(
		0,
		selectedPricing.currencyCode,
		locale,
	);

	const getPlanName = (key: PaidPlanKey) => {
		if (key === "yearly") return t("upgrade.yearly");
		if (key === "three_months") return t("upgrade.threeMonths");
		return t("upgrade.monthly");
	};

	const getPlanBillingSubtitle = (key: PaidPlanKey, totalFormatted: string) => {
		if (key === "yearly") {
			return t("upgrade.billedYearly", { price: totalFormatted });
		}
		if (key === "three_months") {
			return t("upgrade.billedThreeMonths", { price: totalFormatted });
		}
		return t("upgrade.billedMonthly");
	};

	const handleCheckout = async () => {
		if (!session?.user) return;
		const selected = paidPlanOrder.find((item) => item.key === plan);
		if (!selected?.paddlePriceId) {
			toast.error("Checkout is not configured.");
			return;
		}
		posthog.capture("checkout_started", {
			plan,
			price_id: selected.paddlePriceId,
		});
		setIsLoading(true);
		try {
			const opened = await openCheckout({
				priceId: selected.paddlePriceId,
				email: session.user.email,
			});
			if (opened) {
				onOpenChange(false);
			}
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] w-full max-w-[calc(100%-2rem)] gap-0 overflow-y-auto overscroll-contain rounded-[28px] bg-white px-5 pt-7 pb-6 text-[#172033] sm:max-w-[960px] sm:px-10 sm:pt-10 sm:pb-8 lg:px-12 lg:pt-14 lg:pb-8 dark:bg-white dark:text-[#172033]">
				<div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12">
					{/* Left column: Value proposition & Pro features */}
					<div className="flex flex-col">
						<div>
							<span className="-skew-x-12 inline-block rounded-md border border-[#7ACFFF]/70 bg-linear-to-br from-[#9CD8FF] via-[#DCF3FF] to-[#D8FF76] px-1.5 py-0.5 font-bold font-sans text-[#172033] text-xs shadow-[#1D92FB]/15 shadow-lg dark:border-[#7ACFFF]/50 dark:from-[#28A4FE] dark:via-[#60C8FF] dark:to-[#C6F64D] dark:text-[#172033] dark:shadow-[#28A4FE]/25">
								{t("upgrade.pro")}
							</span>
						</div>

						<DialogTitle className="mt-3 font-geist-serif font-normal text-4xl text-[#172033] leading-[1.08] tracking-[-0.03em] lg:pe-0">
							{t("upgrade.title")}
						</DialogTitle>

						<DialogDescription className="mt-3 flex items-center gap-2 font-medium text-[#0062CC] text-[15px] leading-snug">
							<span>{t("upgrade.trialCallout")}</span>
						</DialogDescription>

						<ul className="mt-10 space-y-4">
							{PRO_FEATURES.map(({ key, icon: Icon }) => (
								<li
									key={key}
									className="flex items-center gap-3.5 text-[#3A4356] text-[15px] leading-snug"
								>
									<Icon
										aria-hidden="true"
										className="size-[19px] shrink-0 text-[#687387]"
										strokeWidth={1.8}
									/>
									<span>{t(`upgrade.features.${key}`)}</span>
								</li>
							))}
						</ul>
					</div>

					{/* Right column: Recessed plan selector tray */}
					<div className="rounded-[24px] bg-[#F3F6FA] p-4 ring-1 ring-[rgba(23,32,51,0.05)] sm:p-5">
						{isPricePreviewsPending ? (
							<div className="flex flex-col gap-3">
								{[0, 1, 2].map((index) => (
									<div
										key={index}
										className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-4 ring-1 ring-[rgba(23,32,51,0.07)]"
									>
										<div className="flex min-w-0 flex-1 items-center gap-3.5">
											<Skeleton className="size-5 shrink-0 rounded-full" />
											<div className="space-y-2">
												<Skeleton className="h-4 w-24" />
												<Skeleton className="h-3.5 w-36" />
											</div>
										</div>
										<div className="flex flex-col items-end gap-1.5">
											<Skeleton className="h-6 w-20" />
											{index < 2 ? <Skeleton className="h-3 w-12" /> : null}
										</div>
									</div>
								))}
							</div>
						) : (
							<RadioGroup
								value={plan}
								onValueChange={(value) => setPlan(value as PaidPlanKey)}
								className="flex flex-col gap-3"
							>
								{paidPlanOrder.map((p) => {
									const key = p.key as PaidPlanKey;
									const isSelected = plan === key;
									const isBestValue = key === "yearly";
									const pricing = resolvedPricingByKey[key];
									const sameCurrencyAsMonthly =
										pricing.currencyCode === monthlyPricing.currencyCode;
									const baselineMonthly = sameCurrencyAsMonthly
										? monthlyPricing.monthlyAmount
										: monthlyPlan.price;
									const baselineMonthlyFormatted = sameCurrencyAsMonthly
										? monthlyPricing.monthlyFormatted
										: formatCurrency(
												monthlyPlan.price,
												pricing.currencyCode,
												locale,
											);
									const savingsPercent =
										p.months > 1 && baselineMonthly > 0
											? Math.max(
													0,
													Math.round(
														(1 - pricing.monthlyAmount / baselineMonthly) * 100,
													),
												)
											: 0;

									return (
										<Label
											key={key}
											htmlFor={`upgrade-plan-${key}`}
											className={cn(
												"relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 bg-white px-4 py-4 transition-all duration-150 focus-within:ring-2 focus-within:ring-[#28A4FE]/35",
												isBestValue && "mt-1",
												isSelected
													? "border-[#1D92FB] shadow-[0_8px_24px_-10px_rgba(29,146,251,0.34)]"
													: "border-transparent ring-1 ring-[rgba(23,32,51,0.08)] hover:ring-[rgba(23,32,51,0.2)]",
											)}
										>
											{isBestValue ? (
												<span className="-top-2.5 absolute right-4 inline-flex items-center rounded-full bg-[#0F6FD6] px-2.5 py-0.5 font-semibold text-[11px] text-white leading-tight shadow-[0_2px_8px_rgba(15,111,214,0.32)]">
													{t("upgrade.bestValue")}
												</span>
											) : null}

											<div className="flex min-w-0 items-center gap-3.5">
												<RadioGroupItem
													value={key}
													id={`upgrade-plan-${key}`}
													className="h-5 w-5 shrink-0 border-2 border-[#C5CEDB] text-[#1D92FB] data-[state=checked]:border-[#1D92FB] dark:border-[#C5CEDB] dark:data-[state=checked]:border-[#1D92FB]"
												/>
												<div className="min-w-0">
													<div className="flex flex-wrap items-center gap-2">
														<span className="font-semibold text-[#172033] text-[15px] leading-tight">
															{getPlanName(key)}
														</span>
														{savingsPercent > 0 ? (
															<span className="rounded-full bg-[#EEF7FF] px-2 py-0.5 font-semibold text-[#0062CC] text-[11px] tabular-nums leading-tight">
																{t("upgrade.save", {
																	percent: savingsPercent,
																})}
															</span>
														) : null}
													</div>
													<p className="mt-1 font-normal text-[#5B6478] text-[13px] tabular-nums leading-snug">
														{getPlanBillingSubtitle(
															key,
															pricing.totalFormatted,
														)}
													</p>
												</div>
											</div>

											<div className="shrink-0 text-right">
												<div className="flex items-baseline justify-end gap-0.5">
													<span className="font-bold text-[#172033] text-[21px] tabular-nums leading-none tracking-[-0.03em] sm:text-[23px]">
														{pricing.monthlyFormatted}
													</span>
													<span className="font-medium text-[#5B6478] text-[13px]">
														{t("upgrade.perMonthShort")}
													</span>
												</div>
												{savingsPercent > 0 ? (
													<div className="mt-1 font-normal text-[#8892A4] text-xs tabular-nums line-through">
														{baselineMonthlyFormatted}
														{t("upgrade.perMonthShort")}
													</div>
												) : null}
											</div>
										</Label>
									);
								})}
							</RadioGroup>
						)}

						<div className="mt-4 px-1 text-center text-[#4A5568] text-[13px] tabular-nums leading-[1.5]">
							{isPricePreviewsPending ? (
								<div className="flex flex-col items-center gap-1.5 py-0.5">
									<Skeleton className="h-3.5 w-4/5" />
									<Skeleton className="h-3.5 w-3/5" />
								</div>
							) : (
								<p>
									<Trans
										t={t}
										i18nKey={`upgrade.trialBilling.${plan}`}
										values={{
											todayPrice: trialTodayPrice,
											days: TRIAL_DAYS,
											price: selectedPricing.totalFormatted,
											date: trialEndDate,
										}}
										components={{
											bold: <strong className="font-semibold text-[#172033]" />,
										}}
									/>
								</p>
							)}
						</div>

						<div className="mt-3.5">
							<Button
								type="button"
								variant="gradientBlue"
								size="xl"
								disabled={isLoading || isPricePreviewsPending}
								onClick={() => void handleCheckout()}
								className="h-12 w-full cursor-pointer rounded-xl font-semibold text-[15px] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-8px_rgba(29,146,251,0.5)] hover:brightness-[1.03]"
							>
								{isLoading ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									t("upgrade.startTrial")
								)}
							</Button>
						</div>

						<p className="mt-3 px-1 text-center text-[#5B6478] text-[11.5px] leading-relaxed">
							<Trans
								t={t}
								i18nKey="upgrade.legal"
								components={{
									terms: (
										<Link
											target="_blank"
											className="text-[#172033] underline decoration-[#172033]/25 underline-offset-2 transition-colors hover:text-[#1D92FB]"
											to="/terms"
										/>
									),
									privacy: (
										<Link
											target="_blank"
											className="text-[#172033] underline decoration-[#172033]/25 underline-offset-2 transition-colors hover:text-[#1D92FB]"
											to="/privacy"
										/>
									),
									refund: (
										<Link
											target="_blank"
											className="text-[#172033] underline decoration-[#172033]/25 underline-offset-2 transition-colors hover:text-[#1D92FB]"
											to="/refund"
										/>
									),
								}}
							/>
						</p>
					</div>
				</div>

				{/* Footer trust note */}
				<div className="mt-5 flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
					<span>Payments by</span>
					<img src="/paddle-logo.svg" alt="Paddle" className="size-10" />
				</div>
			</DialogContent>
		</Dialog>
	);
}
