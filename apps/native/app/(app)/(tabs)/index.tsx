import { View } from "react-native";
import { ContinueLearningCard } from "@/components/home/continue-learning-card";
import { ReviewCard } from "@/components/home/review-card";
import { TodayCard } from "@/components/home/today-card";
import { TodaysPractice } from "@/components/home/todays-practice";
import { TabScreen } from "@/components/tab-screen";
import { useDashboardData } from "@/lib/use-dashboard-data";

export default function HomeScreen() {
	const dashboard = useDashboardData();
	const dailyGoal = dashboard.profile?.dailyGoal ?? 5;

	return (
		<TabScreen
			refreshing={dashboard.isRefreshing}
			onRefresh={dashboard.refresh}
		>
			<View className="gap-4">
				<ContinueLearningCard
					course={dashboard.course}
					isLoading={dashboard.isCourseLoading}
				/>
				<TodayCard
					practiceData={dashboard.practiceTime}
					dailyGoal={dailyGoal}
					timezone={dashboard.timezone}
					currentStreak={dashboard.profile?.currentStreak ?? 0}
					longestStreak={dashboard.profile?.longestStreak ?? 0}
					activityDates={dashboard.activityDates}
					isLoading={dashboard.isPracticeTimeLoading}
				/>
				<TodaysPractice />
				<ReviewCard />
			</View>
		</TabScreen>
	);
}
