import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { useThemeColors } from "@/lib/theme";

type FormMessageProps = {
	message: string | null;
	variant?: "error" | "success";
};

export function FormMessage({ message, variant = "error" }: FormMessageProps) {
	const colors = useThemeColors();

	if (!message) {
		return null;
	}

	const isError = variant === "error";

	return (
		<View
			accessibilityLiveRegion="polite"
			className={`mb-4 flex-row gap-2 rounded-2xl p-3.5 ${isError ? "bg-red-50 dark:bg-red-500/15" : "bg-accent-soft"}`}
			style={{ borderCurve: "continuous" }}
		>
			<Ionicons
				name={isError ? "alert-circle" : "checkmark-circle"}
				size={16}
				color={isError ? colors.destructive : colors.accent}
				style={{ marginTop: 1 }}
			/>
			<Text
				selectable
				className={`flex-1 text-sm leading-5 ${isError ? "text-red-700 dark:text-red-400" : "text-accent"}`}
			>
				{message}
			</Text>
		</View>
	);
}
