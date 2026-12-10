import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import {
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "@/components/ui/icon-button";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { dailyReminderOptions, formatReminderTime } from "@/lib/daily-reminder";
import {
	getDateKey,
	getDeviceTimezone,
	getWeekDates,
	WEEKDAY_SHORT,
} from "@/lib/date";
import { COLORS, useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";
import { SettingsRow } from "@/screens/settings/components/settings-list";
import { ActivityStatus, streakMessage } from "@/screens/streak/streak-display";

export default function StreakSheet() {
	const colors = useThemeColors();
	const { isDarkColorScheme } = useColorScheme();
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const timezone = profile?.timezone || getDeviceTimezone();
	const {
		data: days,
		isError,
		refetch,
	} = useQuery(trpc.profile.getDailyPracticeTime.queryOptions({ timezone }));
	const reminder = useQuery(dailyReminderOptions);
	const today = getDateKey(timezone);
	const week = getWeekDates(timezone);
	const active = new Set(days?.map((day) => day.date));
	const minutes = Math.floor(
		(days?.find((day) => day.date === today)?.seconds ?? 0) / 60,
	);
	const goal = profile?.dailyGoal || 5;
	const streak = profile?.currentStreak ?? 0;
	const openCalendar = () => router.push("/streak-calendar");
	const rowSurface = "overflow-hidden rounded-[20px] bg-subtle dark:bg-white/5";

	return (
		<ScrollView
			style={{ flexGrow: 0, maxHeight: height * 0.87 }}
			contentInsetAdjustmentBehavior="never"
			contentContainerStyle={{
				minHeight: Math.min(height * 0.53, 480),
				paddingBottom: Math.max(insets.bottom, 14) + 8,
			}}
			contentContainerClassName="w-full max-w-xl self-center justify-between gap-5 px-5 pt-5"
		>
			{Platform.OS === "ios" ? (
				<BlurView
					intensity={75}
					tint={
						isDarkColorScheme ? "systemMaterialDark" : "systemMaterialLight"
					}
					style={StyleSheet.absoluteFill}
				/>
			) : null}
			<View className="flex-row items-center justify-between">
				<Text
					accessibilityRole="header"
					className="font-semibold text-[21px] text-ink"
				>
					Today
				</Text>
				<IconButton
					icon="close"
					label="Close streak details"
					onPress={() => router.back()}
					size={36}
				/>
			</View>
			<View className="flex-row items-center justify-between gap-3 py-2">
				<View className="flex-1 items-center gap-1">
					<Text className="font-bold text-[32px] text-ink tabular-nums">
						{days ? minutes : "—"}
					</Text>
					<Text className="text-center text-ink-muted text-sm">
						of {goal} min
					</Text>
				</View>
				<Pressable
					onPress={openCalendar}
					accessibilityRole="button"
					accessibilityLabel={`${streak} day streak. View monthly calendar`}
					style={{ flex: 2 }}
					className="items-start gap-1 active:opacity-70"
				>
					<View className="flex-row items-center gap-1">
						<Ionicons
							name="flame"
							size={24}
							color={streak > 0 ? COLORS.flame : colors.inkFaint}
						/>
						<Text className="font-bold text-[32px] text-ink tabular-nums">
							{streak}
							<Text className="font-semibold text-[17px]"> day streak</Text>
						</Text>
						<Ionicons
							name="chevron-forward"
							size={16}
							color={colors.inkFaint}
						/>
					</View>
					{days ? (
						<Text className="text-ink-muted text-sm">
							{streakMessage(streak, active.has(today))}
						</Text>
					) : null}
				</Pressable>
			</View>
			{days ? (
				<Pressable
					onPress={openCalendar}
					accessibilityRole="button"
					accessibilityLabel={`View streak calendar. Practiced ${week.filter((date) => active.has(date)).length} days this week.`}
					className="flex-row rounded-[20px] bg-subtle px-2 py-4 active:opacity-70 dark:bg-white/5"
				>
					{week.map((date, index) => {
						const practiced = active.has(date);
						return (
							<View key={date} className="flex-1 items-center gap-2">
								<View
									className="size-8 items-center justify-center rounded-full border-2"
									style={{
										borderColor: date === today ? COLORS.flame : "transparent",
										backgroundColor: practiced ? COLORS.flame : colors.line,
									}}
								>
									{practiced ? (
										<Ionicons name="checkmark" size={18} color="white" />
									) : date < today ? (
										<Ionicons name="close" size={16} color={colors.inkMuted} />
									) : null}
								</View>
								<Text
									className={
										date === today
											? "font-semibold text-ink text-xs"
											: "text-ink-muted text-xs"
									}
								>
									{WEEKDAY_SHORT[index]}
								</Text>
							</View>
						);
					})}
				</Pressable>
			) : (
				<ActivityStatus failed={isError} retry={refetch} />
			)}
			<View className="gap-2">
				<View className={rowSurface}>
					<SettingsRow
						icon="speedometer-outline"
						label="Change daily goal"
						value={`${goal} min`}
						onPress={() => router.push("/daily-goal")}
					/>
				</View>
				<View className={rowSurface}>
					<SettingsRow
						icon="notifications-outline"
						label="Daily reminder"
						value={
							reminder.data
								? formatReminderTime(reminder.data.hour, reminder.data.minute)
								: reminder.isSuccess
									? "Off"
									: "—"
						}
						onPress={() => router.push("/daily-reminder")}
					/>
				</View>
			</View>
		</ScrollView>
	);
}
