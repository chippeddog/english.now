import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	Check,
	Eye,
	Lightbulb,
	Loader2,
	RotateCcw,
	Square,
	Volume2,
	VolumeX,
	X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { usePracticeTimer } from "@/hooks/use-practice-timer";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import {
	type FlashcardItem,
	maskTargetInSentence,
	type PracticeDirection,
	previewSm2NextInterval,
	splitHighlightTarget,
} from "./types";
import { useVocabularyAudio } from "./use-vocabulary-audio";

export type { FlashcardItem };

type ReviewGrade = {
	id: "again" | "hard" | "good" | "easy";
	quality: 1 | 3 | 4 | 5;
	shortcut: string;
	tone: string;
};

const REVIEW_GRADES: readonly ReviewGrade[] = [
	{
		id: "again",
		quality: 1,
		shortcut: "1",
		tone: "border-[rgba(23,32,51,0.1)] bg-white text-[#172033] hover:border-rose-300 hover:bg-rose-50/70 hover:text-rose-700",
	},
	{
		id: "hard",
		quality: 3,
		shortcut: "2",
		tone: "border-[rgba(23,32,51,0.1)] bg-white text-[#172033] hover:border-amber-300 hover:bg-[#FFF7E6] hover:text-[#9A4506]",
	},
	{
		id: "good",
		quality: 4,
		shortcut: "3",
		tone: "border-[#28A4FE]/45 bg-[#EEF7FF] text-[#0062CC] hover:border-[#28A4FE] hover:bg-[#E1F1FF]",
	},
	{
		id: "easy",
		quality: 5,
		shortcut: "4",
		tone: "border-[rgba(23,32,51,0.1)] bg-white text-[#172033] hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700",
	},
];

const AUTO_PLAY_KEY = "vocab.autoPlayAudio";

interface ReviewedEntry {
	card: FlashcardItem;
	quality: number;
	gradeId: ReviewGrade["id"];
}

export default function PracticeSession({
	cards,
	direction = "recall",
	onClose,
	onRestart,
	onReviewMissed,
	onComplete,
	onLimitReached,
}: {
	cards: FlashcardItem[];
	direction?: PracticeDirection;
	onClose: () => void;
	onRestart: () => void;
	onReviewMissed?: (missedCards: FlashcardItem[]) => void;
	onComplete?: () => void;
	onLimitReached?: () => void;
}) {
	const trpc = useTRPC();
	const { t } = useTranslation("app");
	const queryClient = useQueryClient();
	const reduceMotion = useReducedMotion();
	const { getElapsedSeconds } = usePracticeTimer();
	const { activeId, loadingId, play, stop } = useVocabularyAudio();

	const [currentIndex, setCurrentIndex] = useState(0);
	const [flipped, setFlipped] = useState(false);
	const [showHint, setShowHint] = useState(false);
	const [reviewed, setReviewed] = useState<ReviewedEntry[]>([]);
	const [phase, setPhase] = useState<"session" | "results">("session");
	const [autoPlay, setAutoPlay] = useState(false);

	useEffect(() => {
		if (typeof localStorage === "undefined") return;
		setAutoPlay(localStorage.getItem(AUTO_PLAY_KEY) === "1");
	}, []);

	const toggleAutoPlay = () => {
		setAutoPlay((prev) => {
			const next = !prev;
			if (typeof localStorage !== "undefined") {
				localStorage.setItem(AUTO_PLAY_KEY, next ? "1" : "0");
			}
			return next;
		});
	};

	const handleReviewError = useCallback(
		(error: { message: string }) => {
			if (error.message.includes("FREE_VOCAB_REVIEW_LIMIT_REACHED")) {
				toast.error(t("vocabulary.session.reviewLimitToast"));
				onLimitReached?.();
			}
		},
		[onLimitReached, t],
	);

	const reviewWord = useMutation(
		trpc.vocabulary.reviewWord.mutationOptions({
			onError: handleReviewError,
		}),
	);
	const reviewPhrase = useMutation(
		trpc.vocabulary.reviewPhrase.mutationOptions({
			onError: handleReviewError,
		}),
	);
	const recordPracticeTime = useMutation(
		trpc.practice.recordPracticeTime.mutationOptions({}),
	);

	const currentCard = cards[currentIndex];
	const progressPercent =
		cards.length > 0
			? ((currentIndex + (flipped ? 0.5 : 0)) / cards.length) * 100
			: 0;

	const playCardAudio = useCallback(
		(card: FlashcardItem, clipId?: string) => {
			void play({
				id: clipId ?? `session-${card.id}`,
				text: card.headword,
				audioUrl: card.audioUrl,
			});
		},
		[play],
	);

	const handleFlip = useCallback(() => {
		if (flipped || !currentCard) return;
		setFlipped(true);
		if (autoPlay) {
			playCardAudio(currentCard);
		}
	}, [autoPlay, currentCard, flipped, playCardAudio]);

	const handleRate = useCallback(
		(grade: ReviewGrade) => {
			const card = cards[currentIndex];
			if (!card) return;

			stop();

			setReviewed((prev) => [
				...prev,
				{ card, quality: grade.quality, gradeId: grade.id },
			]);

			if (card.type === "word") {
				reviewWord.mutate({
					userWordId: card.id,
					quality: grade.quality,
				});
			} else {
				reviewPhrase.mutate({
					userPhraseId: card.id,
					quality: grade.quality,
				});
			}

			if (currentIndex + 1 >= cards.length) {
				setPhase("results");
				onComplete?.();
				recordPracticeTime.mutate({
					activityType: "vocabulary",
					durationSeconds: getElapsedSeconds(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getWords.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getPhrases.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getAccess.queryKey(),
				});
			} else {
				setCurrentIndex((i) => i + 1);
				setFlipped(false);
				setShowHint(false);
			}
		},
		[
			cards,
			currentIndex,
			getElapsedSeconds,
			onComplete,
			queryClient,
			recordPracticeTime,
			reviewPhrase,
			reviewWord,
			stop,
			trpc,
		],
	);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;

			if (e.key === "Escape") {
				e.preventDefault();
				stop();
				onClose();
				return;
			}

			if (phase !== "session" || !currentCard) return;

			const targetTag = (e.target as HTMLElement | null)?.tagName;
			const isOnButton = targetTag === "BUTTON";

			if (e.key === " " || (e.key === "Enter" && !isOnButton)) {
				if (!flipped) {
					e.preventDefault();
					handleFlip();
				}
				return;
			}

			const lower = e.key.toLowerCase();
			if (
				lower === "h" &&
				!flipped &&
				direction === "recall" &&
				currentCard.example
			) {
				e.preventDefault();
				setShowHint((prev) => !prev);
				return;
			}

			if (lower === "r" && (flipped || direction === "recognize")) {
				e.preventDefault();
				playCardAudio(currentCard);
				return;
			}

			if (flipped) {
				const rateByIndex = (index: number) => {
					const grade = REVIEW_GRADES[index];
					if (grade) handleRate(grade);
				};
				if (e.key === "1" || e.key === "ArrowLeft") {
					e.preventDefault();
					rateByIndex(0);
				} else if (e.key === "2") {
					e.preventDefault();
					rateByIndex(1);
				} else if (e.key === "3" || e.key === "ArrowRight") {
					e.preventDefault();
					rateByIndex(2);
				} else if (e.key === "4") {
					e.preventDefault();
					rateByIndex(3);
				}
			}
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		currentCard,
		direction,
		flipped,
		handleFlip,
		handleRate,
		onClose,
		phase,
		playCardAudio,
		stop,
	]);

	if (phase === "results") {
		const remembered = reviewed.filter((entry) => entry.quality >= 3);
		const missed = reviewed.filter((entry) => entry.quality < 3);
		const perfect = reviewed.length > 0 && missed.length === 0;

		return (
			<div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FAFBFD]">
				<div className="mx-auto flex w-full max-w-2xl items-center justify-end px-4 pt-4">
					<button
						type="button"
						onClick={() => {
							stop();
							onClose();
						}}
						aria-label={t("vocabulary.session.close")}
						className="flex size-10 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<X className="size-5" />
					</button>
				</div>

				<div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 pt-2 pb-12">
					<div className="text-center">
						<div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-[#ECFDF5] ring-1 ring-[#22C55E]/25">
							<Check
								className="size-8 text-[#16A34A]"
								strokeWidth={2.5}
								aria-hidden="true"
							/>
						</div>
						<h2 className="font-geist-serif font-normal text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em] sm:text-4xl">
							{t("vocabulary.session.completeTitle")}
						</h2>
						<p className="mt-2 text-[#5B6478] text-sm">
							{t("vocabulary.session.completeSubtitle", {
								count: cards.length,
							})}
						</p>
						{perfect ? (
							<p className="mt-2 font-medium text-[#16A34A] text-sm">
								{t("vocabulary.session.perfectNote")}
							</p>
						) : null}
					</div>

					<Panel className="mt-6 grid grid-cols-2 divide-x divide-[rgba(23,32,51,0.08)] overflow-hidden">
						<div className="p-4 text-center">
							<p className="font-semibold text-2xl text-[#16A34A] tabular-nums">
								{remembered.length}
							</p>
							<p className="mt-0.5 text-[#5B6478] text-xs">
								{t("vocabulary.session.remembered")}
							</p>
						</div>
						<div className="p-4 text-center">
							<p
								className={cn(
									"font-semibold text-2xl tabular-nums",
									missed.length > 0 ? "text-[#9A4506]" : "text-[#8892A4]",
								)}
							>
								{missed.length}
							</p>
							<p className="mt-0.5 text-[#5B6478] text-xs">
								{t("vocabulary.session.needsWork")}
							</p>
						</div>
					</Panel>

					{reviewed.length > 0 ? (
						<Panel className="mt-4 overflow-hidden">
							<div className="px-4 py-3">
								<h3 className="font-semibold text-[#172033] text-sm">
									{t("vocabulary.session.reviewedList")}
								</h3>
							</div>
							<ul
								className={cn(
									"max-h-60 divide-y divide-[rgba(23,32,51,0.06)] overflow-y-auto border-t",
									RULE,
								)}
							>
								{reviewed.map(({ card, gradeId }) => {
									const clipId = `result-${card.id}`;
									const playing = activeId === clipId;
									const loading = loadingId === clipId;
									const gradeStyle =
										gradeId === "again"
											? "bg-rose-50 text-rose-700"
											: gradeId === "hard"
												? "bg-[#FFF7E6] text-[#9A4506]"
												: gradeId === "easy"
													? "bg-[#ECFDF5] text-[#15803D]"
													: "bg-[#EEF7FF] text-[#0062CC]";
									const gradeLabelKey =
										gradeId === "again"
											? "vocabulary.session.gradeAgain"
											: gradeId === "hard"
												? "vocabulary.session.gradeHard"
												: gradeId === "easy"
													? "vocabulary.session.gradeEasy"
													: "vocabulary.session.gradeGood";

									return (
										<li
											key={card.id}
											className="flex items-center gap-3 px-4 py-2.5"
										>
											<button
												type="button"
												onClick={() => playCardAudio(card, clipId)}
												aria-label={t("vocabulary.detail.listen", {
													text: card.headword,
												})}
												className={cn(
													"flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
													playing
														? "bg-[#EEF7FF] text-[#0062CC]"
														: "bg-[#F5F7FA] text-[#5B6478] hover:bg-[#EEF7FF] hover:text-[#0062CC]",
												)}
											>
												{loading ? (
													<Loader2 className="size-3.5 motion-safe:animate-spin" />
												) : playing ? (
													<Square className="size-3 fill-current" />
												) : (
													<Volume2 className="size-3.5" />
												)}
											</button>
											<div className="min-w-0 flex-1">
												<p
													lang="en"
													dir="ltr"
													className="truncate font-semibold text-[#172033] text-sm"
												>
													{card.headword}
												</p>
												<p className="truncate text-[#5B6478] text-xs">
													{card.translation ?? card.definition}
												</p>
											</div>
											<span
												className={cn(
													"shrink-0 rounded-md px-2 py-0.5 font-medium text-xs",
													gradeStyle,
												)}
											>
												{t(gradeLabelKey)}
											</span>
										</li>
									);
								})}
							</ul>
						</Panel>
					) : null}

					<div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								stop();
								onClose();
							}}
							className="h-11 flex-1 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
						>
							{t("vocabulary.session.done")}
						</Button>

						{missed.length > 0 && onReviewMissed ? (
							<Button
								type="button"
								variant="gradientBlue"
								onClick={() => {
									stop();
									onReviewMissed(missed.map((entry) => entry.card));
								}}
								className="h-11 flex-1 cursor-pointer rounded-xl font-semibold"
							>
								<RotateCcw className="size-4" />
								{t("vocabulary.session.reviewMissed", {
									count: missed.length,
								})}
							</Button>
						) : (
							<Button
								type="button"
								variant="gradientBlue"
								onClick={() => {
									stop();
									onRestart();
								}}
								className="h-11 flex-1 cursor-pointer rounded-xl font-semibold"
							>
								<RotateCcw className="size-4" />
								{t("vocabulary.session.practiceAgain")}
							</Button>
						)}
					</div>
				</div>
			</div>
		);
	}

	if (!currentCard) return null;

	const cardClipId = `session-${currentCard.id}`;
	const isAudioPlaying = activeId === cardClipId;
	const isAudioLoading = loadingId === cardClipId;

	const meaningText = currentCard.translation ?? currentCard.definition;
	const showSeparateDefinition =
		Boolean(currentCard.definition) && currentCard.definition !== meaningText;

	const maskedHint = currentCard.example
		? maskTargetInSentence(currentCard.example, currentCard.headword)
		: null;
	const exampleSegments = currentCard.example
		? splitHighlightTarget(currentCard.example, currentCard.headword)
		: [];

	const frontText = direction === "recall" ? meaningText : currentCard.headword;

	return (
		<div className="fixed inset-0 z-50 flex flex-col bg-[#FAFBFD]">
			{/* Top progress & controls */}
			<header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-4 pb-2 sm:gap-4">
				<span className="shrink-0 font-semibold text-[#5B6478] text-sm tabular-nums">
					{currentIndex + 1}
					<span className="mx-0.5 text-[#8892A4]">/</span>
					{cards.length}
				</span>

				<div
					role="progressbar"
					aria-label={t("vocabulary.deck.ariaLabel")}
					aria-valuemin={0}
					aria-valuemax={cards.length}
					aria-valuenow={currentIndex + 1}
					className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]"
				>
					<div
						className="h-full rounded-full bg-linear-to-r from-[#28A4FE] to-[#1D92FB] transition-[width] duration-300"
						style={{ width: `${Math.max(4, progressPercent)}%` }}
					/>
				</div>

				<button
					type="button"
					onClick={toggleAutoPlay}
					aria-pressed={autoPlay}
					aria-label={t("vocabulary.session.autoPlay")}
					title={t("vocabulary.session.autoPlay")}
					className={cn(
						"inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 font-medium text-xs outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
						autoPlay
							? "border-[#28A4FE]/30 bg-[#EEF7FF] text-[#0062CC]"
							: "border-[rgba(23,32,51,0.1)] bg-white text-[#5B6478] hover:bg-[#F5F7FA] hover:text-[#172033]",
					)}
				>
					{autoPlay ? (
						<Volume2 className="size-3.5" />
					) : (
						<VolumeX className="size-3.5" />
					)}
					<span className="hidden sm:inline">
						{t("vocabulary.session.autoPlayShort")}
					</span>
				</button>

				<button
					type="button"
					onClick={() => {
						stop();
						onClose();
					}}
					aria-label={t("vocabulary.session.close")}
					className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
				>
					<X className="size-5" />
				</button>
			</header>

			{/* Main card stage */}
			<main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-4">
				<AnimatePresence mode="wait" initial={false}>
					<motion.div
						key={currentCard.id}
						initial={
							reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.99 }
						}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={
							reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }
						}
						transition={
							reduceMotion
								? { duration: 0 }
								: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }
						}
						className="w-full"
					>
						<div className="flex min-h-[320px] w-full flex-col rounded-3xl bg-white p-6 shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)] sm:min-h-[360px] sm:p-8">
							{/* Card meta header */}
							<div className="flex items-center justify-between gap-2">
								<div className="flex flex-wrap items-center gap-1.5">
									<span className="inline-flex h-6 items-center rounded-md bg-[#F5F7FA] px-2 font-medium text-[#5B6478] text-xs">
										{currentCard.partOfSpeech ??
											(currentCard.type === "phrase"
												? t("vocabulary.detail.phraseTag")
												: t("vocabulary.add.typeWord"))}
									</span>
								</div>

								<span
									className={cn(
										"inline-flex h-6 items-center rounded-md px-2 font-medium text-xs",
										currentCard.currentMastery === "new"
											? "bg-[#EEF7FF] text-[#0062CC]"
											: currentCard.isDue
												? "bg-[#FFF7E6] text-[#9A4506]"
												: "bg-[#F5F7FA] text-[#5B6478]",
									)}
								>
									{currentCard.currentMastery === "new"
										? t("vocabulary.mastery.new")
										: currentCard.isDue
											? t("vocabulary.itemRow.dueShort")
											: t(`vocabulary.mastery.${currentCard.currentMastery}`)}
								</span>
							</div>

							{/* Card body */}
							<div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
								{!flipped ? (
									<>
										<button
											type="button"
											onClick={handleFlip}
											className="group flex w-full flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl px-2 py-2 text-center outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
										>
											<span className="mb-3 font-medium text-[#8892A4] text-xs">
												{direction === "recall"
													? t("vocabulary.session.promptRecall")
													: t("vocabulary.session.promptRecognize")}
											</span>
											<span
												lang={direction === "recognize" ? "en" : undefined}
												dir={direction === "recognize" ? "ltr" : undefined}
												className="max-w-[20ch] text-balance font-geist-serif font-normal text-3xl text-[#172033] leading-[1.15] tracking-[-0.025em] sm:text-4xl"
											>
												{frontText}
											</span>
											{direction === "recognize" && currentCard.ipa ? (
												<span
													lang="en"
													dir="ltr"
													className="mt-2 text-[#8892A4] text-sm"
												>
													{currentCard.ipa}
												</span>
											) : null}
										</button>

										{direction === "recognize" ? (
											<button
												type="button"
												onClick={() => playCardAudio(currentCard)}
												aria-label={t("vocabulary.session.replayAudio")}
												className={cn(
													"mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#EEF7FF] px-3.5 font-medium text-[#0062CC] text-xs outline-none transition-colors hover:bg-[#DEEEFF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
													isAudioPlaying && "ring-2 ring-[#28A4FE]/40",
												)}
											>
												{isAudioLoading ? (
													<Loader2 className="size-3.5 motion-safe:animate-spin" />
												) : isAudioPlaying ? (
													<Square className="size-3 fill-current" />
												) : (
													<Volume2 className="size-3.5" />
												)}
												<span>{t("vocabulary.session.replayAudio")}</span>
											</button>
										) : null}

										{direction === "recall" && maskedHint ? (
											<div className="mt-4 flex flex-col items-center">
												{showHint ? (
													<div className="max-w-md rounded-2xl border border-[rgba(23,32,51,0.06)] bg-[#F5F7FA] px-4 py-3 text-center">
														<p
															lang="en"
															dir="ltr"
															className="text-[#5B6478] text-sm leading-relaxed"
														>
															{maskedHint}
														</p>
													</div>
												) : null}
												<button
													type="button"
													onClick={() => setShowHint((prev) => !prev)}
													className="mt-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-medium text-[#5B6478] text-xs outline-none transition-colors hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
												>
													<Lightbulb className="size-3.5" />
													{showHint
														? t("vocabulary.session.hideHint")
														: t("vocabulary.session.showHint")}
												</button>
											</div>
										) : null}
									</>
								) : (
									<div className="flex w-full flex-col items-center">
										{direction === "recall" ? (
											<>
												<p className="mb-3 max-w-[44ch] text-[#8892A4] text-sm">
													{meaningText}
												</p>
												<div className="flex items-center justify-center gap-2.5">
													<p
														lang="en"
														dir="ltr"
														className="max-w-[20ch] text-balance font-geist-serif font-normal text-3xl text-[#172033] leading-[1.15] tracking-[-0.025em] sm:text-4xl"
													>
														{currentCard.headword}
													</p>
													<button
														type="button"
														onClick={() => playCardAudio(currentCard)}
														aria-label={t("vocabulary.session.replayAudio")}
														className={cn(
															"flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC] outline-none transition-colors hover:bg-[#DEEEFF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
															isAudioPlaying && "ring-2 ring-[#28A4FE]/40",
														)}
													>
														{isAudioLoading ? (
															<Loader2 className="size-4 motion-safe:animate-spin" />
														) : isAudioPlaying ? (
															<Square className="size-3.5 fill-current" />
														) : (
															<Volume2 className="size-4" />
														)}
													</button>
												</div>
												{currentCard.ipa ? (
													<p
														lang="en"
														dir="ltr"
														className="mt-1.5 text-[#8892A4] text-sm"
													>
														{currentCard.ipa}
													</p>
												) : null}
											</>
										) : (
											<>
												<div className="mb-3 flex items-center justify-center gap-2">
													<p
														lang="en"
														dir="ltr"
														className="font-semibold text-[#5B6478] text-sm"
													>
														{currentCard.headword}
													</p>
													{currentCard.ipa ? (
														<span
															lang="en"
															dir="ltr"
															className="text-[#8892A4] text-xs"
														>
															{currentCard.ipa}
														</span>
													) : null}
													<button
														type="button"
														onClick={() => playCardAudio(currentCard)}
														aria-label={t("vocabulary.session.replayAudio")}
														className={cn(
															"flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC] outline-none transition-colors hover:bg-[#DEEEFF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
															isAudioPlaying && "ring-2 ring-[#28A4FE]/40",
														)}
													>
														{isAudioLoading ? (
															<Loader2 className="size-3.5 motion-safe:animate-spin" />
														) : isAudioPlaying ? (
															<Square className="size-3 fill-current" />
														) : (
															<Volume2 className="size-3.5" />
														)}
													</button>
												</div>
												<p className="max-w-[20ch] text-balance font-geist-serif font-normal text-3xl text-[#172033] leading-[1.15] tracking-[-0.025em] sm:text-4xl">
													{meaningText}
												</p>
											</>
										)}

										{showSeparateDefinition ? (
											<p
												lang="en"
												dir="ltr"
												className="mt-3 max-w-[46ch] text-[#5B6478] text-sm leading-relaxed"
											>
												{currentCard.definition}
											</p>
										) : null}

										{currentCard.literalTranslation ? (
											<p className="mt-1.5 text-[#8892A4] text-xs">
												{t("vocabulary.detail.literal")}:{" "}
												{currentCard.literalTranslation}
											</p>
										) : null}

										{currentCard.example ? (
											<div className="mt-5 w-full rounded-2xl border border-[rgba(23,32,51,0.06)] bg-[#F5F7FA] px-4 py-3 text-left">
												<p
													lang="en"
													dir="ltr"
													className="border-[#28A4FE]/45 border-l-2 pl-2.5 text-[#172033] text-sm leading-relaxed"
												>
													{exampleSegments.map((segment, index) =>
														segment.highlight ? (
															<strong
																key={`${index}-${segment.text}`}
																className="font-semibold text-[#0062CC]"
															>
																{segment.text}
															</strong>
														) : (
															<span key={`${index}-${segment.text}`}>
																{segment.text}
															</span>
														),
													)}
												</p>
											</div>
										) : null}
									</div>
								)}
							</div>
						</div>
					</motion.div>
				</AnimatePresence>

				{/* Action dock */}
				<div className="mt-6 w-full">
					{!flipped ? (
						<div className="flex flex-col items-center gap-2.5">
							<Button
								type="button"
								variant="gradientBlue"
								onClick={handleFlip}
								className="h-12 w-full cursor-pointer rounded-2xl font-semibold text-base active:scale-[0.985] sm:max-w-xs"
							>
								<Eye className="size-4" />
								{t("vocabulary.session.reveal")}
							</Button>
							<p className="hidden text-[#8892A4] text-xs sm:block">
								{t("vocabulary.session.revealHint")}
							</p>
						</div>
					) : (
						<div className="space-y-2.5">
							<p className="text-center text-[#5B6478] text-xs">
								{t("vocabulary.session.ratePrompt")}
							</p>
							<div className="grid grid-cols-4 gap-2">
								{REVIEW_GRADES.map((grade) => {
									const preview = previewSm2NextInterval(
										currentCard,
										grade.quality,
									);
									const intervalLabel =
										preview.unit === "hours"
											? t("vocabulary.session.intervalHours", {
													count: preview.count,
												})
											: t("vocabulary.session.intervalDays", {
													count: preview.count,
												});
									const labelKey =
										grade.id === "again"
											? "vocabulary.session.gradeAgain"
											: grade.id === "hard"
												? "vocabulary.session.gradeHard"
												: grade.id === "easy"
													? "vocabulary.session.gradeEasy"
													: "vocabulary.session.gradeGood";

									return (
										<button
											key={grade.id}
											type="button"
											onClick={() => handleRate(grade)}
											className={cn(
												"flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border px-2 py-2.5 outline-none transition-all duration-150 focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] active:scale-[0.97]",
												grade.tone,
											)}
										>
											<span className="font-semibold text-sm">
												{t(labelKey)}
											</span>
											<span className="text-xs tabular-nums opacity-75">
												{intervalLabel}
											</span>
										</button>
									);
								})}
							</div>
						</div>
					)}
				</div>
			</main>
		</div>
	);
}
