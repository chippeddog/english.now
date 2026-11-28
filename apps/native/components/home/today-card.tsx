import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, View } from "react-native";
import { Bar, Panel, PanelRule } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { getTodayIndex, getWeekDates, WEEKDAY_SHORT } from "@/lib/date";
import { COLORS, useThemeColors } from "@/lib/theme";

export function TodayCard({
	practiceData,
	dailyGoal,
	timezone,
	currentStreak,
	longestStreak,
	activityDates,
	isLoading,
}: {
	practiceData: { date: string; seconds: number }[];
	dailyGoal: number;
	timezone: string;
	currentStreak: number;
	longestStreak: number;
	activityDates: string[];
	isLoading: boolean;
}) {
	const colors = useThemeColors();
	const weekDates = useMemo(() => getWeekDates(timezone), [timezone]);
	const todayIndex = getTodayIndex(timezone);
	const todayMinutes = Math.floor(
		(practiceData.find((day) => day.date === weekDates[todayIndex])?.seconds ??
			0) / 60,
	);
	const goal = dailyGoal || 5;
	const minutesLeft = Math.max(0, goal - todayMinutes);
	const activeDays = useMemo(() => new Set(activityDates), [activityDates]);

	return (
		<Panel>
			<View className="p-4">
				<Text
					className="font-semibold text-[15px] text-ink"
					accessibilityRole="header"
				>
					Today
				</Text>
				{isLoading ? (
					<View className="mt-3 gap-2">
						<Skeleton className="h-8 w-24" />
						<Skeleton className="h-1.5 w-full" />
					</View>
				) : (
					<>
						<View className="mt-2 flex-row items-baseline gap-1.5">
							<Text className="font-semibold text-[32px] text-ink tabular-nums">
								{todayMinutes}
							</Text>
							<Text className="text-ink-muted text-sm">of {goal} min</Text>
						</View>
						<Bar value={(todayMinutes / goal) * 100} className="mt-2" />
						<Text className="mt-2 text-[13px] text-ink-muted">
							{minutesLeft === 0
								? "Daily goal reached. Nice work."
								: `${minutesLeft} ${minutesLeft === 1 ? "minute" : "minutes"} to reach your goal. Lessons, conversations, and reviews all count.`}
						</Text>
					</>
				)}
			</View>

			<PanelRule />

			<View className="p-4">
				<View className="flex-row items-center justify-between">
					<View className="flex-row items-center gap-1.5">
						<Ionicons
							name={currentStreak > 0 ? "flame" : "flame-outline"}
							size={16}
							color={currentStreak > 0 ? COLORS.flame : colors.inkFaint}
						/>
						<Text className="font-medium text-[15px] text-ink">
							{currentStreak > 0
								? `${currentStreak}-day streak`
								: "Practice today to start a streak"}
						</Text>
					</View>
					{longestStreak > 0 ? (
						<Text className="text-ink-muted text-xs">
							Best: {longestStreak} {longestStreak === 1 ? "day" : "days"}
						</Text>
					) : null}
				</View>
				<View className="mt-3 flex-row justify-between">
					{WEEKDAY_SHORT.map((day, index) => {
						const isActive = activeDays.has(weekDates[index] ?? "");
						const isToday = index === todayIndex;
						return (
							<View
								key={day}
								className="items-center gap-1.5"
								accessibilityLabel={`${day}${isActive ? ", practiced" : ""}`}
							>
								<Text
									className={`text-[11px] ${isToday ? "font-semibold text-ink" : "text-ink-muted"}`}
								>
									{day.charAt(0)}
								</Text>
								<View
									className={`size-8 items-center justify-center rounded-full ${
										isActive
											? "bg-orange-100 dark:bg-orange-500/20"
											: isToday
												? "border border-orange-300 border-dashed"
												: "bg-subtle"
									}`}
								>
									{isActive ? (
										<Ionicons name="flame" size={14} color={COLORS.flame} />
									) : null}
								</View>
							</View>
						);
					})}
				</View>
			</View>
		</Panel>
	);
}
