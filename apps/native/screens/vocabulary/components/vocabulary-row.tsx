import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { CefrBadge } from "@/components/ui/panel";
import { useThemeColors } from "@/lib/theme";
import {
	reviewStatus,
	type VocabularyEntry,
} from "@/screens/vocabulary/use-vocabulary";

export function VocabularyRow({
	entry,
	isLast,
	onPress,
}: {
	entry: VocabularyEntry;
	isLast: boolean;
	onPress: () => void;
}) {
	const colors = useThemeColors();
	const status = reviewStatus(entry);
	const detail = entry.translation || entry.definition;

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={[entry.title, detail, status?.text]
				.filter(Boolean)
				.join(". ")}
			className="flex-row items-center gap-3 pl-4 active:bg-subtle"
		>
			<View
				className={`min-h-[60px] flex-1 flex-row items-center gap-3 py-3 pr-3 ${isLast ? "" : "border-line border-b"}`}
			>
				<View className="min-w-0 flex-1">
					<View className="flex-row items-center gap-2">
						<Text
							className="shrink font-semibold text-[16px] text-ink"
							numberOfLines={1}
						>
							{entry.title}
						</Text>
						{entry.level ? <CefrBadge level={entry.level} /> : null}
					</View>
					{detail ? (
						<Text
							className="mt-0.5 text-[14px] text-ink-muted"
							numberOfLines={1}
						>
							{detail}
						</Text>
					) : null}
				</View>
				{status ? (
					status.due ? (
						<View className="flex-row items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1">
							<View className="size-1.5 rounded-full bg-accent" />
							<Text className="font-semibold text-accent text-xs">Due</Text>
						</View>
					) : (
						<Text className="text-ink-faint text-xs">{status.text}</Text>
					)
				) : null}
				<Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
			</View>
		</Pressable>
	);
}
