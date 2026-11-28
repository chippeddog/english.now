import { Ionicons } from "@expo/vector-icons";
import type React from "react";
import { Children, Fragment, isValidElement } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { IconName } from "@/lib/onboarding-options";
import { panelShadow, useThemeColors } from "@/lib/theme";

export function SettingsGroup({
	title,
	children,
}: {
	title?: string;
	children: React.ReactNode;
}) {
	const rows = Children.toArray(children).filter(isValidElement);

	return (
		<View className="gap-2">
			{title ? (
				<Text className="px-4 font-medium text-ink-muted text-sm">{title}</Text>
			) : null}
			<View
				className="overflow-hidden rounded-3xl bg-surface"
				style={panelShadow}
			>
				{rows.map((row, index) => (
					<Fragment key={row.key ?? index}>
						{index > 0 ? <View className="ml-14 h-px bg-line" /> : null}
						{row}
					</Fragment>
				))}
			</View>
		</View>
	);
}

export function SettingsRow({
	icon,
	label,
	value,
	leading,
	trailing,
	onPress,
	destructive = false,
	isLoading = false,
	showChevron = Boolean(onPress),
}: {
	icon: IconName;
	label: string;
	value?: string | null;
	leading?: React.ReactNode;
	trailing?: React.ReactNode;
	onPress?: () => void;
	destructive?: boolean;
	isLoading?: boolean;
	showChevron?: boolean;
}) {
	const colors = useThemeColors();
	const tint = destructive ? colors.destructive : colors.ink;

	const content = (
		<View className="min-h-14 flex-row items-center gap-3 px-4 py-3">
			<Ionicons name={icon} size={22} color={tint} />
			<Text
				className="flex-1 font-medium text-base"
				style={{ color: tint }}
				numberOfLines={1}
			>
				{label}
			</Text>
			<View className="max-w-[55%] flex-row items-center gap-1.5">
				{leading}
				{value ? (
					<Text className="shrink text-base text-ink-muted" numberOfLines={1}>
						{value}
					</Text>
				) : null}
				{trailing}
				{isLoading ? (
					<ActivityIndicator size="small" />
				) : showChevron ? (
					<Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
				) : null}
			</View>
		</View>
	);

	if (!onPress) {
		return content;
	}

	return (
		<Pressable
			onPress={onPress}
			disabled={isLoading}
			accessibilityRole="button"
			accessibilityLabel={value ? `${label}, ${value}` : label}
			className="active:bg-subtle"
		>
			{content}
		</Pressable>
	);
}
