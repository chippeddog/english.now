import { previewVocabularyInterval } from "@english.now/api/services/sm-2";
import {
	getRecallPrompt,
	VOCABULARY_GRADES,
	type VocabularyGrade,
} from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	Check,
	Eye,
	Loader2,
	RotateCcw,
	Volume2,
	VolumeX,
	X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { usePracticeTimer } from "@/hooks/use-practice-timer";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { type ClipControls, ListenButton } from "./card-example";
import LearningCard, { getCardClip } from "./learning-card";
import {
	type FlashcardItem,
	type PracticeDirection,
	toIsoString,
} from "./types";
import { useVocabularyAudio } from "./use-vocabulary-audio";

const AUTO_PLAY_KEY = "vocab.autoPlayAudio";

const grades = {
	again: {
		key: "gradeAgain",
		tone: "text-[#9A4506]",
		hover: "hover:bg-[#FFF7E6] hover:border-amber-400",
	},
	hard: {
		key: "gradeHard",
		tone: "text-[#5B6478]",
		hover: "hover:bg-[#F5F7FA] hover:border-[#8892A4]",
	},
	good: {
		key: "gradeGood",
		tone: "text-[#0062CC]",
		hover: "hover:bg-[#EEF7FF] hover:border-[#28A4FE]",
	},
	easy: {
		key: "gradeEasy",
		tone: "text-emerald-700",
		hover: "hover:bg-emerald-50 hover:border-emerald-400",
	},
} as const;

type ReviewedEntry = { card: FlashcardItem; grade: VocabularyGrade };
type Restart = (cards: FlashcardItem[]) => void;

function RatingActions({
	card,
	pending,
	failed,
	onRate,
}: {
	card: FlashcardItem;
	pending: VocabularyGrade | null;
	failed: VocabularyGrade | null;
	onRate: (grade: VocabularyGrade) => void;
}) {
	const { t } = useTranslation("app");
	return (
		<>
			{failed ? (
				<div
					role="alert"
					className="flex flex-wrap items-center justify-center gap-x-2 text-center text-sm"
				>
					{t("vocabulary.session.saveError")}
					<button
						type="button"
						onClick={() => onRate(failed)}
						className="min-h-10 cursor-pointer font-medium text-[#0062CC] underline underline-offset-2"
					>
						{t("vocabulary.retry")}
					</button>
				</div>
			) : (
				<p aria-live="polite" className="text-center text-[#5B6478] text-sm">
					{pending
						? t("vocabulary.edit.saving")
						: t("vocabulary.session.ratePrompt")}
				</p>
			)}
			<div className="grid w-full grid-cols-4 gap-1.5 sm:gap-2.5">
				{VOCABULARY_GRADES.map((grade, i) => {
					const { key, tone, hover } = grades[grade.id];
					const label = t(`vocabulary.session.${key}`);
					const { unit, count } = previewVocabularyInterval(
						card,
						grade.quality,
					);
					const interval =
						unit === "hours"
							? t("vocabulary.session.intervalHours", { count })
							: t("vocabulary.session.intervalDays", { count });
					return (
						<button
							key={grade.id}
							type="button"
							aria-label={`${label} ${interval}`}
							aria-keyshortcuts={String(i + 1)}
							onClick={() => onRate(grade)}
							disabled={!!pending}
							className={cn(
								"flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-[rgba(23,32,51,0.14)] bg-white px-1 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#0062CC] disabled:cursor-wait",
								hover,
							)}
						>
							<span
								className={cn(
									"flex items-center justify-center gap-2 font-semibold",
									tone,
								)}
							>
								{label}
								{pending?.id === grade.id ? (
									<Loader2 className="size-3.5 motion-safe:animate-spin" />
								) : (
									<kbd className="hidden size-4.5 items-center justify-center rounded border border-[rgba(23,32,51,0.14)] font-medium font-sans text-[#5B6478] text-[11px] sm:inline-flex">
										{i + 1}
									</kbd>
								)}
							</span>
							<span className="text-[#5B6478] text-xs tabular-nums">
								{interval}
							</span>
						</button>
					);
				})}
			</div>
		</>
	);
}

function Results({
	reviewed,
	audio,
	onClose,
	onRestart,
	remaining,
}: {
	reviewed: ReviewedEntry[];
	audio: ClipControls;
	onClose: () => void;
	onRestart: Restart;
	remaining: number | null;
}) {
	const { t } = useTranslation("app");
	const missed = reviewed.filter(({ grade }) => grade.id === "again");
	const replay = missed.length ? missed : reviewed;
	const available = replay.slice(0, remaining ?? replay.length);
	return (
		<div className="mx-auto my-auto w-full max-w-lg px-4 pt-6 pb-12">
			<div className="text-center" aria-live="polite">
				<div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-50">
					<Check className="size-8 text-emerald-700" strokeWidth={2.5} />
				</div>
				<h2 className="font-geist-serif text-3xl text-[#172033] leading-tight tracking-[-0.03em] sm:text-4xl">
					{t("vocabulary.session.completeTitle")}
				</h2>
				<p className="mt-2 text-[#5B6478] text-sm">
					{t("vocabulary.session.completeSubtitle", { count: reviewed.length })}{" "}
					{missed.length
						? t("vocabulary.session.missedNote")
						: t("vocabulary.session.perfectNote")}
				</p>
			</div>
			<Panel className="mt-6 overflow-hidden">
				<div className="grid grid-cols-2 divide-x divide-[rgba(23,32,51,0.08)] text-center">
					<div className="p-4">
						<p className="font-semibold text-2xl text-emerald-700 tabular-nums">
							{reviewed.length - missed.length}
						</p>
						<p className="text-[#5B6478] text-sm">
							{t("vocabulary.session.remembered")}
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
					{reviewed.map(({ card, grade }) => {
						const { key, tone } = grades[grade.id];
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
									className={cn("shrink-0 py-2.5 font-medium text-sm", tone)}
								>
									{t(`vocabulary.session.${key}`)}
								</span>
							</li>
						);
					})}
				</ul>
			</Panel>
			{!available.length ? (
				<p className="mt-4 text-center text-[#5B6478] text-sm">
					{t("vocabulary.deck.limitReached")}
				</p>
			) : null}
			<div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
				<Button
					type="button"
					variant="outline"
					onClick={onClose}
					className="h-12 cursor-pointer rounded-xl border-[rgba(23,32,51,0.14)] text-[#172033] sm:flex-1"
				>
					{t("vocabulary.session.done")}
				</Button>
				{available.length > 0 ? (
					<Button
						type="button"
						onClick={() => onRestart(available.map(({ card }) => card))}
						className="h-12 cursor-pointer rounded-xl bg-[#0062CC] text-white hover:bg-[#0056B3] sm:flex-1"
					>
						<RotateCcw className="size-4" />
						{missed.length
							? t("vocabulary.session.reviewMissed", {
									count: available.length,
								})
							: t("vocabulary.session.practiceAgainCount", {
									count: available.length,
								})}
					</Button>
				) : null}
			</div>
		</div>
	);
}

export default function PracticeSession({
	cards,
	direction,
	onClose,
	onRestart,
	onComplete,
	onLimitReached,
	reviewsRemaining,
}: {
	cards: FlashcardItem[];
	direction: PracticeDirection;
	onClose: () => void;
	onRestart: Restart;
	onComplete: () => void;
	onLimitReached: () => void;
	reviewsRemaining: number | null;
}) {
	const trpc = useTRPC();
	const { t } = useTranslation("app");
	const queryClient = useQueryClient();
	const reduceMotion = useReducedMotion();
	const { getElapsedSeconds } = usePracticeTimer();
	const audio = useVocabularyAudio();
	const stage = useRef<HTMLDivElement>(null);
	const saving = useRef(false);
	const [pending, setPending] = useState<VocabularyGrade | null>(null);
	const [failed, setFailed] = useState<VocabularyGrade | null>(null);
	const [revealed, setRevealed] = useState(false);
	const [answer, setAnswer] = useState("");
	const [hintOpen, setHintOpen] = useState(false);
	const [reviewed, setReviewed] = useState<ReviewedEntry[]>([]);
	const [autoPlay, setAutoPlay] = useState(() => {
		try {
			return localStorage.getItem(AUTO_PLAY_KEY) === "1";
		} catch {
			return false;
		}
	});
	function toggleAutoPlay() {
		setAutoPlay(!autoPlay);
		try {
			localStorage.setItem(AUTO_PLAY_KEY, autoPlay ? "0" : "1");
		} catch {
			/* Local storage may be disabled. The session setting still applies. */
		}
	}
	const reviewWord = useMutation(
		trpc.vocabulary.reviewWord.mutationOptions({
			retry: false,
			networkMode: "always",
		}),
	);
	const reviewPhrase = useMutation(
		trpc.vocabulary.reviewPhrase.mutationOptions({
			retry: false,
			networkMode: "always",
		}),
	);
	const recordTime = useMutation(
		trpc.practice.recordPracticeTime.mutationOptions(),
	);
	const card = cards[reviewed.length];
	const recallPrompt =
		card && direction === "recall"
			? getRecallPrompt(card.headword, card.translation, card.definition)
			: null;

	function finish() {
		recordTime.mutate({
			activityType: "vocabulary",
			durationSeconds: Math.min(4 * 60 * 60, getElapsedSeconds()),
		});
		void queryClient.invalidateQueries({ queryKey: trpc.vocabulary.pathKey() });
	}

	function close() {
		if (saving.current) return;
		audio.stop();
		if (card && reviewed.length) finish();
		onClose();
	}

	function reveal() {
		if (revealed || !card) return;
		setRevealed(true);
		stage.current?.focus({ preventScroll: true });
		if (autoPlay && !audio.activeId) void audio.play(getCardClip(card));
	}

	async function rate(grade: VocabularyGrade) {
		if (!card || !revealed || saving.current) return;
		saving.current = true;
		audio.stop();
		setFailed(null);
		setPending(grade);
		try {
			const result =
				card.type === "word"
					? await reviewWord.mutateAsync({
							userWordId: card.id,
							quality: grade.quality,
							expectedLastReviewedAt: card.lastReviewedAt,
						})
					: await reviewPhrase.mutateAsync({
							userPhraseId: card.id,
							quality: grade.quality,
							expectedLastReviewedAt: card.lastReviewedAt,
						});
			const updated = {
				...card,
				currentMastery: result.mastery,
				repetition: result.repetition,
				intervalDays: result.intervalDays,
				easeFactor: result.easeFactor,
				lapses: result.lapses,
				lastReviewedAt: toIsoString(result.lastReviewedAt),
				nextReviewAt: toIsoString(result.nextReviewAt),
				isDue: false,
			};
			setReviewed([...reviewed, { card: updated, grade }]);
			setRevealed(false);
			setAnswer("");
			setHintOpen(false);
			stage.current?.scrollTo({ top: 0 });
			stage.current?.focus({ preventScroll: true });
			if (reviewed.length + 1 === cards.length) {
				finish();
				onComplete();
			}
		} catch (error) {
			if (
				error instanceof Error &&
				error.message.includes("FREE_VOCAB_REVIEW_LIMIT_REACHED")
			) {
				if (reviewed.length) finish();
				else
					void queryClient.invalidateQueries({
						queryKey: trpc.vocabulary.getAccess.queryKey(),
					});
				toast.error(t("vocabulary.session.reviewLimitToast"));
				onLimitReached();
			} else if (
				error instanceof Error &&
				error.message.includes("VOCABULARY_REVIEW_CHANGED")
			) {
				if (reviewed.length) finish();
				else
					void queryClient.invalidateQueries({
						queryKey: trpc.vocabulary.pathKey(),
					});
				toast.info(t("vocabulary.session.reviewChanged"));
				onClose();
			} else setFailed(grade);
		} finally {
			saving.current = false;
			setPending(null);
		}
	}

	function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
		if (
			!card ||
			e.metaKey ||
			e.ctrlKey ||
			e.altKey ||
			e.nativeEvent.isComposing ||
			e.defaultPrevented
		)
			return;
		if (e.target instanceof HTMLInputElement) return;
		const key = e.key.toLowerCase();
		if (e.repeat) {
			if (key === " " || key === "enter") e.preventDefault();
			return;
		}
		if (
			!revealed &&
			(key === " " || key === "enter") &&
			!(e.target instanceof HTMLButtonElement)
		) {
			e.preventDefault();
			reveal();
		} else if (key === "h" && !revealed && recallPrompt) {
			setHintOpen((prev) => !prev);
		} else if (key === "r" && (revealed || !recallPrompt) && !saving.current) {
			void audio.play(getCardClip(card));
		} else if (revealed) {
			const index =
				key === "arrowleft" ? 0 : key === "arrowright" ? 2 : Number(key) - 1;
			const grade = VOCABULARY_GRADES[index];
			if (grade) {
				e.preventDefault();
				void rate(grade);
			}
		}
	}

	const position = reviewed.length + 1;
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
						stage.current?.focus();
					}}
					onKeyDown={onKeyDown}
					className="fixed inset-0 z-50 flex flex-col bg-[#FAFBFD] pt-[env(safe-area-inset-top)] text-[#172033] outline-none"
				>
					<Dialog.Title className="sr-only">
						{t("vocabulary.deck.ariaLabel")}
					</Dialog.Title>
					<header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-3 pb-2 sm:gap-4 sm:pt-5">
						<button
							type="button"
							onClick={close}
							disabled={!!pending}
							aria-label={t("vocabulary.session.close")}
							className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none hover:bg-[rgba(23,32,51,0.06)] focus-visible:ring-2 focus-visible:ring-[#0062CC] disabled:opacity-50"
						>
							<X className="size-5" />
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
										<Volume2 className="size-4" />
									) : (
										<VolumeX className="size-4" />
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
						{card ? (
							<div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-10">
								<motion.div
									key={card.id}
									initial={reduceMotion ? false : { opacity: 0.7, y: 5 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.14 }}
									className="my-auto pt-2 sm:mb-0"
								>
									<LearningCard
										card={card}
										recallPrompt={recallPrompt}
										audio={audio}
										hasNext={position < cards.length}
										revealed={revealed}
										answer={answer}
										onAnswerChange={setAnswer}
										hintOpen={hintOpen}
										onToggleHint={() => setHintOpen(!hintOpen)}
										onReveal={reveal}
									/>
								</motion.div>
								<div className="sticky bottom-0 z-10 mt-2 flex min-h-[120px] flex-col items-center justify-center gap-2 bg-[#FAFBFD] pt-3 pb-2 sm:static sm:mb-auto">
									{!revealed ? (
										<Button
											type="button"
											aria-label={
												answer.trim()
													? t("vocabulary.session.check")
													: t("vocabulary.session.reveal")
											}
											onClick={reveal}
											className="h-13 w-full cursor-pointer rounded-2xl bg-[#0062CC] font-semibold text-base text-white hover:bg-[#0056B3] focus-visible:ring-[#0062CC] sm:max-w-sm"
										>
											{answer.trim() ? <Check /> : <Eye />}
											{answer.trim()
												? t("vocabulary.session.check")
												: t("vocabulary.session.reveal")}
											<kbd className="ms-1 hidden rounded-md border border-white/45 px-1.5 py-0.5 font-sans text-xs sm:inline">
												{answer.trim()
													? "Enter"
													: t("vocabulary.session.space")}
											</kbd>
										</Button>
									) : (
										<RatingActions
											card={card}
											pending={pending}
											failed={failed}
											onRate={rate}
										/>
									)}
								</div>
							</div>
						) : (
							<Results
								reviewed={reviewed}
								audio={audio}
								onClose={close}
								onRestart={onRestart}
								remaining={
									reviewsRemaining == null
										? null
										: Math.max(0, reviewsRemaining - reviewed.length)
								}
							/>
						)}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
