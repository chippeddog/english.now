import { Text, View } from "react-native";
import { elevatedCardShadow } from "@/lib/card-shadow";
import {
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LEVELS,
	type OnboardingData,
} from "@/lib/onboarding-options";
import { ContinueButton } from "@/screens/onboarding/components/continue-button";
import { StepLayout } from "@/screens/onboarding/components/step-layout";

type PlanSummaryStepProps = {
	data: OnboardingData;
	onSubmit: () => void;
	submitLabel: string;
	subtitle?: string;
	isSubmitting: boolean;
	error: string | null;
};

export function PlanSummaryStep({
	data,
	onSubmit,
	submitLabel,
	subtitle = "Based on your preferences, we've created a custom learning path",
	isSubmitting,
	error,
}: PlanSummaryStepProps) {
	const levelName = LEVELS.find((l) => l.id === data.level)?.name || "Beginner";
	const goalName = GOALS.find((g) => g.id === data.goal)?.name || "Learning";
	const timeMinutes = data.time || "15";
	const focusNames = data.focus
		.map((f) => FOCUS_AREAS.find((a) => a.id === f)?.name)
		.filter(Boolean);
	const interestNames = data.interests
		.map((i) => INTERESTS.find((a) => a.id === i)?.name)
		.filter(Boolean);

	const rows = [
		{ label: "Current Level", value: levelName },
		{ label: "Main Goal", value: goalName },
		{ label: "Daily Practice", value: `${timeMinutes} minutes` },
		{ label: "Focus Areas", value: focusNames.join(", ") || "All" },
		{ label: "Interests", value: interestNames.join(", ") || "—" },
	];

	return (
		<StepLayout
			centered
			title="Your Personal Plan is Ready!"
			subtitle={subtitle}
			footer={
				<View className="gap-3">
					{error ? (
						<Text className="text-center text-red-600 text-sm dark:text-red-400">
							{error}
						</Text>
					) : null}
					<ContinueButton
						label={submitLabel}
						onPress={onSubmit}
						isLoading={isSubmitting}
					/>
				</View>
			}
		>
			<View className="rounded-3xl bg-surface p-6" style={elevatedCardShadow}>
				<Text className="mb-4 font-bold text-2xl text-ink tracking-tight">
					Your Learning Profile
				</Text>
				{rows.map((row, index) => (
					<View
						key={row.label}
						className={`flex-row items-start justify-between gap-4 py-3 ${index < rows.length - 1 ? "border-line border-b border-dashed" : ""}`}
					>
						<Text className="text-base text-ink-muted">{row.label}</Text>
						<Text className="max-w-[60%] text-right font-medium text-base text-ink">
							{row.value}
						</Text>
					</View>
				))}
			</View>
		</StepLayout>
	);
}
