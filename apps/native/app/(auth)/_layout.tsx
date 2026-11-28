import { Stack } from "expo-router";
import { useThemeColors } from "@/lib/theme";

export const unstable_settings = {
	anchor: "index",
};

export default function AuthLayout() {
	const colors = useThemeColors();

	return (
		<Stack
			screenOptions={{
				headerShown: false,
				contentStyle: { backgroundColor: colors.canvas },
			}}
		>
			<Stack.Screen name="index" />
			<Stack.Screen name="onboarding" />
			<Stack.Screen name="sign-in" />
			<Stack.Screen
				name="sign-in-email"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen name="sign-up" />
			<Stack.Screen name="forgot-password" />
		</Stack>
	);
}
