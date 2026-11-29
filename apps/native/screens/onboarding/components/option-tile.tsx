import { Ionicons } from "@expo/vector-icons";
import type React from "react";
import { Pressable, Text, View } from "react-native";
import { cardShadow } from "@/lib/card-shadow";
import type { IconName } from "@/lib/onboarding-options";
import { useThemeColors } from "@/lib/theme";

type OptionTileProps = {
	name: string;
	icon?: IconName;
	flag?: string;
	isSelected: boolean;
	onPress: () => void;
	fullWidth?: boolean;
};

export function OptionTile({
	name,
	icon,
	flag,
	isSelected,
	onPress,
	fullWidth = false,
}: OptionTileProps) {
	const colors = useThemeColors();
	const isRow = fullWidth || !!flag;

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole={fullWidth ? "radio" : "checkbox"}
			accessibilityState={
				fullWidth ? { selected: isSelected } : { checked: isSelected }
			}
			className={`relative rounded-2xl border-2 ${fullWidth ? "w-full" : "w-[48%]"} ${isRow ? "flex-row items-center gap-3 p-4" : "items-center gap-3 p-5"} ${isSelected ? "border-lime-500 bg-lime-50 dark:bg-lime-400/10" : "border-transparent bg-surface"}`}
			style={isSelected ? undefined : cardShadow}
		>
			{isSelected && !fullWidth ? (
				<View className="absolute top-2.5 right-2.5 size-5 items-center justify-center rounded-full bg-lime-500">
					<Ionicons name="checkmark" size={12} color="#fff" />
				</View>
			) : null}
			{flag ? (
				<Text className="text-2xl">{flag}</Text>
			) : icon ? (
				<View
					className={`size-14 items-center justify-center rounded-xl ${isSelected ? "bg-[#D8FF76]" : "bg-subtle"}`}
				>
					<Ionicons
						name={icon}
						size={28}
						color={isSelected ? "#4D7C0F" : colors.inkMuted}
					/>
				</View>
			) : null}
			<Text
				className={`font-semibold text-ink ${isRow ? "flex-1 text-base" : "shrink text-center text-sm"}`}
				numberOfLines={2}
			>
				{name}
			</Text>
			{fullWidth ? (
				<View
					className={`size-6 items-center justify-center rounded-full border-2 ${isSelected ? "border-lime-500 bg-lime-500" : "border-line-strong"}`}
				>
					{isSelected ? (
						<Ionicons name="checkmark" size={16} color="#fff" />
					) : null}
				</View>
			) : null}
		</Pressable>
	);
}

export function OptionGrid({ children }: { children: React.ReactNode }) {
	return (
		<View className="flex-row flex-wrap justify-between gap-y-3">
			{children}
		</View>
	);
}

export function OptionList({ children }: { children: React.ReactNode }) {
	return <View className="gap-3">{children}</View>;
}
