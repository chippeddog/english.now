import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { CEFR_BADGE, panelShadow, useThemeColors } from "@/lib/theme";

export function Panel({
	children,
	className = "",
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<View
			className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`}
			style={panelShadow}
		>
			{children}
		</View>
	);
}

export function PanelHeader({
	title,
	actionLabel,
	onAction,
	right,
}: {
	title: string;
	actionLabel?: string;
	onAction?: () => void;
	right?: ReactNode;
}) {
	return (
		<View className="flex-row items-center justify-between gap-3 px-4 pt-4 pb-3">
			<Text
				className="font-semibold text-[15px] text-ink"
				accessibilityRole="header"
			>
				{title}
			</Text>
			{actionLabel && onAction ? (
				<Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
					<Text className="font-medium text-ink-muted text-xs">
						{actionLabel}
					</Text>
				</Pressable>
			) : (
				right
			)}
		</View>
	);
}

export function PanelRule() {
	return <View className="h-px bg-line" />;
}

export function CefrBadge({
	level,
	onDark = false,
}: {
	level: string;
	onDark?: boolean;
}) {
	const { colorScheme } = useColorScheme();
	const theme = useThemeColors();
	const colors = CEFR_BADGE[colorScheme][level] ?? {
		bg: theme.subtle,
		text: theme.inkMuted,
	};
	return (
		<View
			className="h-6 justify-center rounded-md px-2"
			style={{ backgroundColor: onDark ? "rgba(255,255,255,0.12)" : colors.bg }}
		>
			<Text
				className="font-medium text-xs"
				style={{ color: onDark ? "#FFFFFF" : colors.text }}
			>
				{level}
			</Text>
		</View>
	);
}

export function Bar({
	value,
	trackClassName = "bg-track",
	fillClassName = "bg-[#3479D7]",
	className = "",
}: {
	value: number;
	trackClassName?: string;
	fillClassName?: string;
	className?: string;
}) {
	const clamped = Math.max(0, Math.min(100, value));
	return (
		<View
			className={`h-1.5 overflow-hidden rounded-full ${trackClassName} ${className}`}
			accessibilityRole="progressbar"
			accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
		>
			<View
				className={`h-full rounded-full ${fillClassName}`}
				style={{ width: `${clamped}%` }}
			/>
		</View>
	);
}
