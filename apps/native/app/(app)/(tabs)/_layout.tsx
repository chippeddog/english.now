import { Tabs } from "expo-router";
import { GlassTabBar } from "@/components/glass-tab-bar";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
	const colors = useThemeColors();

	return (
		<Tabs
			tabBar={(props) => <GlassTabBar {...props} />}
			screenOptions={{
				headerShown: false,
				sceneStyle: { backgroundColor: colors.canvas },
			}}
		>
			<Tabs.Screen name="index" options={{ title: "Practice" }} />
			<Tabs.Screen name="progress" options={{ title: "Progress" }} />
			<Tabs.Screen name="vocabulary" options={{ title: "Vocabulary" }} />
			<Tabs.Screen name="profile" options={{ title: "Profile" }} />
		</Tabs>
	);
}
