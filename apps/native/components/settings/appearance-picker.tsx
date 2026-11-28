import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import {
	type AppearancePreference,
	setAppearancePreference,
	useAppearancePreference,
} from "@/lib/appearance";
import type { IconName } from "@/lib/onboarding-options";
import { panelShadow, useThemeColors } from "@/lib/theme";

const OPTIONS: {
	id: AppearancePreference;
	label: string;
	icon: IconName;
	activeIcon: IconName;
}[] = [
	{ id: "dark", label: "Dark", icon: "moon-outline", activeIcon: "moon" },
	{ id: "light", label: "Light", icon: "sunny-outline", activeIcon: "sunny" },
	{
		id: "system",
		label: "System",
		icon: "contrast-outline",
		activeIcon: "contrast",
	},
];

export function AppearancePicker() {
	const preference = useAppearancePreference();
	const colors = useThemeColors();

	return (
		<View className="gap-2">
			<Text className="px-4 font-medium text-ink-muted text-sm">
				Appearance
			</Text>
			<View className="flex-row gap-2.5" accessibilityRole="radiogroup">
				{OPTIONS.map((option) => {
					const isSelected = option.id === preference;
					return (
						<Pressable
							key={option.id}
							onPress={() => setAppearancePreference(option.id)}
							accessibilityRole="radio"
							accessibilityState={{ selected: isSelected }}
							accessibilityLabel={`${option.label} appearance`}
							className={`flex-1 items-center justify-center gap-2 rounded-3xl border-2 py-5 active:opacity-80 ${
								isSelected
									? "border-accent bg-accent-soft"
									: "border-transparent bg-surface"
							}`}
							style={panelShadow}
						>
							<Ionicons
								name={isSelected ? option.activeIcon : option.icon}
								size={26}
								color={isSelected ? colors.ink : colors.inkMuted}
							/>
							<Text
								className={`font-medium text-base ${isSelected ? "text-ink" : "text-ink-muted"}`}
							>
								{option.label}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}
