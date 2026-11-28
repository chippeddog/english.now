import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { GlassView } from "expo-glass-effect";
import { useRouter } from "expo-router";
import type React from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { cardShadow } from "@/components/onboarding/card-shadow";
import { getDeviceTimezone, getTodayIndex, getWeekDates } from "@/lib/date";
import { canUseLiquidGlass } from "@/lib/glass";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS, useThemeColors } from "@/lib/theme";
import { trpc } from "@/utils/trpc";

function HeaderCapsule({
	children,
	onPress,
	accessibilityLabel,
	tintColor,
	fallbackClassName = "bg-surface",
	compact = false,
}: {
	children: React.ReactNode;
	onPress: () => void;
	accessibilityLabel: string;
	tintColor?: string;
	fallbackClassName?: string;
	compact?: boolean;
}) {
	const content = (
		<View
			className={`h-11 flex-row items-center gap-1 ${compact ? "pr-3.5 pl-1.5" : "px-3.5"}`}
		>
			{children}
		</View>
	);

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			className="active:opacity-80"
		>
			{canUseLiquidGlass ? (
				<GlassView
					isInteractive
					tintColor={tintColor}
					style={{ borderRadius: 20, overflow: "hidden" }}
				>
					{content}
				</GlassView>
			) : (
				<View
					className={`overflow-hidden rounded-full ${fallbackClassName}`}
					style={cardShadow}
				>
					{content}
				</View>
			)}
		</Pressable>
	);
}

const RING_SIZE = 30;
const RING_STROKE = 3;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function GoalRing({ progress, done }: { progress: number; done: boolean }) {
	const colors = useThemeColors();
	const color = done ? colors.success : COLORS.blueBright;
	return (
		<View
			style={{ width: RING_SIZE, height: RING_SIZE }}
			className="items-center justify-center"
		>
			<Svg
				width={RING_SIZE}
				height={RING_SIZE}
				style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
			>
				<Circle
					cx={RING_SIZE / 2}
					cy={RING_SIZE / 2}
					r={RING_RADIUS}
					stroke={colors.line}
					strokeWidth={RING_STROKE}
					fill="none"
				/>
				<Circle
					cx={RING_SIZE / 2}
					cy={RING_SIZE / 2}
					r={RING_RADIUS}
					stroke={color}
					strokeWidth={RING_STROKE}
					strokeLinecap="round"
					strokeDasharray={RING_CIRCUMFERENCE}
					strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
					fill="none"
				/>
			</Svg>
		</View>
	);
}

function DailyGoalTimer({
	dailyGoal,
	timezone,
}: {
	dailyGoal: number;
	timezone: string;
}) {
	const router = useRouter();
	const { data: practiceTime } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);
	const today = getWeekDates(timezone)[getTodayIndex(timezone)];
	const todayMinutes = Math.floor(
		(practiceTime?.find((day) => day.date === today)?.seconds ?? 0) / 60,
	);
	const progress = Math.min(1, todayMinutes / dailyGoal);
	const done = todayMinutes >= dailyGoal;

	return (
		<HeaderCapsule
			onPress={() => router.push("/daily-goal")}
			accessibilityLabel={`Daily goal: ${todayMinutes} of ${dailyGoal} minutes practiced today. Tap to change`}
			compact
		>
			<GoalRing progress={progress} done={done} />
			<Text className="font-semibold text-ink">
				{todayMinutes}
				<Text className="font-medium text-ink-muted text-xs">
					/{dailyGoal} min
				</Text>
			</Text>
		</HeaderCapsule>
	);
}

export function AppHeader() {
	const { data: profile, isPending } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	const streak = profile?.currentStreak ?? 0;
	const isPro = profile?.subscription.isPro ?? false;
	const dailyGoal = profile?.dailyGoal || 5;
	const timezone = profile?.timezone || getDeviceTimezone();
	const router = useRouter();
	const colors = useThemeColors();

	return (
		<View className="flex-row items-center justify-between px-4 pt-2 pb-3">
			{isPending ? (
				<View />
			) : (
				<DailyGoalTimer dailyGoal={dailyGoal} timezone={timezone} />
			)}
			<View className="flex-row items-center gap-2">
				{isPending ? null : isPro ? (
					<View className="h-10 flex-row items-center gap-1 rounded-full bg-[#172033] px-3.5 dark:border dark:border-white/10">
						<Ionicons name="flash" size={14} color="#8CC2FF" />
						<Text className="font-bold text-sm text-white">PRO</Text>
					</View>
				) : (
					<HeaderCapsule
						onPress={() => openOnWeb("/pricing")}
						accessibilityLabel="Upgrade to Pro"
						tintColor="#007AFF"
						fallbackClassName="bg-[#007AFF]"
					>
						<Ionicons name="flash" size={14} color="#fff" />
						<Text className="font-semibold text-white">Pro</Text>
					</HeaderCapsule>
				)}
				<HeaderCapsule
					onPress={() => router.navigate("/progress")}
					accessibilityLabel={`${streak} day streak`}
				>
					<Ionicons
						name={streak > 0 ? "flame" : "flame-outline"}
						size={18}
						color={streak > 0 ? COLORS.flame : colors.inkFaint}
					/>
					<Text className="font-semibold text-ink">{streak}</Text>
				</HeaderCapsule>
			</View>
		</View>
	);
}
