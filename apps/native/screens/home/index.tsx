import { View } from "react-native";
import { TabScreen } from "@/components/tab-screen";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { ContinueLearningCard } from "@/screens/home/components/continue-learning-card";
import { ReviewCard } from "@/screens/home/components/review-card";
import { TodayCard } from "@/screens/home/components/today-card";
import { TodaysPractice } from "@/screens/home/components/todays-practice";

export function Home() {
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
