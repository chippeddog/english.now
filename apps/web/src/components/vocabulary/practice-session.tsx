import {
	buildVocabularyDrill,
	gradeVocabularyAnswer,
	type PracticeMode,
	type VocabularyAttempt,
	writtenDrill,
} from "@english.now/api/services/vocabulary-drills";
import { useTranslation } from "@english.now/i18n";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isTRPCClientError } from "@trpc/client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import {
	CheckIcon,
	RotateCcwIcon,
	VolumeIcon,
	VolumeOffIcon,
	XIcon,
} from "@/components/ui/icons";
import { usePracticeTimer } from "@/hooks/use-practice-timer";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { type ClipControls, ListenButton } from "./card-example";
import DrillQuestion from "./drill-question";
import LearningCard, { CardAnswer, getCardClip } from "./learning-card";
import { type FlashcardItem, itemToFlashcard, type VocabItem } from "./types";
import { useVocabularyAudio } from "./use-vocabulary-audio";

const AUTO_PLAY_KEY = "vocab.autoPlayAudio";

type ReviewedEntry = VocabularyAttempt & {
	index: number;
	card: FlashcardItem;
	correct: boolean;
	expected: string;
};
// Keep the exercise the learner actually answered, including a switch from
// listening or speaking to typing. A retry should test that same skill.
export type PracticeCard = FlashcardItem & { repeatMode?: PracticeMode };
type Restart = (cards: PracticeCard[]) => void;

function NextReview({ card }: { card: FlashcardItem }) {
	const { t } = useTranslation("app");
	const { lastReviewedAt, nextReviewAt } = card;
	if (!lastReviewedAt || !nextReviewAt) return null;
	const hours = Math.round(
		(Date.parse(nextReviewAt) - Date.parse(lastReviewedAt)) / 3_600_000,
	);
	return (
		<p className="text-center text-slate-ink text-sm">
			{hours < 24
				? t("vocabulary.session.nextHours", { count: hours })
				: t("vocabulary.session.nextDays", { count: hours / 24 })}
		</p>
	);
}

function Results({
	reviewed,
	practiceOnly,
	skipped,
	audio,
	onClose,
	onRestart,
}: {
	reviewed: ReviewedEntry[];
	practiceOnly: boolean;
	skipped: number;
	audio: ClipControls;
	onClose: () => void;
	onRestart: Restart;
}) {
	const { t } = useTranslation("app");
	const missed = reviewed.filter(({ correct }) => !correct);
	const replay = missed.length ? missed : reviewed;
	return (
		<div className="mx-auto my-auto w-full max-w-lg px-4 pt-6 pb-12">
			<div className="text-center" aria-live="polite">
				<div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-50">
					<CheckIcon className="size-8 text-emerald-700" strokeWidth={2.5} />
				</div>
				<h2 className="font-geist-serif text-3xl text-[#172033] leading-tight tracking-[-0.03em] sm:text-4xl">
					{t("vocabulary.session.completeTitle")}
				</h2>
				<p className="mt-2 text-[#5B6478] text-sm">
					{t("vocabulary.session.completeSubtitle", { count: reviewed.length })}{" "}
					{practiceOnly
						? t("vocabulary.session.practiceOnly")
						: missed.length
							? t("vocabulary.session.missedNote")
							: skipped === 0
								? t("vocabulary.session.perfectNote")
								: null}
					{skipped > 0 && (
						<> {t("vocabulary.session.skipped", { count: skipped })}</>
					)}
				</p>
			</div>
			<Panel className="mt-6 overflow-hidden">
				<div className="grid grid-cols-2 divide-x divide-[rgba(23,32,51,0.08)] text-center">
					<div className="p-4">
						<p className="font-semibold text-2xl text-emerald-700 tabular-nums">
							{reviewed.length - missed.length}
						</p>
						<p className="text-[#5B6478] text-sm">
							{t("vocabulary.session.correct")}
						</p>
					</div>
					<div className="p-4">
						<p className="font-semibold text-2xl text-[#9A4506] tabular-nums">
							{missed.length}
						</p>
						<p className="text-[#5B6478] text-sm">
							{t("vocabulary.session.needsWork")}
						</p>
					</div>
				</div>
				<ul
					aria-label={t("vocabulary.session.reviewedList")}
					className="max-h-[36dvh] divide-y divide-[rgba(23,32,51,0.06)] overflow-y-auto border-[rgba(23,32,51,0.08)] border-t sm:max-h-[40dvh]"
				>
					{reviewed.map(({ card, correct, usedHint }) => {
						return (
							<li key={card.id} className="flex items-start gap-3 px-4 py-2.5">
								<ListenButton
									audio={audio}
									clip={{
										id: card.id,
										text: card.headword,
										audioUrl: card.audioUrl,
									}}
									className="size-10"
								/>
								<div className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">
									<p
										lang="en"
										dir="ltr"
										className="font-semibold text-[#172033]"
									>
										{card.headword}
									</p>
									<p dir="auto" className="text-[#5B6478]">
										{card.translation || card.definition}
									</p>
								</div>
								<span
									className={cn(
										"max-w-[35%] py-2.5 text-end font-medium text-sm",
										correct ? "text-emerald-700" : "text-[#9A4506]",
									)}
								>
									{t(
										correct
											? usedHint
												? "vocabulary.session.hinted"
												: "vocabulary.session.correct"
											: "vocabulary.session.missed",
									)}
								</span>
							</li>
						);
					})}
				</ul>
			</Panel>
			<div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
				<Button
					type="button"
					variant="outline"
					onClick={onClose}
					className="h-12 cursor-pointer rounded-xl border-[rgba(23,32,51,0.14)] text-[#172033] sm:flex-1"
				>
					{t("vocabulary.session.done")}
				</Button>
				{replay.length > 0 ? (
					<Button
						type="button"
						variant="cobalt"
						onClick={() =>
							onRestart(
								replay.map(({ card, drill }) => ({
									...card,
									repeatMode: drill === "dictation" ? "listen" : drill,
								})),
							)
						}
						className="h-12 rounded-xl sm:flex-1"
					>
						<RotateCcwIcon className="size-4" />
						{missed.length
							? t("vocabulary.session.reviewMissed", {
									count: replay.length,
								})
							: t("vocabulary.session.practiceAgainCount", {
									count: replay.length,
								})}
					</Button>
				) : null}
			</div>
		</div>
	);
}

export default function PracticeSession({
	cards,
	items,
	mode,
	practiceOnly,
	onClose,
	onRestart,
	onComplete,
}: {
	cards: PracticeCard[];
	items: VocabItem[];
	mode: PracticeMode;
	practiceOnly: boolean;
	onClose: () => void;
	onRestart: Restart;
	onComplete: (correct: number, answered: number) => void;
}) {
	const trpc = useTRPC();
	const { t } = useTranslation("app");
	const queryClient = useQueryClient();
	const reduceMotion = useReducedMotion();
	const { getElapsedSeconds } = usePracticeTimer();
	const audio = useVocabularyAudio();
	const stage = useRef<HTMLDivElement>(null);
	const nextButton = useRef<HTMLButtonElement>(null);
	const saving = useRef(false);
	const [failed, setFailed] = useState<VocabularyAttempt | null>(null);
	const [index, setIndex] = useState(0);
	const [reviewed, setReviewed] = useState<ReviewedEntry[]>([]);
	const [silent, setSilent] = useState(false);
	// Freeze the questions and choice order for the life of this session.
	const [drills] = useState(() => {
		const library = items.map(itemToFlashcard);
		return cards.map((card, i) =>
			buildVocabularyDrill(card, card.repeatMode ?? mode, i, library),
		);
	});
	const [autoPlay, setAutoPlay] = useState(() => {
		try {
			return localStorage.getItem(AUTO_PLAY_KEY) === "1";
		} catch {
			return false;
		}
	});
	function toggleAutoPlay() {
		setSilent(false);
		setAutoPlay(!autoPlay);
		try {
			localStorage.setItem(AUTO_PLAY_KEY, autoPlay ? "0" : "1");
		} catch {
			/* Local storage may be disabled. The session setting still applies. */
		}
	}
	const submit = useMutation(
		trpc.vocabulary.submitAnswer.mutationOptions({
			retry: false,
			networkMode: "always",
			gcTime: 0,
		}),
	);
	const recordTime = useMutation(
		trpc.practice.recordPracticeTime.mutationOptions(),
	);
	const card = cards[index];
	const drill = drills[index];
	const last = reviewed.at(-1);
	const feedback = last?.index === index ? last : null;
	const position = index + 1;
	const hasNext = position < cards.length;

	useEffect(() => {
		if (feedback) nextButton.current?.focus({ preventScroll: true });
		else if (!card) stage.current?.focus({ preventScroll: true });
	}, [feedback, card]);

	function finish() {
		recordTime.mutate({
			activityType: "vocabulary",
			durationSeconds: Math.min(4 * 60 * 60, getElapsedSeconds()),
		});
		if (!practiceOnly)
			void queryClient.invalidateQueries({
				queryKey: trpc.vocabulary.pathKey(),
			});
	}

	function close() {
		if (saving.current) return;
		audio.stop();
		if (card && reviewed.length) finish();
		onClose();
	}

	function next() {
		audio.stop();
		stage.current?.scrollTo({ top: 0 });
		if (!hasNext) {
			if (reviewed.length) finish();
			onComplete(
				reviewed.filter((entry) => entry.correct).length,
				reviewed.length,
			);
		}
		setIndex(index + 1);
	}

	async function check(attempt: VocabularyAttempt) {
		if (!card || feedback || saving.current) return;
		saving.current = true;
		audio.stop();
		setFailed(null);
		try {
			// Caught-up sessions and immediate retries keep the original schedule.
			let entry: ReviewedEntry;
			if (practiceOnly) {
				const result = gradeVocabularyAnswer(card, attempt);
				if (!result) throw new Error("VOCABULARY_REVIEW_CHANGED");
				entry = { index, card, ...attempt, ...result };
			} else {
				const { correct, expected, mastery, ...schedule } =
					await submit.mutateAsync({
						kind: card.type,
						id: card.id,
						expectedLastReviewedAt: card.lastReviewedAt,
						expectedExample:
							attempt.drill === "cloze"
								? (card.example ?? undefined)
								: undefined,
						...attempt,
					});
				entry = {
					index,
					...attempt,
					correct,
					expected,
					card: { ...card, ...schedule, currentMastery: mastery, isDue: false },
				};
			}
			setReviewed([...reviewed, entry]);
			stage.current?.scrollTo({ top: 0 });
			if (autoPlay && !silent) void audio.play(getCardClip(card));
		} catch (error) {
			if (
				(error instanceof Error &&
					error.message === "VOCABULARY_REVIEW_CHANGED") ||
				(isTRPCClientError(error) && error.data?.code === "NOT_FOUND")
			) {
				if (reviewed.length) finish();
				else
					void queryClient.invalidateQueries({
						queryKey: trpc.vocabulary.pathKey(),
					});
				toast.info(t("vocabulary.session.reviewChanged"));
				onClose();
			} else setFailed(attempt);
		} finally {
			saving.current = false;
		}
	}

	return (
		<Dialog.Root
			open
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-[#FAFBFD]" />
				<Dialog.Content
					aria-describedby={undefined}
					onOpenAutoFocus={(e) => {
						e.preventDefault();
						if (!stage.current?.contains(document.activeElement))
							stage.current?.focus();
					}}
					onKeyDown={(event) => {
						if (
							event.nativeEvent.isComposing ||
							event.altKey ||
							event.metaKey ||
							event.ctrlKey ||
							event.defaultPrevented
						)
							return;
						if (event.repeat && (event.key === "Enter" || event.key === " ")) {
							if (!(event.target instanceof HTMLInputElement))
								event.preventDefault();
							return;
						}
						if (feedback && event.key.toLowerCase() === "r" && !event.repeat)
							void audio.play(getCardClip(feedback.card));
					}}
					className="fixed inset-0 z-50 flex flex-col bg-[#FAFBFD] pt-[env(safe-area-inset-top)] text-[#172033] outline-none"
				>
					<Dialog.Title className="sr-only">
						{t("vocabulary.deck.ariaLabel")}
					</Dialog.Title>
					<header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-3 pb-2 sm:gap-4 sm:pt-5">
						<button
							type="button"
							onClick={close}
							disabled={submit.isPending}
							aria-label={t("vocabulary.session.close")}
							className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none hover:bg-[rgba(23,32,51,0.06)] focus-visible:ring-2 focus-visible:ring-[#0062CC] disabled:opacity-50"
						>
							<XIcon className="size-5" />
						</button>
						{card ? (
							<>
								<div
									role="progressbar"
									aria-label={t("vocabulary.deck.ariaLabel")}
									aria-valuemin={0}
									aria-valuemax={cards.length}
									aria-valuenow={position}
									className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]"
								>
									<div
										className="h-full rounded-full bg-[#1D92FB] motion-safe:transition-[width]"
										style={{ width: `${(position / cards.length) * 100}%` }}
									/>
								</div>
								<span
									className="shrink-0 font-semibold text-[#5B6478] text-sm tabular-nums"
									dir="ltr"
								>
									{position} / {cards.length}
								</span>
								<button
									type="button"
									onClick={toggleAutoPlay}
									aria-pressed={autoPlay}
									aria-label={t("vocabulary.session.autoPlay")}
									title={t("vocabulary.session.autoPlay")}
									className={cn(
										"inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 font-medium text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#0062CC]",
										autoPlay
											? "border-[#28A4FE]/30 bg-[#EEF7FF] text-[#0062CC]"
											: "border-[rgba(23,32,51,0.1)] bg-white text-[#5B6478] hover:bg-[#F5F7FA]",
									)}
								>
									{autoPlay ? (
										<VolumeIcon className="size-4" />
									) : (
										<VolumeOffIcon className="size-4" />
									)}
									<span className="hidden sm:inline">
										{t("vocabulary.session.autoPlayShort")}
									</span>
								</button>
							</>
						) : null}
					</header>
					<div
						ref={stage}
						tabIndex={-1}
						className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain outline-none"
					>
						{card && drill ? (
							<div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-10">
								{practiceOnly && (
									<p className="mb-3 text-center text-slate-ink text-sm">
										{t("vocabulary.session.practiceOnly")}
									</p>
								)}
								<motion.div
									key={card.id}
									initial={reduceMotion ? false : { opacity: 0.7, y: 5 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.14 }}
								>
									{feedback ? (
										<>
											<LearningCard card={feedback.card} hasNext={hasNext}>
												<CardAnswer
													card={card}
													audio={audio}
													feedback={feedback}
												/>
											</LearningCard>
											<div className="mt-6 flex flex-col items-center gap-3">
												{!practiceOnly && <NextReview card={feedback.card} />}
												<Button
													ref={nextButton}
													variant="cobalt"
													onClick={next}
													className="h-13 w-full max-w-sm rounded-2xl text-base"
												>
													{hasNext
														? t("vocabulary.session.continue")
														: t("vocabulary.session.seeResults")}
													<kbd
														aria-hidden
														className="ms-1 hidden rounded-md border border-white/45 px-1.5 py-0.5 font-sans text-xs sm:inline"
													>
														Enter
													</kbd>
												</Button>
											</div>
										</>
									) : (
										<DrillQuestion
											card={card}
											initial={
												silent &&
												(drill.kind === "listen" || drill.kind === "dictation")
													? (writtenDrill(card, "recall") ?? drill)
													: drill
											}
											hasNext={hasNext}
											audio={audio}
											pending={submit.isPending}
											failed={failed}
											onSubmit={check}
											onMute={() => {
												setSilent(true);
												setAutoPlay(false);
											}}
											onSkip={next}
										/>
									)}
								</motion.div>
							</div>
						) : (
							<Results
								reviewed={reviewed}
								practiceOnly={practiceOnly}
								skipped={cards.length - reviewed.length}
								audio={audio}
								onClose={close}
								onRestart={onRestart}
							/>
						)}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
