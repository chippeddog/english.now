import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { buildWeekData, computeTrend, formatMinutes } from "@/lib/date";
import { useThemeColors } from "@/lib/theme";

const CHART_HEIGHT = 120;

const TREND = {
	up: { label: "Trending up", icon: "trending-up" as const },
	down: { label: "Trending down", icon: "trending-down" as const },
	flat: { label: "Steady", icon: "remove" as const },
};

export function PracticeTimeCard({
	practiceData,
	dailyGoal,
	timezone,
	isLoading,
}: {
	practiceData: { date: string; seconds: number }[];
	dailyGoal: number;
	timezone: string;
	isLoading: boolean;
}) {
	const colors = useThemeColors();
	const goalMinutes = dailyGoal || 5;
	const week = useMemo(
		() => buildWeekData(practiceData, timezone),
		[practiceData, timezone],
	);
	const totalMinutes = week.reduce((sum, day) => sum + day.minutes, 0);
	const todayMinutes = week.find((day) => day.isToday)?.minutes ?? 0;
	const chartMax = Math.max(
		goalMinutes * 1.4,
		Math.ceil(Math.max(...week.map((d) => d.minutes)) * 1.2),
	);
	const trendKey = computeTrend(week);
	const trend = TREND[trendKey];
	const trendColor =
		trendKey === "up"
			? colors.accent
			: trendKey === "down"
				? "#EA580C"
				: colors.inkMuted;
	const goalOffset = (goalMinutes / chartMax) * CHART_HEIGHT;

	return (
		<Panel>
			<PanelHeader title="Daily speaking time" />
			<View className="px-4 pb-4">
				{isLoading ? (
					<View
						className="items-center justify-center rounded-xl bg-subtle"
						style={{ height: CHART_HEIGHT + 60 }}
					>
						<ActivityIndicator color={colors.inkMuted} />
					</View>
				) : (
					<>
						<View className="mb-4 flex-row items-end justify-between px-1">
							<View>
								<Text className="font-semibold text-ink text-xl">
									{formatMinutes(totalMinutes)}
								</Text>
								<Text className="text-[11px] text-ink-muted">this week</Text>
							</View>
							<View className="items-end gap-1">
								<View className="flex-row items-center gap-1">
									<Ionicons name={trend.icon} size={12} color={trendColor} />
									<Text
										className="font-medium text-[11px]"
										style={{ color: trendColor }}
									>
										{trend.label}
									</Text>
								</View>
								<Text className="text-[11px] text-ink-muted">
									Today {formatMinutes(todayMinutes)} / {goalMinutes} min goal
								</Text>
							</View>
						</View>

						<View style={{ height: CHART_HEIGHT }} className="relative">
							<View
								className="absolute right-0 left-0 border-[#B4BCCB] border-t border-dashed dark:border-[#4A5368]"
								style={{ bottom: goalOffset }}
							/>
							<View className="h-full flex-row items-end justify-between px-1">
								{week.map((day) => {
									const height =
										day.minutes > 0
											? Math.max(4, (day.minutes / chartMax) * CHART_HEIGHT)
											: 4;
									return (
										<View key={day.label} className="flex-1 items-center">
											<View
												className={`w-6 rounded-md ${
													day.minutes >= goalMinutes
														? "bg-[#3479D7]"
														: day.minutes > 0
															? "bg-[#9CC3FF] dark:bg-[#3A5A8C]"
															: "bg-track"
												} ${day.isToday ? "border-2 border-accent" : ""}`}
												style={{ height }}
											/>
										</View>
									);
								})}
							</View>
						</View>
						<View className="mt-2 flex-row justify-between px-1">
							{week.map((day) => (
								<Text
									key={day.label}
									className={`flex-1 text-center text-[11px] ${day.isToday ? "font-semibold text-ink" : "text-ink-muted"}`}
								>
									{day.label.charAt(0)}
								</Text>
							))}
						</View>
					</>
				)}
			</View>
		</Panel>
	);
}
