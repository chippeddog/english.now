import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { liftedShadow, panelShadow, useThemeColors } from "@/lib/theme";
import {
	formatRelative,
	type VocabularyStats,
} from "@/screens/vocabulary/use-vocabulary";

type IconName = ComponentProps<typeof Ionicons>["name"];

const STACK_WIDTH = 212;
const STACK_HEIGHT = 128;

function CardStack({
	count,
	label,
	isLoading,
}: {
	count: number | null;
	label: string;
	isLoading: boolean;
}) {
	const colors = useThemeColors();

	return (
		<View style={{ width: STACK_WIDTH, height: STACK_HEIGHT }}>
			<View
				className="absolute inset-0 rounded-[22px] border border-line bg-subtle"
				style={{ transform: [{ rotate: "-7deg" }, { translateX: -10 }] }}
			/>
			<View
				className="absolute inset-0 rounded-[22px] border border-line bg-subtle"
				style={{ transform: [{ rotate: "5deg" }, { translateX: 8 }] }}
			/>
			<View
				className="absolute inset-0 items-center justify-center rounded-[22px] border border-line bg-surface"
				style={liftedShadow}
			>
				{isLoading ? (
					<>
						<Skeleton className="h-11 w-16 rounded-xl" />
						<Skeleton className="mt-2 h-4 w-28" />
					</>
				) : (
					<>
						{count === null ? (
							<Ionicons
								name="checkmark-circle"
								size={44}
								color={colors.success}
							/>
						) : (
							<Text
								className="font-bold text-[46px] text-ink tracking-tighter"
								style={{ fontVariant: ["tabular-nums"] }}
							>
								{count}
							</Text>
						)}
						<Text className="mt-0.5 font-semibold text-[15px] text-ink-muted">
							{label}
						</Text>
					</>
				)}
			</View>
		</View>
	);
}

function Stat({
	icon,
	color,
	value,
	label,
	isLoading,
}: {
	icon: IconName;
	color: string;
	value: number;
	label: string;
	isLoading: boolean;
}) {
	return (
		<View
			className="flex-1 items-center gap-1"
			accessible
			accessibilityLabel={`${value} ${label}`}
		>
			<View className="flex-row items-center gap-1.5">
				<Ionicons name={icon} size={15} color={color} />
				{isLoading ? (
					<Skeleton className="h-5 w-6" />
				) : (
					<Text
						className="font-bold text-ink text-lg"
						style={{ fontVariant: ["tabular-nums"] }}
					>
						{value}
					</Text>
				)}
			</View>
			<Text className="text-ink-muted text-xs">{label}</Text>
		</View>
	);
}

export function StudyHero({
	stats,
	nextReview,
	isLoading,
	onStudy,
	onAdd,
}: {
	stats: VocabularyStats;
	nextReview: Date | null;
	isLoading: boolean;
	onStudy: () => void;
	onAdd: () => void;
}) {
	const colors = useThemeColors();
	const isEmpty = !isLoading && stats.total === 0;
	const isCaughtUp = !isLoading && stats.total > 0 && stats.due === 0;

	const stackLabel = isEmpty
		? "Your word bank"
		: isCaughtUp
			? "All caught up"
			: stats.due === 1
				? "Card for today"
				: "Cards for today";

	return (
		<View
			className="mt-10 rounded-[28px] border border-line bg-surface px-4 pb-4"
			style={panelShadow}
		>
			<View className="-mt-8 mb-5 items-center">
				<CardStack
					count={isCaughtUp ? null : stats.due}
					label={stackLabel}
					isLoading={isLoading}
				/>
			</View>

			{isEmpty ? (
				<Text className="mb-5 px-4 text-center text-ink-muted text-sm leading-5">
					Save words and phrases you meet in lessons and calls, then review them
					here with spaced repetition.
				</Text>
			) : (
				<View className="mb-5 flex-row items-center">
					<Stat
						icon="layers"
						color={colors.inkMuted}
						value={stats.fresh}
						label="Not studied"
						isLoading={isLoading}
					/>
					<View className="h-8 w-px bg-line" />
					<Stat
						icon="time"
						color="#F59E0B"
						value={stats.learning}
						label="Learning"
						isLoading={isLoading}
					/>
					<View className="h-8 w-px bg-line" />
					<Stat
						icon="school"
						color={colors.success}
						value={stats.mastered}
						label="Mastered"
						isLoading={isLoading}
					/>
				</View>
			)}

			{isEmpty ? (
				<Button
					label="Add your first word"
					icon="add"
					variant="brand"
					size="lg"
					onPress={onAdd}
				/>
			) : isCaughtUp ? (
				<View className="gap-3">
					<Button
						label="Add new words"
						icon="add"
						variant="soft"
						size="lg"
						onPress={onAdd}
					/>
					{nextReview ? (
						<Text className="text-center text-ink-muted text-xs">
							Next review {formatRelative(nextReview)}
						</Text>
					) : null}
				</View>
			) : (
				<Button
					label="Study"
					icon="albums"
					variant="brand"
					size="lg"
					disabled={isLoading}
					onPress={onStudy}
					accessibilityHint={`Review ${stats.due} cards`}
				/>
			)}
		</View>
	);
}
