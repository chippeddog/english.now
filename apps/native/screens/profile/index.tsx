import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { PracticeTimeCard } from "@/components/stats/practice-time-card";
import { RecentSessionsCard } from "@/components/stats/recent-sessions-card";
import { StreakCard } from "@/components/stats/streak-card";
import { TabScreen } from "@/components/tab-screen";
import { UserAvatar } from "@/components/user-avatar";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { authClient } from "@/lib/auth-client";
import { liftedShadow, useThemeColors } from "@/lib/theme";
import { StudyPlanCard } from "@/screens/profile/components/study-plan-card";
import { UpgradeBanner } from "@/screens/profile/components/upgrade-banner";

export function Profile() {
	const router = useRouter();
	const colors = useThemeColors();
	const { data: session } = authClient.useSession();
	const dashboard = useDashboardData();
	const user = session?.user;
	const profile = dashboard.profile;
	const isPro = profile?.subscription.isPro ?? false;

	return (
		<TabScreen
			showHeader={false}
			refreshing={dashboard.isRefreshing}
			onRefresh={dashboard.refresh}
		>
			<View className="mb-5 flex-row items-center gap-4 pt-2">
				<UserAvatar name={user?.name} image={user?.image} size={40} />
				<View className="flex-1">
					<Text
						className="font-bold text-[22px] text-ink tracking-tight"
						numberOfLines={1}
					>
						{user?.name || "Learner"}
					</Text>
					<Text className="text-ink-muted text-sm" numberOfLines={1}>
						{user?.email}
					</Text>
				</View>
				<Pressable
					onPress={() => router.push("/settings")}
					accessibilityRole="button"
					accessibilityLabel="Settings"
					hitSlop={8}
					className="size-11 items-center justify-center rounded-full bg-surface active:opacity-70"
					style={liftedShadow}
				>
					<Ionicons name="settings-outline" size={22} color={colors.ink} />
				</Pressable>
			</View>

			<View className="gap-4">
				{profile && !isPro ? <UpgradeBanner /> : null}

				<StudyPlanCard
					level={profile?.level}
					goal={profile?.goal}
					dailyGoal={profile?.dailyGoal || 5}
					onPress={() => router.push("/settings")}
				/>

				<Pressable
					onPress={() => router.navigate("/progress")}
					accessibilityRole="button"
					accessibilityLabel="Open progress"
					className="active:opacity-90"
				>
					<StreakCard
						currentStreak={profile?.currentStreak ?? 0}
						longestStreak={profile?.longestStreak ?? 0}
						timezone={dashboard.timezone}
						activityDates={dashboard.activityDates}
						isLoading={dashboard.isActivityLoading}
						showLongest
					/>
				</Pressable>
				<PracticeTimeCard
					practiceData={dashboard.practiceTime}
					dailyGoal={dashboard.profile?.dailyGoal ?? 5}
					timezone={dashboard.timezone}
					isLoading={dashboard.isPracticeTimeLoading}
				/>
				<RecentSessionsCard />
			</View>
		</TabScreen>
	);
}
