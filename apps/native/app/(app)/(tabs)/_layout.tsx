import { NativeTabs } from "expo-router/native-tabs";
import { DynamicColorIOS, Platform } from "react-native";
import { PALETTE, useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
	const colors = useThemeColors();
	const tint =
		Platform.OS === "ios"
			? DynamicColorIOS({
					light: PALETTE.light.accent,
					dark: PALETTE.dark.accent,
				})
			: colors.accent;

	return (
		<NativeTabs
			tintColor={tint}
			backgroundColor={colors.surface}
			labelVisibilityMode="labeled"
		>
			<NativeTabs.Trigger name="index">
				<NativeTabs.Trigger.Label>Practice</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: "mic", selected: "mic.fill" }}
					md="mic"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="progress">
				<NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: "chart.bar", selected: "chart.bar.fill" }}
					md="bar_chart"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="vocabulary">
				<NativeTabs.Trigger.Label>Vocabulary</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: "book", selected: "book.fill" }}
					md="menu_book"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="profile">
				<NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: "person", selected: "person.fill" }}
					md="person"
				/>
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
