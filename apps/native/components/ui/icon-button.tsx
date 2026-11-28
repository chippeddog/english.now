import { Ionicons } from "@expo/vector-icons";
import { GlassView } from "expo-glass-effect";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { canUseLiquidGlass } from "@/lib/glass";
import { useThemeColors } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

const DEFAULT_SIZE = 44;
const DEFAULT_ICON_SIZE = 20;

export type IconButtonProps = {
	icon: IconName;
	label: string;
	onPress: () => void;
	disabled?: boolean;
	color?: string;
	size?: number;
	iconSize?: number;
};

export function IconButton({
	icon,
	label,
	onPress,
	disabled,
	color,
	size = DEFAULT_SIZE,
	iconSize = DEFAULT_ICON_SIZE,
}: IconButtonProps) {
	const colors = useThemeColors();
	const glyph = (
		<Ionicons name={icon} size={iconSize} color={color ?? colors.ink} />
	);

	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled: !!disabled }}
			hitSlop={8}
			className={disabled ? "opacity-50" : ""}
		>
			{canUseLiquidGlass ? (
				<GlassView
					isInteractive
					glassEffectStyle="clear"
					style={{
						width: size,
						height: size,
						borderRadius: size / 2,
						alignItems: "center",
						justifyContent: "center",
					}}
				>
					{glyph}
				</GlassView>
			) : (
				<View
					className="items-center justify-center rounded-full border border-line bg-surface active:opacity-70"
					style={{ width: size, height: size }}
				>
					{glyph}
				</View>
			)}
		</Pressable>
	);
}
