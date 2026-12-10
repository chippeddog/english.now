import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
	Pressable,
	ScrollView,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "@/components/ui/icon-button";
import { getDateKey, getDeviceTimezone, WEEKDAY_SHORT } from "@/lib/date";
import { COLORS, useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";
import {
	ActivityStatus,
	StreakFlame,
	streakMessage,
} from "@/screens/streak/streak-display";

export default function StreakCalendar() {
	const colors = useThemeColors();
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const timezone = profile?.timezone || getDeviceTimezone();
	const today = getDateKey(timezone);
	const [offset, setOffset] = useState(0);
	const first = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
	first.setUTCMonth(first.getUTCMonth() + offset);
	const month = first.toISOString().slice(0, 7);
	const monthLabel = first.toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
	const last = new Date(first);
	last.setUTCMonth(last.getUTCMonth() + 1, 0);
	const leading = (first.getUTCDay() + 6) % 7;
	const weeks = Math.ceil((leading + last.getUTCDate()) / 7);
	const activity = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone, month }),
	);
	const active = new Set(activity.data?.map((day) => day.date));
	const streak = profile?.currentStreak ?? 0;
	const practicedToday =
		streak > 0 &&
		!!profile?.lastActivityAt &&
		getDateKey(timezone, new Date(profile.lastActivityAt)) === today;

	return (
		<ScrollView
			style={{ flexGrow: 0, maxHeight: height }}
			contentInsetAdjustmentBehavior="never"
			contentContainerClassName="w-full max-w-xl self-center px-4 pt-5"
			contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }}
		>
			<View className="flex-row items-center justify-between">
				<View className="rounded-full bg-subtle">
					<IconButton
						icon="close"
						label="Close streak calendar"
						onPress={() => router.back()}
					/>
				</View>
				<View
					accessible
					accessibilityLabel={`Personal best: ${profile?.longestStreak ?? 0} days`}
					className="flex-row items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-2"
				>
					<Ionicons name="trophy" color={colors.accent} size={17} />
					<Text className="font-semibold text-accent text-sm">
						Best {profile?.longestStreak ?? 0}
					</Text>
				</View>
			</View>
			<View className="items-center pt-2 pb-6">
				<StreakFlame count={streak} />
				<Text
					accessibilityRole="header"
					className="mt-6 text-center font-bold text-[30px] text-ink tracking-tight"
				>
					Day streak
				</Text>
				<Text className="mt-1 text-center text-base text-ink-muted">
					{streakMessage(streak, practicedToday)}
				</Text>
			</View>
			<View className="flex-row items-center justify-between">
				<Pressable
					onPress={() => setOffset(offset - 1)}
					accessibilityRole="button"
					accessibilityLabel="Previous month"
					className="size-11 items-center justify-center rounded-full active:bg-subtle"
				>
					<Ionicons name="chevron-back" size={22} color={colors.inkMuted} />
				</Pressable>
				<Text
					accessibilityRole="header"
					accessibilityLiveRegion="polite"
					className="font-bold text-ink text-xl"
				>
					{monthLabel}
				</Text>
				<Pressable
					disabled={offset === 0}
					onPress={() => setOffset(Math.min(0, offset + 1))}
					accessibilityRole="button"
					accessibilityLabel="Next month"
					accessibilityState={{ disabled: offset === 0 }}
					className="size-11 items-center justify-center rounded-full active:bg-subtle"
				>
					<Ionicons
						name="chevron-forward"
						size={22}
						color={offset === 0 ? colors.lineStrong : colors.inkMuted}
					/>
				</Pressable>
			</View>
			<View className="mt-3 mb-2 flex-row">
				{WEEKDAY_SHORT.map((day) => (
					<Text
						key={day}
						className="flex-1 text-center font-semibold text-ink-muted text-xs"
					>
						{day}
					</Text>
				))}
			</View>
			{activity.data ? (
				Array.from({ length: weeks }, (_, week) => {
					const firstDay = week * 7 - leading + 1;
					return (
						<View key={firstDay} className="flex-row py-1.5">
							{WEEKDAY_SHORT.map((weekday, column) => {
								const day = firstDay + column;
								if (day < 1 || day > last.getUTCDate())
									return <View key={weekday} className="flex-1" />;
								const date = `${month}-${String(day).padStart(2, "0")}`;
								const practiced = active.has(date);
								const isToday = date === today;
								return (
									<View
										key={weekday}
										className="flex-1 items-center"
										accessible
										accessibilityLabel={`${monthLabel.split(" ")[0]} ${day}${isToday ? ", today" : ""}${practiced ? ", practiced" : date < today ? ", no practice" : ""}`}
									>
										<View
											className="size-[38px] items-center justify-center rounded-full border-2"
											style={{
												borderColor: isToday ? COLORS.flame : "transparent",
												backgroundColor: practiced ? "#FFD59D" : colors.subtle,
											}}
										>
											<Text
												className="font-semibold text-base tabular-nums"
												style={{
													color: practiced
														? "#401E0A"
														: isToday
															? colors.ink
															: colors.inkMuted,
												}}
											>
												{day}
											</Text>
										</View>
									</View>
								);
							})}
						</View>
					);
				})
			) : (
				<ActivityStatus failed={activity.isError} retry={activity.refetch} />
			)}
		</ScrollView>
	);
}
