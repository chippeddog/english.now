import {
	LEARNER_AGES,
	LEARNER_GENDERS,
	type LearnerAge,
	type LearnerGender,
} from "@english.now/api/services/learner";
import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CefrBadge } from "@/components/dashboard/home/shared";
import Loader from "@/components/loader";
import DayStep from "@/components/onboarding/day-step";
import FocusAreasStep from "@/components/onboarding/focus-areas-step";
import GrowthStep from "@/components/onboarding/growth-step";
import InterestsStep from "@/components/onboarding/interests-step";
import NativeLanguageStep from "@/components/onboarding/nativelanguage-step";
import {
	AGE_LABELS,
	clearSavedProgress,
	defaultOnboardingData,
	GOALS,
	getAgePortrait,
	getGenderPortrait,
	getMinutes,
	getTutorId,
	isAnswered,
	LEVELS,
	loadSavedProgress,
	type OnboardingData,
	type OnboardingStepId,
	SKIPPED,
	STEPS,
	saveProgress,
	TIME_OPTIONS,
} from "@/components/onboarding/onboarding-data";
import { OnboardingHeader } from "@/components/onboarding/onboarding-header";
import PaywallStep, {
	type SelectedPaywallPlan,
} from "@/components/onboarding/paywall-step";
import PlanStep from "@/components/onboarding/plan-step";
import PortraitStep from "@/components/onboarding/portrait-step";
import SelectionStep, {
	HourDial,
	LevelBars,
} from "@/components/onboarding/selection-step";
import TalkStep from "@/components/onboarding/talk-step";
import TutorStep from "@/components/onboarding/tutor-step";
import WelcomeStep from "@/components/onboarding/welcome-step";
import { useProOffer } from "@/components/pricing/pro-offer";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/functions/get-profile";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { openCheckout } from "@/lib/paddle";
import { cn } from "@/lib/utils";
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

type SaveInput = {
	gender: LearnerGender | null;
	ageRange: LearnerAge | null;
	nativeLanguage: string;
	proficiencyLevel: string;
	dailyGoal: number;
	focusAreas: string[];
	interests: string[];
	goal: string;
	preferredTutorId: string;
	timezone: string;
};

/** Keys typed into a field, or meant for the focused control, are not for us. */
function isControl(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		!!target.closest("a, button, input, textarea, select, [role=menu]")
	);
}

function OnboardingPage() {
	const { t } = useTranslation("onboarding");
	const { t: tCommon } = useTranslation("common");
	const posthog = usePostHog();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const reduceMotion = useReducedMotion();
	const { data: session } = authClient.useSession();
	const capabilities = useCapabilities();

	const hasPaywall = capabilities.billing && capabilities.paddle;
	const steps = useMemo(
		() => STEPS.filter((step) => hasPaywall || step.id !== "paywall"),
		[hasPaywall],
	);

	const [isHydrated, setIsHydrated] = useState(false);
	const [data, setData] = useState<OnboardingData>(defaultOnboardingData);
	const [savedStep, setSavedStep] = useState<OnboardingStepId>("welcome");
	const [direction, setDirection] = useState<1 | -1>(1);
	const [returnToPlan, setReturnToPlan] = useState(false);
	/** Set on the way back, when an instant question needs a way forward. */
	const [wasAnswered, setWasAnswered] = useState(false);
	const [submittingPlan, setSubmittingPlan] =
		useState<SelectedPaywallPlan | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const advanceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const continueRef = useRef<HTMLButtonElement>(null);

	// The paywall can disappear once the server reports what it supports.
	const step = steps.find(({ id }) => id === savedStep) ?? {
		id: "plan" as const,
		kind: "stage" as const,
	};
	const index = steps.findIndex(({ id }) => id === step.id);
	const planIndex = steps.findIndex(({ id }) => id === "plan");
	const offer = useProOffer(hasPaywall && index >= planIndex);

	useEffect(() => () => clearTimeout(advanceTimer.current), []);

	// Hydrate saved progress once on mount
	useEffect(() => {
		const saved = loadSavedProgress();
		if (saved) {
			setData(saved.data);
			setSavedStep(saved.step);
			setWasAnswered(isAnswered(saved.step, saved.data));
		}
		setIsHydrated(true);
	}, []);

	useEffect(() => {
		if (isHydrated) saveProgress(data, savedStep);
	}, [data, savedStep, isHydrated]);

	useEffect(() => {
		if (isHydrated) {
			posthog.capture("onboarding_step_viewed", { step: step.id });
		}
	}, [isHydrated, posthog, step.id]);

	const goToStep = useCallback(
		(id: OnboardingStepId, dir: 1 | -1) => {
			clearTimeout(advanceTimer.current);
			setSubmitError(null);
			setDirection(dir);
			setWasAnswered(isAnswered(id, data));
			setSavedStep(id);
			window.scrollTo({ top: 0, behavior: "instant" });
		},
		[data],
	);

	const move = useCallback(
		(dir: 1 | -1) => {
			// An answer changed from the plan leads straight back to it.
			const target = returnToPlan ? "plan" : steps[index + dir]?.id;
			setReturnToPlan(false);
			if (target) goToStep(target, dir);
		},
		[goToStep, index, returnToPlan, steps],
	);

	const answerAndMove = (
		key: "gender" | "age" | "nativeLanguage" | "level" | "goal" | "time",
		value: string,
	) => {
		clearTimeout(advanceTimer.current);
		setData((prev) => ({ ...prev, [key]: value }));
		// Long enough to see the choice land.
		advanceTimer.current = setTimeout(() => move(1), 240);
	};

	const toggle = (key: "focus" | "interests", id: string) =>
		setData((prev) => ({
			...prev,
			[key]: prev[key].includes(id)
				? prev[key].filter((item) => item !== id)
				: [...prev[key], id],
		}));

	const saveOnboarding = useMutation({
		mutationFn: async (input: SaveInput) => {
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
				throw new Error(`Saving onboarding failed: ${response.status}`);
			}
		},
	});

	const completeOnboarding = async (plan: PaddlePlan | "free") => {
		if (submittingPlan !== null) return;
		const planKey = plan === "free" ? "free" : plan.key;
		const answers: SaveInput = {
			gender: data.gender === SKIPPED ? null : data.gender || null,
			ageRange: data.age === SKIPPED ? null : data.age || null,
			nativeLanguage: data.nativeLanguage || "en",
			proficiencyLevel: data.level || "beginner",
			dailyGoal: getMinutes(data.time),
			focusAreas: data.focus.length > 0 ? data.focus : ["speaking"],
			interests: data.interests,
			goal: data.goal || "personal",
			preferredTutorId: getTutorId(data),
			timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
		};
		setSubmitError(null);
		setSubmittingPlan(planKey);

		try {
			await saveOnboarding.mutateAsync(answers);

			posthog.capture("onboarding_completed", {
				selected_plan: planKey,
				level: answers.proficiencyLevel,
				goal: answers.goal,
				daily_goal_minutes: answers.dailyGoal,
				focus_areas: answers.focusAreas,
				interests: answers.interests,
				native_language: answers.nativeLanguage,
				tutor: answers.preferredTutorId,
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

			navigate({ to: "/dashboard" });
		} catch (error) {
			console.error(error);
			setSubmitError(t("saveError"));
			setSubmittingPlan(null);
		}
	};

	// Escape goes back. Enter continues, unless a control has the focus.
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || step.id === "welcome") return;
			if (event.key === "Escape") move(-1);
			if (event.key === "Enter" && !isControl(event.target)) {
				event.preventDefault();
				continueRef.current?.click();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [move, step.id]);

	const handleSignOut = () =>
		authClient.signOut({
			fetchOptions: { onSuccess: () => navigate({ to: "/" }) },
		});

	if (!isHydrated) {
		return (
			<div className="flex min-h-dvh items-center justify-center">
				<Loader />
			</div>
		);
	}

	const renderStep = () => {
		switch (step.id) {
			case "gender":
				return (
					<PortraitStep
						title={t("gender.title")}
						subtitle={t("gender.subtitle")}
						options={[
							...LEARNER_GENDERS.map((id) => ({
								id,
								label: t(`gender.options.${id}`),
								portrait: getGenderPortrait(id),
							})),
							{ id: SKIPPED, label: t("preferNotToSay") },
						]}
						selected={data.gender}
						onSelect={(id) => answerAndMove("gender", id)}
					/>
				);
			case "age":
				return (
					<PortraitStep
						title={t("age.title")}
						subtitle={t("age.subtitle")}
						options={[
							...LEARNER_AGES.map((id) => ({
								id,
								label:
									id === "under-18" ? (
										t("age.under18")
									) : (
										<bdi dir="ltr">{AGE_LABELS[id]}</bdi>
									),
								portrait: getAgePortrait(id, data.gender),
							})),
							{ id: SKIPPED, label: t("preferNotToSay") },
						]}
						selected={data.age}
						onSelect={(id) => answerAndMove("age", id)}
					/>
				);
			case "native-language":
				return (
					<NativeLanguageStep
						selected={data.nativeLanguage}
						onSelect={(id) => answerAndMove("nativeLanguage", id)}
					/>
				);
			case "goal":
				return (
					<SelectionStep
						title={t("goal.title")}
						subtitle={t("goal.subtitle")}
						columns={2}
						options={GOALS.map((goal) => ({
							id: goal.id,
							name: t(`goal.options.${goal.id}.name`),
							description: t(`goal.options.${goal.id}.description`),
							leading: (
								<span
									className={cn(
										"flex size-11 shrink-0 items-center justify-center rounded-xl",
										goal.tintClass,
										goal.iconClass,
									)}
								>
									<goal.icon className="size-5" />
								</span>
							),
						}))}
						selected={data.goal}
						onSelect={(id) => answerAndMove("goal", id)}
					/>
				);
			case "level":
				return (
					<SelectionStep
						title={t("level.title")}
						subtitle={t("level.subtitle")}
						options={LEVELS.map((level) => ({
							id: level.id,
							name: t(`level.options.${level.id}.name`),
							description: t(`level.options.${level.id}.description`),
							leading: <LevelBars value={level.bars} />,
							badge: <CefrBadge level={level.cefr} className="h-5 px-1.5" />,
						}))}
						selected={data.level}
						onSelect={(id) => answerAndMove("level", id)}
					/>
				);
			case "talk":
				return <TalkStep goal={data.goal} />;
			case "interests":
				return (
					<InterestsStep
						selected={data.interests}
						onToggle={(id) => toggle("interests", id)}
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
							leading: <HourDial minutes={option.minutes} />,
							badge:
								"recommended" in option ? (
									<span className="rounded-md bg-ice px-1.5 py-0.5 font-medium text-cobalt text-xs">
										{t("time.recommended")}
									</span>
								) : null,
						}))}
						selected={data.time}
						onSelect={(id) => answerAndMove("time", id)}
					/>
				);
			case "day":
				return <DayStep minutes={getMinutes(data.time)} />;
			case "focus":
				return (
					<FocusAreasStep
						selected={data.focus}
						onToggle={(id) => toggle("focus", id)}
					/>
				);
			case "growth":
				return (
					<GrowthStep minutes={getMinutes(data.time)} focus={data.focus} />
				);
			case "tutor":
				return (
					<TutorStep
						goal={data.goal}
						selected={getTutorId(data)}
						onSelect={(tutor) => setData((prev) => ({ ...prev, tutor }))}
					/>
				);
			case "plan":
				return (
					<PlanStep
						data={data}
						disabled={submittingPlan !== null}
						onEditStep={(id) => {
							goToStep(id, -1);
							setReturnToPlan(true);
						}}
					/>
				);
			default:
				return null;
		}
	};

	const transition = reduceMotion
		? { initial: false as const }
		: {
				initial: { opacity: 0, x: direction * 16 },
				animate: { opacity: 1, x: 0 },
				exit: { opacity: 0, x: direction * -12 },
				transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] as const },
			};

	const error = submitError ? (
		<p
			role="alert"
			className="mx-auto mb-3 w-full max-w-md rounded-xl bg-rose-50 px-4 py-2.5 text-center text-rose-700 text-sm"
		>
			{submitError}
		</p>
	) : null;

	if (step.id === "welcome") {
		return (
			<main className="flex min-h-dvh flex-col">
				<WelcomeStep
					onNext={() => move(1)}
					onSignOut={handleSignOut}
					firstName={session?.user?.name?.trim().split(/\s+/)[0] || null}
				/>
			</main>
		);
	}

	const header = (
		<OnboardingHeader
			progress={
				step.id === "paywall" ? null : { current: index, total: planIndex }
			}
			backLabel={
				returnToPlan ? t("header.backToPlan") : tCommon("actions.back")
			}
			onBack={() => move(-1)}
		/>
	);

	if (step.id === "paywall") {
		return (
			<div className="flex min-h-dvh flex-col">
				{header}
				<main className="flex flex-1 flex-col">
					{error}
					<PaywallStep
						offer={offer}
						onSelectPro={(plan) => void completeOnboarding(plan)}
						onSelectFree={() => void completeOnboarding("free")}
						submittingPlan={submittingPlan}
					/>
				</main>
			</div>
		);
	}

	const isLastStep = index === steps.length - 1;
	const showContinue = step.kind !== "instant" || wasAnswered;

	return (
		<div className="flex min-h-dvh flex-col">
			{header}
			{/* One height for every step on larger screens, so the title and the
			    button stay where they are from question to question. */}
			<main
				className={cn(
					"mx-auto flex w-full flex-1 flex-col px-4 sm:my-auto sm:min-h-[min(calc(100dvh-4rem),50rem)] sm:flex-none sm:px-6",
					step.id === "tutor" ? "max-w-3xl" : "max-w-xl",
				)}
			>
				<div className="flex-1 pt-4 short:pt-3 pb-6 short:pb-2 sm:pt-10">
					<AnimatePresence mode="wait" initial={false}>
						<motion.div key={step.id} {...transition}>
							{renderStep()}
						</motion.div>
					</AnimatePresence>
				</div>
				{showContinue ? (
					<footer className="sticky bottom-0 z-10 bg-linear-to-t from-75% from-white to-transparent pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] short:pb-4 sm:pb-8">
						{error}
						<Button
							ref={continueRef}
							size="xl"
							variant="brand"
							className="mx-auto flex w-full max-w-md"
							disabled={!isAnswered(step.id, data)}
							loading={submittingPlan !== null}
							onClick={() =>
								isLastStep ? void completeOnboarding("free") : move(1)
							}
						>
							{returnToPlan
								? t("header.backToPlan")
								: isLastStep
									? t("plan.start")
									: tCommon("actions.continue")}
						</Button>
					</footer>
				) : null}
			</main>
		</div>
	);
}
