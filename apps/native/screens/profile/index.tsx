import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { PracticeTimeCard } from "@/components/home/practice-time-card";
import { RecentSessionsCard } from "@/components/home/recent-sessions-card";
import { StreakCard } from "@/components/home/streak-card";
import { UserAvatar } from "@/components/profile/user-avatar";
import { TabScreen } from "@/components/tab-screen";
import { Card } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { GOALS, type IconName, LEVELS } from "@/lib/onboarding-options";
import { openOnWeb } from "@/lib/open-on-web";
import { liftedShadow, useThemeColors } from "@/lib/theme";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function ProfileScreen() {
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

function UpgradeBanner() {
	return (
		<Pressable
			onPress={() => openOnWeb("/pricing")}
			accessibilityRole="button"
			accessibilityLabel="Upgrade to Pro"
			className="overflow-hidden rounded-3xl bg-[#007AFF] px-5 py-4 active:opacity-90"
			style={liftedShadow}
		>
			<View className="-top-10 -right-6 absolute size-32 rounded-full bg-white/10" />
			<View className="-bottom-12 absolute right-20 size-24 rounded-full bg-white/10" />
			<View className="flex-row items-center gap-3">
				<View className="flex-1">
					<View className="flex-row items-center gap-1.5">
						<Ionicons name="flash" size={16} color="#FFFFFF" />
						<Text className="font-bold text-lg text-white">Get Pro</Text>
					</View>
					<Text className="mt-0.5 text-sm text-white/80">
						Unlimited lessons, practice and reviews
					</Text>
				</View>
				<View className="rounded-full border border-white/40 bg-white/20 px-4 py-2">
					<Text className="font-semibold text-white">Upgrade</Text>
				</View>
			</View>
		</Pressable>
	);
}

function StudyPlanCard({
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
