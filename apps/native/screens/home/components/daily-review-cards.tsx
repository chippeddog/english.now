import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useColorScheme } from "@/hooks/use-color-scheme";
import type { RouterOutputs } from "@/lib/api-types";
import { useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";

type BankSummary = RouterOutputs["mistakeBank"]["summary"];
type FocusItem = BankSummary["focus"][number];

function polarToCartesian(cx: number, cy: number, radius: number, deg: number) {
	const rad = (deg * Math.PI) / 180;
	return {
		x: cx + radius * Math.cos(rad),
		y: cy + radius * Math.sin(rad),
	};
}

function describeArc(
	cx: number,
	cy: number,
	radius: number,
	startDeg: number,
	endDeg: number,
) {
	const start = polarToCartesian(cx, cy, radius, startDeg);
	const end = polarToCartesian(cx, cy, radius, endDeg);
	const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
	return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function SegmentedDeckRing({
	newCount,
	dueCount,
}: {
	newCount: number;
	dueCount: number;
}) {
	const { isDarkColorScheme } = useColorScheme();
	const total = newCount + dueCount;
	const size = 56;
	const cx = size / 2;
	const cy = size / 2;
	const radius = 22.5;
	const strokeWidth = 5;

	const maxSegments = 12;
	const segmentCount = Math.min(total, maxSegments);
	const newSegments =
		total === 0
			? 0
			: Math.min(segmentCount, Math.round((newCount / total) * segmentCount));

	const capDeg = (strokeWidth / 2 / radius) * (180 / Math.PI);
	const visualGapDeg = segmentCount >= 10 ? 7.5 : 10;
	const slotDeg = segmentCount > 0 ? 360 / segmentCount : 360;
	const trimDeg = Math.min(slotDeg * 0.42, capDeg + visualGapDeg / 2);
	const startOffsetDeg = -90 - newSegments * slotDeg;

	const segments = Array.from({ length: segmentCount }, (_, index) => {
		const startDeg = startOffsetDeg + index * slotDeg + trimDeg;
		const endDeg = startOffsetDeg + (index + 1) * slotDeg - trimDeg;
		return {
			id: `deck-seg-${index}`,
			d: describeArc(cx, cy, radius, startDeg, endDeg),
			color: index < newSegments ? "#1D92FB" : "#F59E0B",
		};
	});

	const countSize =
		total >= 1000 ? "text-xs" : total >= 100 ? "text-sm" : "text-lg";

	return (
		<View
			style={{ width: size, height: size }}
			className="shrink-0 items-center justify-center"
		>
			<Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
				{segmentCount === 0 ? (
					<Circle
						cx={cx}
						cy={cy}
						r={radius}
						fill="none"
						stroke={isDarkColorScheme ? "#2D364A" : "#EEF1F5"}
						strokeWidth={strokeWidth}
					/>
				) : (
					segments.map((segment) => (
						<Path
							key={segment.id}
							d={segment.d}
							fill="none"
							stroke={segment.color}
							strokeWidth={strokeWidth}
							strokeLinecap="round"
						/>
					))
				)}
			</Svg>
			<Text
				className={`absolute font-semibold text-ink tracking-tight ${countSize}`}
				style={{ fontVariant: ["tabular-nums"] }}
			>
				{total}
			</Text>
		</View>
	);
}

function focusSummary(items: FocusItem[]) {
	const remaining = items.reduce(
		(sum, item) => sum + (item.due ? 3 - item.step : 0),
		0,
	);
	return {
		minutes: Math.ceil(remaining / 3),
		started: remaining < items.length * 3,
	};
}

function PatternProgress({ item }: { item: FocusItem }) {
	const completed = item.due ? item.step : 3;
	return (
		<View
			className="shrink-0 flex-row items-center gap-0.5"
			accessibilityLabel={`${completed} of 3 complete`}
		>
			{[1, 2, 3].map((step) => (
				<View
					key={step}
					className={`h-1.5 w-2.5 rounded-full ${
						step <= completed ? "bg-[#3479D7]" : "bg-track"
					}`}
				/>
			))}
		</View>
	);
}

function LibraryLink({
	phrases = false,
	due,
	onPress,
}: {
	phrases?: boolean;
	due?: number;
	onPress: () => void;
}) {
	const colors = useThemeColors();
	const hasDue = typeof due === "number" && due > 0;
	const label = phrases ? "Phrase deck" : "Mistake bank";

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={hasDue ? `${label}, ${due} due` : label}
			className="min-h-12 flex-row items-center gap-1.5 border-line border-t px-3 py-2 active:bg-subtle"
		>
			<Text className="shrink font-medium text-ink text-xs" numberOfLines={1}>
				{label}
			</Text>
			{hasDue ? (
				<View
					className={`ml-auto rounded-md px-1.5 py-0.5 ${
						phrases
							? "bg-[#EEF7FF] dark:bg-accent-soft"
							: "bg-[#F4EEFF] dark:bg-purple-500/20"
					}`}
				>
					<Text
						className={`font-medium text-[11px] ${
							phrases
								? "text-[#0062CC] dark:text-accent"
								: "text-[#5B21B6] dark:text-purple-300"
						}`}
						style={{ fontVariant: ["tabular-nums"] }}
					>
						{due} due
					</Text>
				</View>
			) : null}
			<Ionicons
				name="chevron-forward"
				size={14}
				color={colors.inkMuted}
				style={hasDue ? undefined : { marginLeft: "auto" }}
			/>
		</Pressable>
	);
}

function FocusPreview({
	items,
	onStart,
}: {
	items: FocusItem[];
	onStart: () => void;
}) {
	const colors = useThemeColors();
	const { minutes, started } = focusSummary(items);
	const shortLabel = started ? "Resume" : "Start";

	return (
		<>
			<Text
				accessibilityRole="header"
				className="font-semibold text-[15px] text-ink leading-5 tracking-tight"
			>
				This week’s focus
			</Text>

			<View className="flex-1 justify-center gap-2">
				{items.map((item) => (
					<View
						key={item.key}
						className="flex-row items-center justify-between gap-1.5"
					>
						<Text
							className="min-w-0 flex-1 text-[13px] text-ink leading-[17px]"
							numberOfLines={2}
						>
							{item.name}
						</Text>
						<PatternProgress item={item} />
					</View>
				))}
			</View>

			{minutes > 0 ? (
				<Pressable
					onPress={onStart}
					accessibilityRole="button"
					accessibilityLabel={`${started ? "Resume warm-up" : "Start warm-up"}, ${minutes} min`}
					className="min-h-10 flex-row items-center justify-center gap-1.5 rounded-[10px] bg-ink px-2 py-2 active:opacity-85"
				>
					<Text className="font-semibold text-[13px] text-surface">
						{shortLabel}
					</Text>
					<View className="flex-row items-center gap-0.5">
						<Ionicons name="time-outline" size={12} color={colors.surface} />
						<Text
							className="text-surface/85 text-xs"
							style={{ fontVariant: ["tabular-nums"] }}
						>
							{minutes} min
						</Text>
					</View>
				</Pressable>
			) : (
				<View className="min-h-10 flex-row items-center justify-center gap-1.5 rounded-[10px] bg-emerald-50 px-2 py-2 dark:bg-emerald-500/15">
					<Ionicons
						name="checkmark-circle-outline"
						size={15}
						color={colors.success}
					/>
					<Text
						className="shrink font-medium text-emerald-800 text-xs dark:text-emerald-300"
						numberOfLines={1}
					>
						Warm-up complete
					</Text>
				</View>
			)}
		</>
	);
}

export function DailyReviewCards({
	onOpenWeb,
}: {
	onOpenWeb: (path: string) => void;
}) {
	const router = useRouter();
	const bank = useQuery({
		...trpc.mistakeBank.summary.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		refetchInterval: (query) => (query.state.data?.processing ? 10000 : false),
		retry: 1,
	});
	const vocab = useQuery({
		...trpc.vocabulary.getReviewCounts.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		retry: 1,
	});

	return (
		<View className="flex-row gap-2.5">
			<Panel className="min-w-0 flex-1">
				<Pressable
					onPress={() => router.navigate("/vocabulary")}
					accessibilityRole="button"
					accessibilityLabel="Words for today. Open vocabulary"
					className="min-h-[172px] flex-1 justify-between gap-3 p-3 active:bg-subtle"
				>
					<Text
						accessibilityRole="header"
						className="font-semibold text-[15px] text-ink leading-5 tracking-tight"
					>
						Words for today
					</Text>

					<View className="flex-1 flex-row items-center gap-2.5">
						{vocab.data ? (
							<>
								<SegmentedDeckRing
									newCount={vocab.data.fresh}
									dueCount={vocab.data.due}
								/>
								<View className="min-w-0 flex-1 gap-1.5">
									<View className="flex-row items-center gap-1.5">
										<View className="size-2 shrink-0 rounded-full bg-[#1D92FB]" />
										<Text
											className="shrink text-ink-muted text-xs"
											numberOfLines={1}
											style={{ fontVariant: ["tabular-nums"] }}
										>
											{vocab.data.fresh} new
										</Text>
									</View>
									<View className="flex-row items-center gap-1.5">
										<View className="size-2 shrink-0 rounded-full bg-[#F59E0B]" />
										<Text
											className="shrink text-ink-muted text-xs"
											numberOfLines={1}
											style={{ fontVariant: ["tabular-nums"] }}
										>
											{vocab.data.due} due
										</Text>
									</View>
								</View>
							</>
						) : vocab.isPending ? (
							<Skeleton className="size-14 rounded-full" />
						) : (
							<Text className="text-ink-muted text-xs leading-[17px]">
								Couldn’t load your review.
							</Text>
						)}
					</View>

					<View className="min-h-10 items-center justify-center rounded-[10px] bg-[#EEF7FF] px-2 py-2 dark:bg-accent-soft">
						<Text
							className="text-center font-semibold text-[#0062CC] text-[13px] dark:text-accent"
							numberOfLines={1}
						>
							Open vocabulary
						</Text>
					</View>
				</Pressable>

				<LibraryLink
					phrases
					due={bank.data?.phrasesDue}
					onPress={() => onOpenWeb("/mistake-bank?tab=phrases")}
				/>
			</Panel>

			<Panel className="min-w-0 flex-1">
				<View className="min-h-[172px] flex-1 justify-between gap-3 p-3">
					{bank.data?.focus.length ? (
						<FocusPreview
							items={bank.data.focus}
							onStart={() => onOpenWeb("/mistake-bank/practice?from=dashboard")}
						/>
					) : (
						<>
							<Text
								accessibilityRole="header"
								className="font-semibold text-[15px] text-ink leading-5 tracking-tight"
							>
								This week’s focus
							</Text>

							{bank.isPending ? (
								<Skeleton className="min-h-[96px] flex-1 rounded-xl" />
							) : bank.isError ? (
								<>
									<Text className="my-auto text-[13px] text-ink-muted leading-[18px]">
										Couldn’t load your review.
									</Text>
									<Pressable
										onPress={() => void bank.refetch()}
										accessibilityRole="button"
										className="min-h-10 items-center justify-center rounded-[10px] border border-line-strong bg-surface px-2 py-2 active:bg-subtle"
									>
										<Text className="font-semibold text-[13px] text-ink">
											Try again
										</Text>
									</Pressable>
								</>
							) : bank.data?.processing ? (
								<Text className="my-auto text-[13px] text-ink-muted leading-[18px]">
									Preparing your review...
								</Text>
							) : (
								<>
									<Text className="my-auto text-[13px] text-ink-muted leading-[18px]">
										{bank.data?.example
											? "No corrections due right now."
											: "Your next conversation, grammar drill, or lesson can reveal what to practice."}
									</Text>
									<Pressable
										onPress={() => onOpenWeb("/practice/tutor")}
										accessibilityRole="button"
										className="min-h-10 items-center justify-center rounded-[10px] border border-line-strong bg-surface px-2 py-2 active:bg-subtle"
									>
										<Text
											className="text-center font-semibold text-[13px] text-ink"
											numberOfLines={1}
										>
											Talk to a tutor
										</Text>
									</Pressable>
								</>
							)}
						</>
					)}
				</View>

				<LibraryLink
					due={bank.data?.patternsDue}
					onPress={() => onOpenWeb("/mistake-bank")}
				/>
			</Panel>
		</View>
	);
}
