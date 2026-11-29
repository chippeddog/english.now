import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Bar } from "@/components/ui/panel";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS, useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";
import {
	Flashcard,
	type FlashcardHandle,
} from "@/screens/vocabulary/components/flashcard";
import { StudyResults } from "@/screens/vocabulary/components/study-results";
import {
	buildStudyQueue,
	invalidateVocabulary,
	STUDY_SESSION_SIZE,
	useVocabulary,
	type VocabularyEntry,
} from "@/screens/vocabulary/use-vocabulary";

type IconName = ComponentProps<typeof Ionicons>["name"];

const KNOWN_QUALITY = 4;
const AGAIN_QUALITY = 1;
const MAX_PRACTICE_SECONDS = 4 * 60 * 60;

function RoundAction({
	icon,
	label,
	color,
	size,
	onPress,
}: {
	icon: IconName;
	label: string;
	color: string;
	size: number;
	onPress: () => void;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
			className="items-center gap-2"
		>
			{({ pressed }) => (
				<>
					<View
						className="items-center justify-center rounded-full border border-line bg-surface"
						style={{
							width: size,
							height: size,
							transform: [{ scale: pressed ? 0.92 : 1 }],
						}}
					>
						<Ionicons name={icon} size={size * 0.42} color={color} />
					</View>
					<Text className="font-medium text-[13px] text-ink-muted">
						{label}
					</Text>
				</>
			)}
		</Pressable>
	);
}

function CenteredMessage({
	icon,
	title,
	message,
	children,
}: {
	icon: IconName;
	title: string;
	message: string;
	children?: ReactNode;
}) {
	const colors = useThemeColors();

	return (
		<View className="flex-1 items-center justify-center px-8">
			<View className="mb-4 size-16 items-center justify-center rounded-full bg-subtle">
				<Ionicons name={icon} size={28} color={colors.inkMuted} />
			</View>
			<Text className="text-center font-bold text-[22px] text-ink tracking-tight">
				{title}
			</Text>
			<Text className="mt-1.5 mb-8 text-center text-base text-ink-muted">
				{message}
			</Text>
			<View className="w-full gap-3">{children}</View>
		</View>
	);
}

export function StudySession() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const vocabulary = useVocabulary();
	const accessQuery = useQuery(trpc.vocabulary.getAccess.queryOptions());

	const [queue, setQueue] = useState<VocabularyEntry[] | null>(null);
	const [index, setIndex] = useState(0);
	const [results, setResults] = useState({ known: 0, again: 0 });
	const [isFinished, setIsFinished] = useState(false);
	const [limitReached, setLimitReached] = useState(false);

	const cardRef = useRef<FlashcardHandle>(null);
	const startedAt = useRef(Date.now());
	const hasRecorded = useRef(false);

	const recordPracticeTime = useMutation(
		trpc.practice.recordPracticeTime.mutationOptions({}),
	);
	const onReviewError = (error: { message: string }) => {
		if (error.message.includes("FREE_VOCAB_REVIEW_LIMIT_REACHED")) {
			setLimitReached(true);
			setIsFinished(true);
			wrapUp();
		}
	};
	const reviewWord = useMutation(
		trpc.vocabulary.reviewWord.mutationOptions({ onError: onReviewError }),
	);
	const reviewPhrase = useMutation(
		trpc.vocabulary.reviewPhrase.mutationOptions({ onError: onReviewError }),
	);

	const isReady = !vocabulary.isLoading && !accessQuery.isLoading;

	// Snapshot the queue once so cards don't reshuffle as reviews land.
	useEffect(() => {
		if (queue !== null || !isReady) return;
		const access = accessQuery.data;
		const remaining =
			access && !access.isPro && access.reviews.remaining != null
				? access.reviews.remaining
				: STUDY_SESSION_SIZE;
		const limit = Math.min(STUDY_SESSION_SIZE, remaining);
		setQueue(buildStudyQueue(vocabulary.all, limit));
		if (limit === 0) setLimitReached(true);
	}, [queue, isReady, accessQuery.data, vocabulary.all]);

	const reviewedCount = results.known + results.again;

	function wrapUp(reviewed = reviewedCount) {
		if (hasRecorded.current || reviewed === 0) return;
		hasRecorded.current = true;
		const seconds = Math.round((Date.now() - startedAt.current) / 1000);
		recordPracticeTime.mutate({
			activityType: "vocabulary",
			durationSeconds: Math.min(seconds, MAX_PRACTICE_SECONDS),
		});
		void invalidateVocabulary();
	}

	const close = () => {
		wrapUp();
		router.back();
	};

	const handleAnswer = (known: boolean) => {
		const card = queue?.[index];
		if (!card || isFinished) return;

		const quality = known ? KNOWN_QUALITY : AGAIN_QUALITY;
		if (card.kind === "word") {
			reviewWord.mutate({ userWordId: card.id, quality });
		} else {
			reviewPhrase.mutate({ userPhraseId: card.id, quality });
		}

		setResults((prev) => ({
			known: prev.known + (known ? 1 : 0),
			again: prev.again + (known ? 0 : 1),
		}));
		if (index + 1 >= (queue?.length ?? 0)) {
			setIsFinished(true);
			wrapUp(reviewedCount + 1);
		} else {
			setIndex(index + 1);
		}
	};

	const total = queue?.length ?? 0;
	const card = queue?.[index];
	const progress = total > 0 ? (reviewedCount / total) * 100 : 0;

	let body: ReactNode;
	if (queue === null) {
		body = (
			<View className="flex-1 items-center justify-center">
				<ActivityIndicator color={colors.inkMuted} />
			</View>
		);
	} else if (isFinished) {
		body = (
			<StudyResults
				known={results.known}
				again={results.again}
				limitReached={limitReached}
				onDone={close}
				onUpgrade={() => openOnWeb("/pricing")}
			/>
		);
	} else if (limitReached) {
		body = (
			<CenteredMessage
				icon="lock-closed-outline"
				title="Daily limit reached"
				message="You've used today's free reviews. Come back tomorrow or go Pro for unlimited reviews."
			>
				<Button
					label="See Pro"
					variant="brand"
					size="lg"
					onPress={() => openOnWeb("/pricing")}
				/>
				<Button label="Close" variant="soft" size="lg" onPress={close} />
			</CenteredMessage>
		);
	} else if (!card) {
		body = (
			<CenteredMessage
				icon="checkmark-done"
				title="Nothing to review"
				message="You're all caught up. New cards show up as their review time comes."
			>
				<Button label="Close" size="lg" onPress={close} />
			</CenteredMessage>
		);
	} else {
		body = (
			<>
				<View className="flex-1 px-5 pt-6 pb-8">
					<Flashcard
						key={`${card.kind}-${card.id}`}
						ref={cardRef}
						entry={card}
						hasNext={index + 1 < total}
						onAnswer={handleAnswer}
					/>
				</View>
				<View className="flex-row items-start justify-center gap-8 px-6">
					<RoundAction
						icon="close"
						label="Again"
						color={COLORS.flame}
						size={68}
						onPress={() => cardRef.current?.answer(false)}
					/>
					<View className="pt-2">
						<RoundAction
							icon="sync"
							label="Flip"
							color={colors.inkMuted}
							size={52}
							onPress={() => cardRef.current?.flip()}
						/>
					</View>
					<RoundAction
						icon="checkmark"
						label="Know it"
						color={colors.success}
						size={68}
						onPress={() => cardRef.current?.answer(true)}
					/>
				</View>
			</>
		);
	}

	return (
		<View
			className="flex-1 bg-canvas"
			style={{
				paddingTop: insets.top + 8,
				paddingBottom: Math.max(insets.bottom, 16) + 8,
			}}
		>
			<View className="flex-row items-center gap-3 px-4">
				<IconButton icon="close" label="Close study session" onPress={close} />
				{total > 0 && !isFinished ? (
					<>
						<Bar
							value={progress}
							className="h-2 flex-1"
							fillClassName="bg-accent"
						/>
						<Text
							className="min-w-11 text-right font-semibold text-[15px] text-ink-muted"
							style={{ fontVariant: ["tabular-nums"] }}
						>
							{Math.min(index + 1, total)}/{total}
						</Text>
					</>
				) : null}
			</View>
			{body}
		</View>
	);
}
