import { Trans, useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	AudioWaveform,
	BookmarkCheck,
	BookOpen,
	ChevronLeft,
	ChevronRight,
	Compass,
	Loader2,
	PhoneCall,
	Star,
	TrendingUp,
	XIcon,
	Zap,
} from "lucide-react";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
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
	DialogClose,
	DialogDescription,
	DialogPortal,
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

type LearnerTestimonial = {
	name: string;
	initials: string;
	flag: string;
	country: string;
	rating: 4 | 5;
	tone: string;
	quote: string;
};

const LEARNER_TESTIMONIALS: readonly LearnerTestimonial[] = [
	{
		name: "Mariana Costa",
		initials: "MC",
		flag: "🇧🇷",
		country: "Brazil",
		rating: 5,
		tone: "bg-sky-100 text-sky-900",
		quote:
			"I used to freeze in meetings. After two months of calls with Leo, I gave my first status update in English without notes.",
	},
	{
		name: "Lucía Fernández",
		initials: "LF",
		flag: "🇪🇸",
		country: "Spain",
		rating: 5,
		tone: "bg-emerald-100 text-emerald-900",
		quote:
			"Role-plays for job interviews were exactly what I needed. I got the offer, and the interview was in English.",
	},
	{
		name: "Kenji Watanabe",
		initials: "KW",
		flag: "🇯🇵",
		country: "Japan",
		rating: 5,
		tone: "bg-amber-100 text-amber-900",
		quote:
			"The corrections arrive while I'm still talking, so I actually remember them. Textbooks never did that for me.",
	},
	{
		name: "Olena Kovalenko",
		initials: "OK",
		flag: "🇺🇦",
		country: "Ukraine",
		rating: 5,
		tone: "bg-violet-100 text-violet-900",
		quote:
			"No judgement, no waiting for a tutor's calendar. I practice at 6 a.m. before work and it just fits.",
	},
	{
		name: "Aylin Demir",
		initials: "AD",
		flag: "🇹🇷",
		country: "Turkey",
		rating: 5,
		tone: "bg-orange-100 text-orange-900",
		quote:
			"I tried four apps. This is the only one where I speak more than I tap. Fifteen minutes a day and it adds up.",
	},
	{
		name: "Rahul Mehta",
		initials: "RM",
		flag: "🇮🇳",
		country: "India",
		rating: 5,
		tone: "bg-rose-100 text-rose-900",
		quote:
			"The feedback after each session is gold: what I said, a better way to say it, and why. Simple and clear.",
	},
];

function getCircularOffset(index: number, activeIndex: number, length: number) {
	let offset = index - activeIndex;
	const half = Math.floor(length / 2);
	if (offset > half) offset -= length;
	if (offset < -half) offset += length;
	return offset;
}

const LAUREL_LEAVES = [
	{ x: 27, y: 69, rotate: 100, scale: 0.92 },
	{ x: 25, y: 67, rotate: -65, scale: 0.92 },
	{ x: 19, y: 60, rotate: 58, scale: 0.98 },
	{ x: 17, y: 59, rotate: -48, scale: 0.98 },
	{ x: 13, y: 48, rotate: 36, scale: 1.02 },
	{ x: 11, y: 48, rotate: -36, scale: 1 },
	{ x: 11, y: 35, rotate: 24, scale: 1 },
	{ x: 9.5, y: 35, rotate: -24, scale: 0.98 },
	{ x: 14, y: 23, rotate: 32, scale: 0.92 },
	{ x: 12, y: 23, rotate: -14, scale: 0.9 },
	{ x: 19, y: 15, rotate: 2, scale: 0.82 },
	{ x: 22, y: 14, rotate: 36, scale: 0.84 },
] as const;

function LaurelBranch({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 42 78"
			fill="currentColor"
			className={cn(
				"h-12 w-7 shrink-0 text-[#BEC6D4] sm:h-14 sm:w-8",
				className,
			)}
		>
			{LAUREL_LEAVES.map((leaf) => (
				<path
					key={`${leaf.x}-${leaf.y}-${leaf.rotate}`}
					d="M0 0 C-3.4 -3.6 -3.4 -9.4 0 -13 C3.4 -9.4 3.4 -3.6 0 0 Z"
					transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
				/>
			))}
		</svg>
	);
}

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
	const [testimonialIndex, setTestimonialIndex] = useState(0);
	const [isReviewsPaused, setIsReviewsPaused] = useState(false);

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

	useEffect(() => {
		if (!open || isReviewsPaused) return;
		if (
			typeof window !== "undefined" &&
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		) {
			return;
		}
		const timer = window.setTimeout(() => {
			setTestimonialIndex((prev) => (prev + 1) % LEARNER_TESTIMONIALS.length);
		}, 4500);
		return () => window.clearTimeout(timer);
	}, [open, isReviewsPaused, testimonialIndex]);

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

	const showPreviousTestimonial = () => {
		setTestimonialIndex(
			(prev) =>
				(prev - 1 + LEARNER_TESTIMONIALS.length) % LEARNER_TESTIMONIALS.length,
		);
	};

	const showNextTestimonial = () => {
		setTestimonialIndex((prev) => (prev + 1) % LEARNER_TESTIMONIALS.length);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogPortal>
				<DialogPrimitive.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-[#F6F8FB] duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in" />
				<DialogPrimitive.Content className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-y-auto overscroll-contain bg-[#F6F8FB] outline-none duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in">
					{/* Full-width top header bar */}
					<header className="shrink-0">
						<div className="mx-auto flex w-full max-w-[1160px] items-center justify-between px-4 py-3.5 sm:px-8 sm:py-5">
							<DialogClose
								aria-label={t("upgrade.back")}
								className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 font-medium text-[#5B6478] text-sm transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40"
							>
								<ArrowLeft className="size-4" />
								<span>{t("upgrade.back")}</span>
							</DialogClose>

							<div className="flex items-center gap-3 sm:gap-5">
								<DialogClose
									aria-label={t("upgrade.close")}
									className="flex size-10 cursor-pointer items-center justify-center rounded-full text-[#5B6478] transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40"
								>
									<XIcon className="size-5" />
								</DialogClose>
							</div>
						</div>
					</header>

					{/* Centered full-screen content area */}
					<div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-4 pt-2 pb-10 sm:px-6 sm:pb-14">
						<div className="my-auto">
							<div className="rounded-[28px] bg-white px-5 py-7 shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_20px_50px_-24px_rgba(23,32,51,0.12)] sm:px-10 sm:py-10 lg:px-12 lg:py-12">
								<div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12">
									{/* Left column: Value proposition & Pro features */}
									<div className="flex flex-col">
										<div>
											<span className="-skew-x-12 inline-block rounded-md border border-[#7ACFFF]/70 bg-linear-to-br from-[#9CD8FF] via-[#DCF3FF] to-[#D8FF76] px-1.5 py-0.5 font-bold font-sans text-[#172033] text-xs shadow-[#1D92FB]/15 shadow-lg dark:border-[#7ACFFF]/50 dark:from-[#28A4FE] dark:via-[#60C8FF] dark:to-[#C6F64D] dark:text-[#172033] dark:shadow-[#28A4FE]/25">
												{t("upgrade.pro")}
											</span>
										</div>

										<DialogTitle className="mt-3 font-geist-serif font-normal text-4xl text-[#172033] leading-[1.08] tracking-[-0.03em]">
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
															{index < 2 ? (
																<Skeleton className="h-3 w-12" />
															) : null}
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
														pricing.currencyCode ===
														monthlyPricing.currencyCode;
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
																		(1 -
																			pricing.monthlyAmount / baselineMonthly) *
																			100,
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
															bold: (
																<strong className="font-semibold text-[#172033]" />
															),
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

								{/* Fanned learner reviews carousel & laurel trust badges */}
								<div className="-mx-5 sm:-mx-10 lg:-mx-12 relative mt-7 overflow-hidden border-[rgba(23,32,51,0.06)] border-t pt-7 pb-2 sm:mt-8 sm:pt-8">
									{/* Hardcoded laurel trust badges */}
									<div className="mt-1 mb-8 flex flex-wrap items-center justify-center gap-7 px-5 sm:gap-12">
										<div className="flex items-center gap-2">
											<LaurelBranch />
											<div className="text-center">
												<div className="flex items-center justify-center gap-1.5">
													<Star
														aria-hidden="true"
														className="size-5 fill-[#FFB800] text-[#FFB800] sm:size-5.5"
													/>
													<span className="font-bold text-[#172033] text-[22px] tabular-nums leading-none tracking-[-0.03em] sm:text-[26px]">
														4.8
													</span>
												</div>
												<div className="mt-1 font-medium text-[#5B6478] text-xs sm:text-[13px]">
													2,400+ ratings
												</div>
											</div>
											<LaurelBranch className="-scale-x-100" />
										</div>

										<div className="flex items-center gap-2">
											<LaurelBranch />
											<div className="text-center">
												<div className="font-bold text-[#172033] text-[22px] tabular-nums leading-none tracking-[-0.03em] sm:text-[26px]">
													10,000+
												</div>
												<div className="mt-1 font-medium text-[#5B6478] text-xs sm:text-[13px]">
													learners
												</div>
											</div>
											<LaurelBranch className="-scale-x-100" />
										</div>
									</div>
									<section
										aria-label="Learner reviews"
										aria-roledescription="carousel"
										className="relative pb-7 sm:pb-8"
										onMouseEnter={() => setIsReviewsPaused(true)}
										onMouseLeave={() => setIsReviewsPaused(false)}
										onFocus={() => setIsReviewsPaused(true)}
										onBlur={(event) => {
											if (
												!event.currentTarget.contains(
													event.relatedTarget as Node | null,
												)
											) {
												setIsReviewsPaused(false);
											}
										}}
									>
										<div
											aria-hidden="true"
											className="pointer-events-none absolute inset-y-0 left-0 z-15 w-8 bg-linear-to-r from-white via-white/80 to-transparent sm:w-16"
										/>
										<div
											aria-hidden="true"
											className="pointer-events-none absolute inset-y-0 right-0 z-15 w-8 bg-linear-to-l from-white via-white/80 to-transparent sm:w-16"
										/>

										<div className="relative mx-auto h-[180px] w-[calc(100%-48px)] max-w-[420px] sm:h-[172px]">
											{LEARNER_TESTIMONIALS.map((item, idx) => {
												const offset = getCircularOffset(
													idx,
													testimonialIndex,
													LEARNER_TESTIMONIALS.length,
												);
												const isActive = offset === 0;
												const isPrev = offset === -1;
												const isNext = offset === 1;
												const isVisible = isActive || isPrev || isNext;

												return (
													<figure
														key={item.name}
														aria-hidden={!isActive}
														onClick={
															isPrev
																? showPreviousTestimonial
																: isNext
																	? showNextTestimonial
																	: undefined
														}
														className={cn(
															"absolute inset-0 flex flex-col justify-between rounded-[20px] border border-[#E5E9F0] bg-white px-5 py-4 text-left transition-all duration-300 ease-out motion-reduce:transition-none sm:px-6 sm:py-4.5",
															isActive &&
																"z-20 translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 shadow-[0_12px_28px_-12px_rgba(23,32,51,0.12),0_2px_6px_-2px_rgba(23,32,51,0.04)]",
															isPrev &&
																"-translate-x-[62%] sm:-translate-x-[72%] -rotate-[5.5deg] z-10 translate-y-2.5 scale-[0.94] cursor-pointer opacity-95 shadow-[0_6px_18px_-10px_rgba(23,32,51,0.08)]",
															isNext &&
																"z-10 translate-x-[62%] translate-y-2.5 rotate-[5.5deg] scale-[0.94] cursor-pointer opacity-95 shadow-[0_6px_18px_-10px_rgba(23,32,51,0.08)] sm:translate-x-[72%]",
															!isVisible &&
																offset < 0 &&
																"-translate-x-[120%] -rotate-[9deg] pointer-events-none z-0 translate-y-5 scale-[0.9] opacity-0",
															!isVisible &&
																offset > 0 &&
																"pointer-events-none z-0 translate-x-[120%] translate-y-5 rotate-[9deg] scale-[0.9] opacity-0",
														)}
													>
														<div>
															<div
																role="img"
																aria-label={`${item.rating} out of 5 stars`}
																className="mb-2 flex items-center gap-0.5"
															>
																{[1, 2, 3, 4, 5].map((star) => (
																	<Star
																		key={star}
																		aria-hidden="true"
																		className={cn(
																			"size-3.5",
																			star <= item.rating
																				? "fill-[#FFB800] text-[#FFB800]"
																				: "fill-[#E4E8EE] text-[#E4E8EE]",
																		)}
																	/>
																))}
															</div>
															<blockquote className="line-clamp-3 text-[#172033] text-[13.5px] leading-[1.48] sm:text-[14px]">
																{item.quote}
															</blockquote>
														</div>

														<figcaption className="mt-3 flex items-center gap-2.5">
															<span
																aria-hidden="true"
																className={cn(
																	"flex size-9 shrink-0 items-center justify-center rounded-full font-semibold text-xs ring-1 ring-black/5",
																	item.tone,
																)}
															>
																{item.initials}
															</span>
															<div className="min-w-0">
																<div className="truncate font-semibold text-[#172033] text-[13.5px] leading-snug">
																	{item.name}
																</div>
																<div className="mt-0.5 flex items-center gap-1.5 text-[#5B6478] text-xs leading-snug">
																	<span className="truncate">
																		<span aria-hidden="true">{item.flag}</span>{" "}
																		{item.country}
																	</span>
																</div>
															</div>
														</figcaption>
													</figure>
												);
											})}

											<button
												type="button"
												onClick={showPreviousTestimonial}
												aria-label={t("upgrade.previousTestimonial")}
												className="-left-4 -translate-y-1/2 absolute top-1/2 z-30 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#172033] shadow-[0_6px_18px_-4px_rgba(23,32,51,0.16),0_0_0_1px_rgba(23,32,51,0.06)] transition-transform duration-150 hover:scale-105 hover:bg-[#FAFBFD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40 active:scale-95 sm:size-9"
											>
												<ChevronLeft className="size-3.5" />
											</button>

											<button
												type="button"
												onClick={showNextTestimonial}
												aria-label={t("upgrade.nextTestimonial")}
												className="-right-4 -translate-y-1/2 absolute top-1/2 z-30 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#172033] shadow-[0_6px_18px_-4px_rgba(23,32,51,0.16),0_0_0_1px_rgba(23,32,51,0.06)] transition-transform duration-150 hover:scale-105 hover:bg-[#FAFBFD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40 active:scale-95 sm:size-9"
											>
												<ChevronRight className="size-3.5" />
											</button>
										</div>
									</section>
								</div>
							</div>

							{/* Footer trust note */}
							<div className="mt-5 flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
								<span>Payments by</span>
								<img src="/paddle-logo.svg" alt="Paddle" className="size-10" />
							</div>
						</div>
					</div>
				</DialogPrimitive.Content>
			</DialogPortal>
		</Dialog>
	);
}
