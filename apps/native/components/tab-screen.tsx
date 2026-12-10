import type { ReactNode } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	RefreshControl,
	ScrollView,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/app-header";

type TabScreenProps = {
	children: ReactNode;
	refreshing?: boolean;
	onRefresh?: () => void;
	avoidKeyboard?: boolean;
	showHeader?: boolean;
};

export function TabScreen({
	children,
	refreshing = false,
	onRefresh,
	avoidKeyboard = false,
	showHeader = true,
}: TabScreenProps) {
	const scrollView = (
		<ScrollView
			contentContainerStyle={{ paddingBottom: 24 }}
			contentInsetAdjustmentBehavior="automatic"
			stickyHeaderIndices={showHeader ? [0] : undefined}
			keyboardShouldPersistTaps="handled"
			refreshControl={
				onRefresh ? (
					<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
				) : undefined
			}
		>
			{showHeader ? (
				<View className="bg-canvas">
					<AppHeader />
				</View>
			) : null}
			<View className="px-4 pt-2">{children}</View>
		</ScrollView>
	);

	return (
		<SafeAreaView
			collapsable={false}
			className="flex-1 bg-canvas"
			edges={["top"]}
		>
			{avoidKeyboard ? (
				<KeyboardAvoidingView
					className="flex-1"
					behavior={Platform.OS === "ios" ? "padding" : undefined}
				>
					{scrollView}
				</KeyboardAvoidingView>
			) : (
				scrollView
			)}
		</SafeAreaView>
	);
}
