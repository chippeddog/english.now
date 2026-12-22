import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import Loader from "@/components/loader";
import FocusAreasStep from "@/components/onboarding/focus-areas-step";
import InterestsStep from "@/components/onboarding/interests-step";
import NativeLanguageStep from "@/components/onboarding/nativelanguage-step";
import {
	ALL_STEPS,
	clearSavedProgress,
	defaultOnboardingData,
	GOALS,
	LEVELS,
	loadSavedProgress,
	type OnboardingData,
	type OnboardingStepId,
	saveProgress,
	TIME_OPTIONS,
} from "@/components/onboarding/onboarding-data";
import { OnboardingHeader } from "@/components/onboarding/onboarding-header";
import PaywallStep, {
	type SelectedPaywallPlan,
} from "@/components/onboarding/paywall-step";
import PlanSummaryStep from "@/components/onboarding/plan-summary-step";
import SelectionStep from "@/components/onboarding/selection-step";
import WelcomeStep from "@/components/onboarding/welcome-step";
import { getProfile } from "@/functions/get-profile";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { openCheckout } from "@/lib/paddle";
import type { BillingPeriod } from "@/lib/plans";
import { dashboardHead } from "@/utils/title";

export const Route = createFileRoute("/onboarding")({
	beforeLoad: async () => {
		const profile = await getProfile();
		if (profile?.isOnboardingCompleted) {
			throw redirect({ to: "/dashboard" });
		}
		return { profile };
	},
	head: dashboardHead,
	component: OnboardingPage,
});

function OnboardingPage() {
	const { t } = useTranslation("onboarding");
	const posthog = usePostHog();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const reduceMotion = useReducedMotion();
	const { data: session } = authClient.useSession();
	const capabilities = useCapabilities();

	const hasPaywall = capabilities.billing && capabilities.paddle;
	const steps = useMemo(
		() =>
			hasPaywall
				? ALL_STEPS
				: ALL_STEPS.filter((step) => step.id !== "paywall"),
		[hasPaywall],
	);

	const [isHydrated, setIsHydrated] = useState(false);
	const [isScrolled, setIsScrolled] = useState(false);
	const [currentStep, setCurrentStep] = useState(0);
	const [direction, setDirection] = useState<1 | -1>(1);
	const [returnToPlan, setReturnToPlan] = useState(false);
	const [data, setData] = useState<OnboardingData>(defaultOnboardingData);
	const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("yearly");
	const [submittingPlan, setSubmittingPlan] =
		useState<SelectedPaywallPlan | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const isInitialMount = useRef(true);
	const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const clearAdvanceTimer = useCallback(() => {
		if (advanceTimerRef.current) {
			clearTimeout(advanceTimerRef.current);
			advanceTimerRef.current = null;
		}
	}, []);

	useEffect(() => clearAdvanceTimer, [clearAdvanceTimer]);

	const saveOnboardingMutation = useMutation({
		mutationFn: async (input: {
			nativeLanguage: string;
			proficiencyLevel: string;
			dailyGoal: number;
			focusAreas: string[];
			interests: string[];
			goal: string;
			timezone: string;
		}) => {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/profile/onboarding`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify(input),
				},
			);
			if (!response.ok) {
				const body = (await response.json().catch(() => null)) as {
					error?: string;
				} | null;
				throw new Error(body?.error || "Failed to save onboarding preferences");
			}
			return response.json();
		},
	});

	// Hydrate saved progress once on mount
	useEffect(() => {
		const saved = loadSavedProgress(ALL_STEPS.length - 1);
		if (saved) {
			setData(saved.data);
			setCurrentStep(Math.min(saved.step, steps.length - 1));
		}
		setIsHydrated(true);
	}, [steps.length]);

	// Keep currentStep within bounds if capabilities resolve without paywall
	useEffect(() => {
		setCurrentStep((prev) => Math.min(prev, steps.length - 1));
	}, [steps.length]);

	// Persist progress to localStorage
	useEffect(() => {
		if (!isHydrated) return;
		if (isInitialMount.current) {
			isInitialMount.current = false;
			return;
		}
		saveProgress(data, currentStep);
	}, [data, currentStep, isHydrated]);

	// Track header scroll state
	useEffect(() => {
		const handleScroll = () => setIsScrolled(window.scrollY > 4);
		handleScroll();
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	const activeStep = steps[currentStep] ?? steps[0];
	const stepId: OnboardingStepId = activeStep.id;
	const planStepIndex = steps.findIndex((s) => s.id === "plan");

	const goToStep = useCallback(
		(targetIndex: number, dir: 1 | -1) => {
			clearAdvanceTimer();
			setSubmitError(null);
			setDirection(dir);
			setCurrentStep(Math.max(0, Math.min(targetIndex, steps.length - 1)));
			window.scrollTo({ top: 0, behavior: "instant" });
		},
		[clearAdvanceTimer, steps.length],
	);

	const nextStep = useCallback(() => {
		if (returnToPlan && planStepIndex !== -1) {
			setReturnToPlan(false);
			goToStep(planStepIndex, 1);
			return;
		}
		if (currentStep < steps.length - 1) {
			goToStep(currentStep + 1, 1);
		}
	}, [currentStep, goToStep, planStepIndex, returnToPlan, steps.length]);

	const prevStep = useCallback(() => {
		if (returnToPlan && planStepIndex !== -1) {
			setReturnToPlan(false);
			goToStep(planStepIndex, -1);
			return;
		}
		if (currentStep > 0) {
			goToStep(currentStep - 1, -1);
		}
	}, [currentStep, goToStep, planStepIndex, returnToPlan]);

	const handleEditFromPlan = useCallback(
		(targetStepId: OnboardingStepId) => {
			const idx = steps.findIndex((s) => s.id === targetStepId);
			if (idx === -1) return;
			setReturnToPlan(true);
			goToStep(idx, -1);
		},
		[goToStep, steps],
	);

	const selectSingleAndAdvance = useCallback(
		(key: "nativeLanguage" | "level" | "goal" | "time", value: string) => {
			clearAdvanceTimer();
			setData((prev) => ({ ...prev, [key]: value }));
			advanceTimerRef.current = setTimeout(() => {
				advanceTimerRef.current = null;
				nextStep();
			}, 240);
		},
		[clearAdvanceTimer, nextStep],
	);

	const toggleFocus = useCallback((focusId: string) => {
		setData((prev) => ({
			...prev,
			focus: prev.focus.includes(focusId)
				? prev.focus.filter((f) => f !== focusId)
				: [...prev.focus, focusId],
		}));
	}, []);

	const toggleInterest = useCallback((interestId: string) => {
		setData((prev) => ({
			...prev,
			interests: prev.interests.includes(interestId)
				? prev.interests.filter((i) => i !== interestId)
				: [...prev.interests, interestId],
		}));
	}, []);

	const canProceed = useCallback(() => {
		switch (stepId) {
			case "native-language":
				return Boolean(data.nativeLanguage);
			case "level":
				return Boolean(data.level);
			case "goal":
				return Boolean(data.goal);
			case "time":
				return Boolean(data.time);
			case "focus":
				return data.focus.length > 0;
			case "interests":
				return data.interests.length > 0;
			default:
				return true;
		}
	}, [data, stepId]);

	const completeOnboarding = useCallback(
		async (plan: PaddlePlan | "free") => {
			const planKey = plan === "free" ? "free" : plan.key;
			if (submittingPlan !== null) return;
			setSubmitError(null);
			setSubmittingPlan(planKey);

			try {
				const dailyGoalMinutes = Number.parseInt(data.time, 10) || 10;

				await saveOnboardingMutation.mutateAsync({
					nativeLanguage: data.nativeLanguage || "en",
					proficiencyLevel: data.level || "beginner",
					dailyGoal: dailyGoalMinutes,
					focusAreas: data.focus.length > 0 ? data.focus : ["speaking"],
					interests: data.interests,
					goal: data.goal || "personal",
					timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
				});

				posthog.capture("onboarding_completed", {
					selected_plan: planKey,
					level: data.level || "beginner",
					goal: data.goal || "personal",
					daily_goal_minutes: dailyGoalMinutes,
					focus_areas: data.focus,
					interests: data.interests,
					native_language: data.nativeLanguage || "en",
					has_paid_plan: plan !== "free",
				});

				clearSavedProgress();
				try {
					localStorage.setItem("selected-plan", planKey);
				} catch {
					// Ignore storage errors
				}

				if (plan !== "free" && session?.user) {
					if (!(await openCheckout(plan, session.user.email))) {
						void queryClient.invalidateQueries({ queryKey: ["paddle-prices"] });
					}
					setSubmittingPlan(null);
					return;
				}

				navigate({ to: "/journey" });
			} catch (err) {
				const message =
					err instanceof Error
						? err.message
						: "Something went wrong saving your preferences. Please try again.";
				setSubmitError(message);
				toast.error(message);
				setSubmittingPlan(null);
			}
		},
		[
			data,
			navigate,
			posthog,
			queryClient,
			saveOnboardingMutation,
			session,
			submittingPlan,
		],
	);

	// Subtle keyboard navigation: Escape goes back when not typing
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || currentStep === 0) return;
			const target = event.target as HTMLElement | null;
			if (
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.isContentEditable)
			) {
				return;
			}
			prevStep();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [currentStep, prevStep]);

	const handleSignOut = useCallback(() => {
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					navigate({ to: "/" });
				},
			},
		});
	}, [navigate]);

	const firstName = session?.user?.name?.trim().split(/\s+/)[0] || null;
	const editCtaLabel = returnToPlan ? t("header.backToPlan") : undefined;

	if (!isHydrated) {
		return (
			<div className="flex min-h-dvh items-center justify-center">
				<Loader />
			</div>
		);
	}

	const renderQuestionContent = () => {
		switch (stepId) {
			case "native-language":
				return (
					<NativeLanguageStep
						selected={data.nativeLanguage}
						onSelect={(id) => selectSingleAndAdvance("nativeLanguage", id)}
					/>
				);
			case "level":
				return (
					<SelectionStep
						title={t("level.title")}
						options={LEVELS.map((l) => ({
							id: l.id,
							name: t(`level.options.${l.id}.name`),
							description: t(`level.options.${l.id}.description`),
							cefr: l.cefr,
							cefrBadgeClass: l.badgeClass,
							levelBars: l.bars,
						}))}
						selected={data.level}
						onSelect={(id) => selectSingleAndAdvance("level", id)}
					/>
				);
			case "goal":
				return (
					<SelectionStep
						title={t("goal.title")}
						options={GOALS.map((g) => ({
							id: g.id,
							name: t(`goal.options.${g.id}.name`),
							description: t(`goal.options.${g.id}.description`),
							IconComponent: g.icon,
							tintClass: g.tintClass,
							iconClass: g.iconClass,
						}))}
						selected={data.goal}
						onSelect={(id) => selectSingleAndAdvance("goal", id)}
					/>
				);
			case "time":
				return (
					<SelectionStep
						title={t("time.title")}
						options={TIME_OPTIONS.map((option) => ({
							id: option.id,
							name: t(`time.options.${option.id}.name`),
							description: t(`time.options.${option.id}.description`),
							shortLabel: option.shortLabel,
							meta: t("time.weeklyFormat", {
								minutes: `${option.weeklyMinutes}${option.id === "20" ? "+" : ""}`,
							}),
							badge: option.recommended ? t("time.recommended") : undefined,
						}))}
						selected={data.time}
						onSelect={(id) => selectSingleAndAdvance("time", id)}
					/>
				);
			case "focus":
				return (
					<FocusAreasStep
						selected={data.focus}
						onToggle={toggleFocus}
						onNext={nextStep}
						canProceed={canProceed()}
						ctaLabel={editCtaLabel}
					/>
				);
			case "interests":
				return (
					<InterestsStep
						selected={data.interests}
						onToggle={toggleInterest}
						onNext={nextStep}
						canProceed={canProceed()}
						ctaLabel={editCtaLabel}
					/>
				);
			default:
				return null;
		}
	};

	const transitionProps = reduceMotion
		? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 1 } }
		: {
				initial: { opacity: 0, x: direction * 16 },
				animate: { opacity: 1, x: 0 },
				exit: { opacity: 0, x: direction * -12 },
				transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] as const },
			};

	return (
		<div className="relative flex min-h-dvh flex-col">
			<OnboardingHeader
				stepId={stepId}
				canGoBack={currentStep > 0}
				isEditingFromPlan={returnToPlan}
				onBack={prevStep}
				onSignOut={handleSignOut}
				isScrolled={isScrolled}
			/>

			<main className="flex flex-1 flex-col">
				{activeStep.isQuestion ? (
					<div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 pt-6 pb-14 sm:px-6 lg:py-12">
						<AnimatePresence mode="wait" initial={false}>
							<motion.div key={stepId} {...transitionProps}>
								{renderQuestionContent()}
							</motion.div>
						</AnimatePresence>
					</div>
				) : (
					<AnimatePresence mode="wait" initial={false}>
						<motion.div
							key={stepId}
							{...transitionProps}
							className="flex flex-1 flex-col"
						>
							{stepId === "welcome" ? (
								<WelcomeStep onNext={nextStep} firstName={firstName} />
							) : null}
							{stepId === "plan" ? (
								<PlanSummaryStep
									data={data}
									onNext={() => {
										if (hasPaywall) {
											nextStep();
										} else {
											void completeOnboarding("free");
										}
									}}
									onEditStep={handleEditFromPlan}
									hasPaywall={hasPaywall}
									isSubmitting={submittingPlan !== null}
									error={submitError}
								/>
							) : null}
							{stepId === "paywall" ? (
								<PaywallStep
									billingPeriod={billingPeriod}
									onBillingPeriodChange={setBillingPeriod}
									onSelectPro={(plan) => void completeOnboarding(plan)}
									onSelectFree={() => void completeOnboarding("free")}
									submittingPlan={submittingPlan}
									error={submitError}
								/>
							) : null}
						</motion.div>
					</AnimatePresence>
				)}
			</main>
		</div>
	);
}
