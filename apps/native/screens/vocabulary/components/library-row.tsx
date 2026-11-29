import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { COLORS, useThemeColors } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

export function LibraryRow({
	icon,
	tint,
	title,
	count,
	due,
	isLoading,
	isLast,
	onPress,
}: {
	icon: IconName;
	tint: string;
	title: string;
	count: number;
	due: number;
	isLoading: boolean;
	isLast: boolean;
	onPress: () => void;
}) {
	const colors = useThemeColors();
	const detail =
		count === 0
			? "Nothing saved yet"
			: due > 0
				? `${due} due for review`
				: "All reviewed";

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={`${title}, ${count} saved. ${detail}`}
			className="flex-row items-center gap-3 pl-4 active:bg-subtle"
		>
			<View
				className="size-9 items-center justify-center rounded-[10px]"
				style={{ backgroundColor: tint }}
			>
				<Ionicons name={icon} size={18} color={COLORS.ink} />
			</View>
			<View
				className={`h-[62px] flex-1 flex-row items-center gap-2 pr-3 ${isLast ? "" : "border-line border-b"}`}
			>
				<View className="min-w-0 flex-1">
					<Text className="font-semibold text-[16px] text-ink">{title}</Text>
					{isLoading ? (
						<Skeleton className="mt-1 h-3 w-24" />
					) : (
						<Text
							className={`text-[13px] ${due > 0 ? "text-accent" : "text-ink-muted"}`}
							numberOfLines={1}
						>
							{detail}
						</Text>
					)}
				</View>
				{isLoading ? null : (
					<Text
						className="text-[16px] text-ink-muted"
						style={{ fontVariant: ["tabular-nums"] }}
					>
						{count}
					</Text>
				)}
				<Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
			</View>
		</Pressable>
	);
}
