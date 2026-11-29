import { TabScreen } from "@/components/tab-screen";
import { ScreenTitle } from "@/components/ui/section-header";
import { useDashboardData } from "@/hooks/use-dashboard-data";

export default function ProgressScreen() {
	const dashboard = useDashboardData();
	return (
		<TabScreen
			refreshing={dashboard.isRefreshing}
			onRefresh={dashboard.refresh}
		>
			<ScreenTitle
				title="Your Progress"
				subtitle="Track your streak, practice time, and course progress."
			/>
		</TabScreen>
	);
}
