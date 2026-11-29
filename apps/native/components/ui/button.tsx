import { Ionicons } from "@expo/vector-icons";
import { GlassView } from "expo-glass-effect";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, {
	cubicBezier,
	useReducedMotion,
} from "react-native-reanimated";
import { canUseLiquidGlass } from "@/lib/glass";
import { panelShadow, type ThemeColors, useThemeColors } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

export type ButtonVariant =
	| "primary"
	| "brand"
	| "secondary"
	| "accent"
	| "soft"
	| "ghost"
	| "glass";
export type ButtonSize = "sm" | "md" | "lg";

const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);

const VARIANTS: Record<
	ButtonVariant,
	{ container: string; text: string; tint: (colors: ThemeColors) => string }
> = {
	primary: {
		container: "bg-ink",
		text: "text-surface",
		tint: (colors) => colors.surface,
	},
	brand: {
		container: "bg-accent",
		text: "text-surface",
		tint: (colors) => colors.surface,
	},
	secondary: {
		container: "border border-line-strong bg-surface",
		text: "text-ink",
		tint: (colors) => colors.ink,
	},
	accent: {
		container: "border border-[#C6F64D] bg-[#D8FF76]",
		text: "text-lime-900",
		tint: () => "#365314",
	},
	soft: {
		container: "bg-subtle",
		text: "text-ink",
		tint: (colors) => colors.ink,
	},
	ghost: { container: "", text: "text-ink", tint: (colors) => colors.ink },
	glass: {
		container: "bg-surface",
		text: "text-ink",
		tint: (colors) => colors.ink,
	},
};

const SIZES: Record<
	ButtonSize,
	{ height: number; container: string; text: string; icon: number }
> = {
	sm: {
		height: 40,
		container: "h-10 gap-1.5 px-4",
		text: "text-[15px]",
		icon: 16,
	},
	md: { height: 48, container: "h-12 gap-2 px-5", text: "text-base", icon: 18 },
	lg: {
		height: 56,
		container: "h-14 gap-2 px-6",
		text: "text-[17px] tracking-tight",
		icon: 20,
	},
};

export type ButtonProps = {
	label: string;
	onPress: () => void;
	variant?: ButtonVariant;
	size?: ButtonSize;
	icon?: IconName;
	iconPosition?: "leading" | "trailing";
	isLoading?: boolean;
	disabled?: boolean;
	accessibilityLabel?: string;
	accessibilityHint?: string;
};

export function Button({
	label,
	onPress,
	variant = "primary",
	size = "md",
	icon,
	iconPosition = "leading",
	isLoading = false,
	disabled = false,
	accessibilityLabel,
	accessibilityHint,
}: ButtonProps) {
	const reduceMotion = useReducedMotion();
	const colors = useThemeColors();
	const isDisabled = disabled || isLoading;
	const styles = VARIANTS[variant];
	const sizing = SIZES[size];
	const tint = styles.tint(colors);
	const iconNode = icon ? (
		<Ionicons name={icon} size={sizing.icon} color={tint} />
	) : null;

	const content = isLoading ? (
		<ActivityIndicator size="small" color={tint} />
	) : (
		<>
			{iconPosition === "leading" ? iconNode : null}
			<Text className={`font-semibold ${sizing.text} ${styles.text}`}>
				{label}
			</Text>
			{iconPosition === "trailing" ? iconNode : null}
		</>
	);

	const rowClassName = `flex-row items-center justify-center ${sizing.container}`;

	return (
		<Pressable
			onPress={onPress}
			disabled={isDisabled}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? label}
			accessibilityHint={accessibilityHint}
			accessibilityState={{ disabled: isDisabled, busy: isLoading }}
			hitSlop={size === "sm" ? 4 : undefined}
		>
			{({ pressed }) => {
				const isPressed = pressed && !isDisabled;
				return (
					<Animated.View
						className={isDisabled ? "opacity-50" : ""}
						style={{
							transform: [{ scale: isPressed && !reduceMotion ? 0.97 : 1 }],
							opacity: isPressed && reduceMotion ? 0.8 : 1,
							transitionProperty: ["transform", "opacity"],
							transitionDuration: 120,
							transitionTimingFunction: PRESS_EASING,
						}}
					>
						{variant === "glass" && canUseLiquidGlass ? (
							<GlassView
								isInteractive
								glassEffectStyle="clear"
								style={{ borderRadius: sizing.height / 2, overflow: "hidden" }}
							>
								<View className={rowClassName}>{content}</View>
							</GlassView>
						) : (
							<View
								className={`rounded-full ${rowClassName} ${styles.container}`}
								style={variant === "glass" ? panelShadow : undefined}
							>
								{content}
							</View>
						)}
					</Animated.View>
				);
			}}
		</Pressable>
	);
}
