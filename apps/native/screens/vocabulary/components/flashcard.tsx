import { Ionicons } from "@expo/vector-icons";
import { type Ref, useImperativeHandle, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import {
	GestureDetector,
	useCompetingGestures,
	usePanGesture,
	useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
	Easing,
	Extrapolation,
	interpolate,
	type SharedValue,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { CefrBadge } from "@/components/ui/panel";
import { COLORS, liftedShadow, useThemeColors } from "@/lib/theme";
import type { VocabularyEntry } from "@/screens/vocabulary/use-vocabulary";

export type FlashcardHandle = {
	answer: (known: boolean) => void;
	flip: () => void;
};

const SWIPE_VELOCITY = 900;
const FLY_OUT_MS = 240;
const FLIP_MS = 420;

function CardFace({
	entry,
	side,
	flip,
}: {
	entry: VocabularyEntry;
	side: "front" | "back";
	flip: SharedValue<number>;
}) {
	const colors = useThemeColors();
	const style = useAnimatedStyle(() => {
		const start = side === "front" ? 0 : 180;
		return {
			transform: [
				{ perspective: 1200 },
				{
					rotateY: `${interpolate(flip.value, [0, 1], [start, start + 180])}deg`,
				},
			],
		};
	});

	const header = (
		<View className="flex-row items-center justify-between">
			{entry.level ? <CefrBadge level={entry.level} /> : <View />}
			<Text className="font-semibold text-[11px] text-ink-faint uppercase tracking-widest">
				{entry.kind}
			</Text>
		</View>
	);

	return (
		<Animated.View
			className="absolute inset-0 rounded-[32px] border border-line bg-surface p-5"
			style={[{ backfaceVisibility: "hidden" }, style]}
			importantForAccessibility={
				side === "front" ? "auto" : "no-hide-descendants"
			}
		>
			{header}
			{side === "front" ? (
				<>
					<View className="flex-1 items-center justify-center px-2">
						<Text
							className="text-center font-bold text-[36px] text-ink tracking-tight"
							numberOfLines={3}
							adjustsFontSizeToFit
						>
							{entry.title}
						</Text>
						{entry.partOfSpeech ? (
							<Text className="mt-2 text-[15px] text-ink-muted italic">
								{entry.partOfSpeech}
							</Text>
						) : null}
					</View>
					<View className="flex-row items-center justify-center gap-1.5">
						<Ionicons name="sync" size={14} color={colors.inkFaint} />
						<Text className="text-[13px] text-ink-faint">Tap to flip</Text>
					</View>
				</>
			) : (
				<View className="flex-1 items-center justify-center px-2">
					<Text
						className="text-center font-bold text-[24px] text-ink tracking-tight"
						numberOfLines={2}
						adjustsFontSizeToFit
					>
						{entry.title}
					</Text>
					{entry.ipa ? (
						<Text className="mt-1 text-[15px] text-ink-muted">{entry.ipa}</Text>
					) : null}
					<View className="my-5 h-px w-12 bg-line-strong" />
					{entry.translation ? (
						<Text
							className="text-center font-bold text-[26px] text-accent tracking-tight"
							numberOfLines={3}
							adjustsFontSizeToFit
						>
							{entry.translation}
						</Text>
					) : null}
					{entry.definition ? (
						<Text
							className={`text-center text-ink-muted ${entry.translation ? "mt-3 text-[15px] leading-[21px]" : "text-[18px] leading-6"}`}
							numberOfLines={4}
						>
							{entry.definition}
						</Text>
					) : null}
					{entry.example ? (
						<Text
							className="mt-3 text-center text-[14px] text-ink-faint italic leading-5"
							numberOfLines={3}
						>
							“{entry.example}”
						</Text>
					) : null}
				</View>
			)}
		</Animated.View>
	);
}

function SwipeStamp({
	label,
	color,
	side,
	style,
}: {
	label: string;
	color: string;
	side: "left" | "right";
	style: ReturnType<typeof useAnimatedStyle>;
}) {
	return (
		<Animated.View
			pointerEvents="none"
			className={`absolute top-14 rounded-xl border-[3px] px-3 py-1 ${side === "left" ? "left-6" : "right-6"}`}
			style={[
				{
					borderColor: color,
					transform: [{ rotate: side === "left" ? "-12deg" : "12deg" }],
				},
				style,
			]}
		>
			<Text
				className="font-extrabold text-[20px] uppercase tracking-wider"
				style={{ color }}
			>
				{label}
			</Text>
		</Animated.View>
	);
}

/**
 * Mount with `key={entry.id}` so each card starts from fresh animation state.
 * `hasNext` renders the following card peeking from behind and scales it up as
 * this one is swiped away.
 */
export function Flashcard({
	entry,
	hasNext,
	onAnswer,
	ref,
}: {
	entry: VocabularyEntry;
	hasNext: boolean;
	onAnswer: (known: boolean) => void;
	ref?: Ref<FlashcardHandle>;
}) {
	const colors = useThemeColors();
	const reduceMotion = useReducedMotion();
	const { width } = useWindowDimensions();
	const [isFlipped, setIsFlipped] = useState(false);

	const translateX = useSharedValue(0);
	const translateY = useSharedValue(0);
	const flip = useSharedValue(0);
	const isLeaving = useSharedValue(false);

	const toggleFlip = () => {
		const next = flip.value < 0.5;
		setIsFlipped(next);
		flip.value = withTiming(next ? 1 : 0, {
			duration: reduceMotion ? 0 : FLIP_MS,
			easing: Easing.out(Easing.cubic),
		});
	};

	const answer = (known: boolean) => {
		if (isLeaving.value) return;
		isLeaving.value = true;
		if (reduceMotion) {
			onAnswer(known);
			return;
		}
		translateY.value = withTiming(-24, { duration: FLY_OUT_MS });
		translateX.value = withTiming(
			(known ? 1 : -1) * width * 1.4,
			{ duration: FLY_OUT_MS, easing: Easing.in(Easing.quad) },
			(finished) => {
				if (finished) scheduleOnRN(onAnswer, known);
			},
		);
	};

	useImperativeHandle(ref, () => ({ answer, flip: toggleFlip }));

	const pan = usePanGesture({
		activeOffsetX: [-12, 12],
		onUpdate: (event) => {
			"worklet";
			if (isLeaving.value) return;
			translateX.value = event.translationX;
			translateY.value = event.translationY * 0.25;
		},
		onDeactivate: (event) => {
			"worklet";
			if (isLeaving.value) return;
			const passed =
				Math.abs(event.translationX) > width * 0.28 ||
				Math.abs(event.velocityX) > SWIPE_VELOCITY;
			if (!passed) {
				translateX.value = withSpring(0, { damping: 18, stiffness: 220 });
				translateY.value = withSpring(0, { damping: 18, stiffness: 220 });
				return;
			}
			const known = event.translationX > 0;
			isLeaving.value = true;
			translateX.value = withTiming(
				(known ? 1 : -1) * width * 1.4,
				{ duration: FLY_OUT_MS - 40 },
				(finished) => {
					if (finished) scheduleOnRN(onAnswer, known);
				},
			);
		},
	});

	const tap = useTapGesture({
		runOnJS: true,
		onActivate: () => toggleFlip(),
	});

	const gesture = useCompetingGestures(pan, tap);

	const cardStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: translateX.value },
			{ translateY: translateY.value },
			{
				rotate: `${interpolate(translateX.value, [-width, 0, width], [-14, 0, 14])}deg`,
			},
		],
	}));

	const nextStyle = useAnimatedStyle(() => {
		const progress = interpolate(
			Math.abs(translateX.value),
			[0, width * 0.5],
			[0, 1],
			Extrapolation.CLAMP,
		);
		return {
			transform: [
				{ translateY: interpolate(progress, [0, 1], [16, 0]) },
				{ scale: interpolate(progress, [0, 1], [0.94, 1]) },
			],
		};
	});

	const knowStampStyle = useAnimatedStyle(() => ({
		opacity: interpolate(
			translateX.value,
			[16, 96],
			[0, 1],
			Extrapolation.CLAMP,
		),
	}));
	const learningStampStyle = useAnimatedStyle(() => ({
		opacity: interpolate(
			translateX.value,
			[-96, -16],
			[1, 0],
			Extrapolation.CLAMP,
		),
	}));

	const accessibilityLabel = isFlipped
		? [entry.title, entry.translation, entry.definition]
				.filter(Boolean)
				.join(". ")
		: entry.title;

	return (
		<View className="flex-1">
			{hasNext ? (
				<Animated.View
					className="absolute inset-0 rounded-[32px] border border-line bg-surface"
					style={[{ opacity: 0.7 }, nextStyle]}
				/>
			) : null}
			<GestureDetector gesture={gesture}>
				<Animated.View
					className="flex-1"
					style={[liftedShadow, cardStyle]}
					accessible
					accessibilityRole="button"
					accessibilityLabel={accessibilityLabel}
					accessibilityHint={
						isFlipped
							? "Double tap to see the front"
							: "Double tap to reveal the answer"
					}
					onAccessibilityTap={toggleFlip}
				>
					<CardFace entry={entry} side="front" flip={flip} />
					<CardFace entry={entry} side="back" flip={flip} />
					<SwipeStamp
						label="Know it"
						color={colors.success}
						side="left"
						style={knowStampStyle}
					/>
					<SwipeStamp
						label="Again"
						color={COLORS.flame}
						side="right"
						style={learningStampStyle}
					/>
				</Animated.View>
			</GestureDetector>
		</View>
	);
}
