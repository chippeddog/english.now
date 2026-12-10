import { useMutation } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";

export const unstable_settings = {
	anchor: "(tabs)",
};

export default function AppLayout() {
	const colors = useThemeColors();
	const ensureTodayPlan = useMutation(
		trpc.practice.ensureTodayPlan.mutationOptions({}),
	);
	const { mutate } = ensureTodayPlan;

	useEffect(() => {
		mutate();
	}, [mutate]);

	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Screen name="(tabs)" />
			<Stack.Screen
				name="streak"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					sheetCornerRadius: 32,
					contentStyle: {
						backgroundColor:
							Platform.OS === "ios" ? "transparent" : colors.surface,
					},
				}}
			/>
			<Stack.Screen
				name="streak-calendar"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: [1],
					sheetGrabberVisible: true,
					sheetCornerRadius: 32,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="daily-reminder"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="upgrade"
				options={{ presentation: "fullScreenModal" }}
			/>
			<Stack.Screen
				name="daily-goal"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="vocabulary/saved"
				options={{
					headerShown: true,
					headerLargeTitle: true,
					headerShadowVisible: false,
					headerLargeTitleShadowVisible: false,
					headerBackButtonDisplayMode: "minimal",
					headerTintColor: colors.ink,
					headerStyle: { backgroundColor: colors.canvas },
					headerLargeStyle: { backgroundColor: colors.canvas },
					contentStyle: { backgroundColor: colors.canvas },
				}}
			/>
			<Stack.Screen
				name="vocabulary/add"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="vocabulary/entry"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="vocabulary/study"
				options={{
					presentation: "fullScreenModal",
					gestureEnabled: false,
					contentStyle: { backgroundColor: colors.canvas },
				}}
			/>
			<Stack.Screen
				name="settings/index"
				options={{ contentStyle: { backgroundColor: colors.canvas } }}
			/>
			<Stack.Screen
				name="settings/name"
				options={{
					presentation: "formSheet",
					sheetAllowedDetents: "fitToContents",
					sheetGrabberVisible: true,
					contentStyle: { backgroundColor: colors.surface },
				}}
			/>
			<Stack.Screen
				name="settings/billing"
				options={{
					presentation: "modal",
					headerShown: true,
					title: "Plan & usage",
				}}
			/>
			<Stack.Screen
				name="settings/timezone"
				options={{
					presentation: "modal",
					headerShown: true,
					title: "Timezone",
				}}
			/>
		</Stack>
	);
}
