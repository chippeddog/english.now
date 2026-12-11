import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef } from "react";
import {
	Pressable,
	ScrollView,
	type ScrollViewInstance,
	Text,
	View,
} from "react-native";
import type { CourseUnit } from "@/lib/api-types";
import { useThemeColors } from "@/lib/theme";

const UNIT_WIDTH = 96;
const GAP = 10;

export function UnitStrip({
	units,
	selected,
	onSelect,
}: {
	units: CourseUnit[];
	selected: CourseUnit;
	onSelect: (unit: CourseUnit) => void;
}) {
	const colors = useThemeColors();
	const scroll = useRef<ScrollViewInstance>(null);
	const selectedIndex = units.indexOf(selected);
	const revealSelection = useCallback(() => {
		scroll.current?.scrollTo({
			x: Math.max(0, selectedIndex - 1) * (UNIT_WIDTH + GAP),
			animated: false,
		});
	}, [selectedIndex]);

	useEffect(revealSelection, [revealSelection]);

	return (
		<ScrollView
			ref={scroll}
			horizontal
			showsHorizontalScrollIndicator={false}
			onContentSizeChange={revealSelection}
			contentContainerStyle={{ gap: GAP, flexGrow: 1 }}
		>
			{units.map((unit, index) => {
				const isSelected = selected.id === unit.id;
				const isComplete =
					unit.lessons.length > 0 &&
					unit.lessons.every((lesson) => lesson.status === "completed");
				return (
					<Pressable
						key={unit.id}
						accessibilityRole="tab"
						accessibilityState={{ selected: isSelected }}
						accessibilityLabel={`Unit ${index + 1}, ${unit.title}, ${unit.progress}% complete${unit.status === "locked" ? ", locked" : ""}`}
						onPress={() => onSelect(unit)}
						className="min-h-12 flex-grow justify-center gap-2 py-1 active:opacity-70"
						style={{ width: UNIT_WIDTH }}
					>
						<View
							className={`h-1.5 overflow-hidden rounded-full ${isSelected ? "bg-[#CBD9FC] dark:bg-[#354367]" : "bg-line-strong"}`}
						>
							<View
								className="h-full rounded-full"
								style={{
									width: `${unit.progress}%`,
									backgroundColor: isComplete ? colors.success : colors.accent,
								}}
							/>
						</View>
						<View className="flex-row items-center gap-1.5">
							{isComplete ? (
								<Ionicons
									name="checkmark-circle"
									size={13}
									color={colors.success}
								/>
							) : isSelected ? (
								<View className="size-1.5 rounded-full bg-accent" />
							) : unit.status === "locked" ? (
								<Ionicons
									name="lock-closed-outline"
									size={12}
									color={colors.inkMuted}
								/>
							) : null}
							<Text
								className={`text-[13px] ${isSelected ? "font-bold text-accent" : "font-medium text-ink-muted"}`}
							>
								Unit {index + 1}
							</Text>
						</View>
					</Pressable>
				);
			})}
		</ScrollView>
	);
}
