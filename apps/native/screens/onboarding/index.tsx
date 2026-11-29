import { useCallback, useEffect, useRef, useState } from "react";
import {
	BackHandler,
	Keyboard,
	KeyboardAvoidingView,
	Platform,
	View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import {
	defaultOnboardingData,
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LEVELS,
	type OnboardingData,
	type StepId,
	TIME_OPTIONS,
} from "@/lib/onboarding-options";
import {
	type OnboardingProgress,
	saveOnboardingProgress,
} from "@/lib/onboarding-storage";
import { ContinueButton } from "@/screens/onboarding/components/continue-button";
import { NativeLanguageStep } from "@/screens/onboarding/components/native-language-step";
import {
	OnboardingHeader,
	type OnboardingHeaderAction,
} from "@/screens/onboarding/components/onboarding-header";
import { OptionRow } from "@/screens/onboarding/components/option-row";
import {
	OptionGrid,
	OptionTile,
} from "@/screens/onboarding/components/option-tile";
import { PlanSummaryStep } from "@/screens/onboarding/components/plan-summary-step";
import { StepLayout } from "@/screens/onboarding/components/step-layout";
import { WelcomeStep } from "@/screens/onboarding/components/welcome-step";

type OnboardingFlowProps = {
	steps: readonly StepId[];
	initialProgress: OnboardingProgress | null;
	submitLabel: string;
	planSubtitle?: string;
	onSubmit: (data: OnboardingData) => void;
	isSubmitting?: boolean;
	error?: string | null;
	onExit?: () => void;
	headerAction?: OnboardingHeaderAction;
};

export function OnboardingFlow({
	steps,
	initialProgress,
	submitLabel,
	planSubtitle,
	onSubmit,
	isSubmitting = false,
	error = null,
	onExit,
	headerAction,
}: OnboardingFlowProps) {
	const [data, setData] = useState<OnboardingData>(
		initialProgress?.data ?? defaultOnboardingData,
	);
	const [currentStep, setCurrentStep] = useState(() =>
		Math.max(steps.indexOf(initialProgress?.step ?? steps[0]), 0),
	);
	const stepId = steps[currentStep];

	useEffect(() => {
		saveOnboardingProgress({ data, step: stepId });
	}, [data, stepId]);

	const nextStep = useCallback(() => {
		setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
	}, [steps.length]);

	const prevStep = useCallback(() => {
		setCurrentStep((prev) => Math.max(prev - 1, 0));
	}, []);

	useEffect(() => {
		const subscription = BackHandler.addEventListener(
			"hardwareBackPress",
			() => {
				if (currentStep > 0) {
					prevStep();
					return true;
				}
				return false;
			},
		);
		return () => subscription.remove();
	}, [currentStep, prevStep]);

	const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(
		() => () => {
			if (advanceTimer.current) {
				clearTimeout(advanceTimer.current);
			}
		},
		[],
	);

	const selectAndAdvance = (
		key: "nativeLanguage" | "level" | "goal" | "time",
		id: string,
	) => {
		if (advanceTimer.current) {
			return;
		}
		Keyboard.dismiss();
		setData((prev) => ({ ...prev, [key]: id }));
		advanceTimer.current = setTimeout(() => {
			advanceTimer.current = null;
			nextStep();
		}, 250);
	};

	const toggleIn = (key: "focus" | "interests", id: string) => {
		setData((prev) => ({
			...prev,
			[key]: prev[key].includes(id)
				? prev[key].filter((value) => value !== id)
				: [...prev[key], id],
		}));
	};

	const canProceed = (() => {
		switch (stepId) {
			case "focus":
				return data.focus.length > 0;
			case "interests":
				return data.interests.length > 0;
			default:
				return true;
		}
	})();

	const continueButton = (
		<ContinueButton onPress={nextStep} disabled={!canProceed} />
	);

	const renderStep = () => {
		switch (stepId) {
			case "welcome":
				return <WelcomeStep onNext={nextStep} />;
			case "native-language":
				return (
					<NativeLanguageStep
						selected={data.nativeLanguage}
						onSelect={(id) => selectAndAdvance("nativeLanguage", id)}
					/>
				);
			case "level":
				return (
					<StepLayout
						title="What's your English level?"
						subtitle="This helps us personalize your learning experience"
					>
						<View className="gap-3">
							{LEVELS.map((level) => (
								<OptionRow
									key={level.id}
									name={level.name}
									description={level.description}
									emoji={level.emoji}
									isSelected={data.level === level.id}
									onPress={() => selectAndAdvance("level", level.id)}
								/>
							))}
						</View>
					</StepLayout>
				);
			case "goal":
				return (
					<StepLayout
						title="What's your main goal?"
						subtitle="We'll create a learning path tailored to your needs"
					>
						<View className="gap-3">
							{GOALS.map((goal) => (
								<OptionRow
									key={goal.id}
									name={goal.name}
									description={goal.description}
									icon={goal.icon}
									isSelected={data.goal === goal.id}
									onPress={() => selectAndAdvance("goal", goal.id)}
								/>
							))}
						</View>
					</StepLayout>
				);
			case "time":
				return (
					<StepLayout
						title="How much time can you practice daily?"
						subtitle="Consistency is key to language learning"
					>
						<View className="gap-3">
							{TIME_OPTIONS.map((option) => (
								<OptionRow
									key={option.id}
									name={option.name}
									description={option.description}
									emoji={option.emoji}
									isSelected={data.time === option.id}
									onPress={() => selectAndAdvance("time", option.id)}
								/>
							))}
						</View>
					</StepLayout>
				);
			case "focus":
				return (
					<StepLayout
						title="What do you want to focus on?"
						subtitle="Select all that apply — you can change this later"
						footer={continueButton}
					>
						<OptionGrid>
							{FOCUS_AREAS.map((area) => (
								<OptionTile
									key={area.id}
									name={area.name}
									icon={area.icon}
									isSelected={data.focus.includes(area.id)}
									onPress={() => toggleIn("focus", area.id)}
								/>
							))}
						</OptionGrid>
					</StepLayout>
				);
			case "interests":
				return (
					<StepLayout
						title="What are you interested in?"
						subtitle="Pick topics you enjoy — we'll tailor conversations to your interests"
						footer={continueButton}
					>
						<OptionGrid>
							{INTERESTS.map((interest) => (
								<OptionTile
									key={interest.id}
									name={interest.name}
									icon={interest.icon}
									isSelected={data.interests.includes(interest.id)}
									onPress={() => toggleIn("interests", interest.id)}
								/>
							))}
						</OptionGrid>
					</StepLayout>
				);
			case "plan":
				return (
					<PlanSummaryStep
						data={data}
						onSubmit={() => onSubmit(data)}
						submitLabel={submitLabel}
						subtitle={planSubtitle}
						isSubmitting={isSubmitting}
						error={error}
					/>
				);
			default:
				return null;
		}
	};

	return (
		<SafeAreaView className="flex-1 bg-canvas">
			{stepId !== "welcome" ? (
				<OnboardingHeader
					progress={(currentStep + 1) / steps.length}
					onBack={currentStep > 0 ? prevStep : onExit}
					action={headerAction}
				/>
			) : null}
			<KeyboardAvoidingView
				className="flex-1"
				behavior={Platform.OS === "ios" ? "padding" : undefined}
			>
				<Animated.View
					key={stepId}
					entering={FadeIn.duration(200)}
					className="flex-1"
				>
					{renderStep()}
				</Animated.View>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}
