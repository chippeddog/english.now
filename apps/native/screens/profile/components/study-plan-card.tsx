import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { Card } from "@/components/ui/card";
import { GOALS, type IconName, LEVELS } from "@/lib/onboarding-options";
import { useThemeColors } from "@/lib/theme";

export function StudyPlanCard({
	level,
	goal,
	dailyGoal,
	onPress,
}: {
	level?: string | null;
	goal?: string | null;
	dailyGoal: number;
	onPress: () => void;
}) {
	const colors = useThemeColors();
	const levelInfo = LEVELS.find((item) => item.id === level);
	const goalInfo = GOALS.find((item) => item.id === goal);

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel="Edit study plan"
			className="active:opacity-90"
		>
			<Card>
				<View className="mb-3 flex-row items-center gap-1 px-1">
					<Text className="font-semibold text-ink text-lg">Study plan</Text>
					<Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
				</View>
				<View className="flex-row gap-2">
					<PlanItem
						emoji={levelInfo?.emoji ?? "🇬🇧"}
						title="English"
						subtitle={levelInfo?.name ?? "Level not set"}
					/>
					<PlanItem
						icon={goalInfo?.icon ?? "flag-outline"}
						title={goalInfo?.name ?? "No goal"}
						subtitle={`${dailyGoal} min / day`}
					/>
				</View>
			</Card>
		</Pressable>
	);
}

function PlanItem({
	emoji,
	icon,
	title,
	subtitle,
}: {
	emoji?: string;
	icon?: IconName;
	title: string;
	subtitle: string;
}) {
	const colors = useThemeColors();

	return (
		<View className="flex-1 flex-row items-center gap-3 px-1">
			<View className="size-11 items-center justify-center rounded-full bg-subtle">
				{emoji ? (
					<Text className="text-xl">{emoji}</Text>
				) : icon ? (
					<Ionicons name={icon} size={20} color={colors.accent} />
				) : null}
			</View>
			<View className="flex-1">
				<Text className="font-semibold text-base text-ink" numberOfLines={1}>
					{title}
				</Text>
				<Text className="text-ink-muted text-sm" numberOfLines={1}>
					{subtitle}
				</Text>
			</View>
		</View>
	);
}
