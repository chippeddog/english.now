import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { COLORS, panelShadow, useThemeColors } from "@/lib/theme";

function ResultTile({
	value,
	label,
	color,
}: {
	value: number;
	label: string;
	color: string;
}) {
	return (
		<View
			className="flex-1 items-center rounded-3xl border border-line bg-surface py-5"
			style={panelShadow}
		>
			<Text
				className="font-bold text-[34px] tracking-tight"
				style={{ color, fontVariant: ["tabular-nums"] }}
			>
				{value}
			</Text>
			<Text className="mt-0.5 text-ink-muted text-sm">{label}</Text>
		</View>
	);
}

export function StudyResults({
	known,
	again,
	limitReached,
	onDone,
	onUpgrade,
}: {
	known: number;
	again: number;
	limitReached: boolean;
	onDone: () => void;
	onUpgrade: () => void;
}) {
	const colors = useThemeColors();
	const total = known + again;
	const isPerfect = total > 0 && again === 0;

	return (
		<View className="flex-1 justify-center px-6">
			<View className="items-center">
				<View
					className="mb-5 size-20 items-center justify-center rounded-full"
					style={{ backgroundColor: isPerfect ? "#FEF3C7" : "#DCFCE7" }}
				>
					<Ionicons
						name={isPerfect ? "trophy" : "checkmark"}
						size={38}
						color={isPerfect ? "#D97706" : "#16A34A"}
					/>
				</View>
				<Text
					className="text-center font-bold text-[28px] text-ink tracking-tight"
					accessibilityRole="header"
				>
					{isPerfect ? "Perfect round" : "Session complete"}
				</Text>
				<Text className="mt-1.5 text-center text-base text-ink-muted">
					You reviewed {total} {total === 1 ? "card" : "cards"}
					{again > 0 ? ". Missed ones come back in a few hours." : "."}
				</Text>
			</View>

			<View className="mt-8 flex-row gap-3">
				<ResultTile value={known} label="Knew it" color={colors.success} />
				<ResultTile value={again} label="Still learning" color={COLORS.flame} />
			</View>

			{limitReached ? (
				<View className="mt-4 flex-row items-center gap-3 rounded-2xl bg-accent-soft p-4">
					<Ionicons name="sparkles" size={18} color={colors.accent} />
					<Text className="flex-1 text-[14px] text-ink leading-5">
						You've hit today's free review limit. Pro unlocks unlimited reviews.
					</Text>
				</View>
			) : null}

			<View className="mt-8 gap-3">
				{limitReached ? (
					<Button
						label="See Pro"
						variant="brand"
						size="lg"
						onPress={onUpgrade}
					/>
				) : null}
				<Button
					label="Done"
					variant={limitReached ? "soft" : "primary"}
					size="lg"
					onPress={onDone}
				/>
			</View>
		</View>
	);
}
