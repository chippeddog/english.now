import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	CheckCircle2,
	CornerDownLeft,
	Languages,
	Mic,
	PenLine,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { PracticeRecording } from "@/components/conversation/review/practice-recording";
import {
	Listen,
	useReportAudio,
} from "@/components/conversation/review/report-audio";
import { SKILL_TINT } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import {
	Attempt,
	Correction,
	exerciseTitle,
	Original,
	primary,
	Rating,
	Writing,
} from "./exercise-ui";
import {
	type Answer,
	type Entry,
	type Exercise,
	type Item,
	type Result,
	rewriteAnswer,
} from "./lesson";
import { SaySound } from "./say";

// A second pass is for recall only. The first pass already scheduled each review.
export function RetryExercise({
	item,
	next,
}: {
	item: Entry;
	next: () => void;
}) {
	return item.kind === "sound" ? (
		<SaySound item={item} answer={next} />
	) : (
		<Dictation item={item} next={next} />
	);
}

function Dictation({ item, next }: { item: Item; next: () => void }) {
	const { t } = useTranslation("app");
	const [attempt, setAttempt] = useState("");
	const nextButton = useRef<HTMLButtonElement>(null);
	const { stop } = useReportAudio();
	useEffect(() => {
		if (attempt) nextButton.current?.focus();
		else window.scrollTo(0, 0);
	}, [attempt]);
	return (
		<>
			<h1 id="exercise-prompt" className={exerciseTitle} dir="auto">
				{t("bank.fill")}
			</h1>
			{attempt ? (
				<div className="space-y-5" aria-live="polite">
					<Attempt text={item.gap.before + attempt + item.gap.after} />
					<Correction item={item} />
					<p dir="auto" className="text-[#5B6478] leading-relaxed">
						{item.explanation}
					</p>
					<div className="flex justify-end">
						<Button
							variant="cobalt"
							size="lg"
							ref={nextButton}
							className={primary}
							onClick={next}
						>
							{t("bank.continue")}
						</Button>
					</div>
				</div>
			) : (
				<>
					<Listen
						id="dictation"
						text={item.correction}
						label={t("bank.listen")}
						className="mb-2 px-4"
					>
						{t("bank.listen")}
					</Listen>
					<Writing
						item={item}
						task="retry"
						submit={(text) => {
							stop();
							setAttempt(text);
						}}
					/>
				</>
			)}
		</>
	);
}

export function LessonExercise({
	exercise,
	next,
	close,
}: {
	exercise: Exercise;
	next: (result: Result) => void;
	close: () => void;
}) {
	const { item, revision } = exercise;
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const { recording, stop } = useReportAudio();
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const mutation = useMutation(
		trpc.mistakeBank.answer.mutationOptions({
			gcTime: 0,
			onSettled: () => {
				void client.invalidateQueries({
					queryKey: trpc.mistakeBank.pathKey(),
					refetchType: mounted.current ? "none" : "active",
				});
				void client.invalidateQueries({
					queryKey: trpc.journey.pathKey(),
					refetchType: mounted.current ? "none" : "active",
				});
			},
		}),
	);
	const result = mutation.data;
	const conflict = mutation.error?.data?.code === "CONFLICT";
	const disabled = mutation.isPending || recording || conflict;

	function save(answer: Answer) {
		if (disabled || result) return;
		stop();
		mutation.mutate(
			{
				key: item.key,
				sourceId: item.sourceId,
				sourceType: item.sourceType,
				sessionId: item.sessionId,
				revision,
				answer,
			},
			// Learners who judge themselves have already seen the answer.
			{ onSuccess: "remembered" in answer ? next : undefined },
		);
	}

	if (conflict) {
		return (
			<div role="alert">
				<h1 className="mb-5 font-geist-serif text-3xl tracking-tight">
					{t("bank.changed")}
				</h1>
				<Button variant="cobalt" size="lg" className={primary} onClick={close}>
					{t("actions.close", { ns: "common" })}
				</Button>
			</div>
		);
	}
	const answering = {
		pending: mutation.isPending,
		disabled,
		error: mutation.error && (
			<p role="alert" className="mt-4 text-destructive">
				{t("bank.saveError")}
			</p>
		),
	};
	return exercise.task === "say" ? (
		<SaySound
			{...answering}
			item={exercise.item}
			answer={(remembered) => save({ task: "say", remembered })}
		/>
	) : (
		<LineExercise
			{...answering}
			exercise={exercise}
			result={result}
			save={save}
			clearError={() => {
				if (mutation.isError) mutation.reset();
			}}
			next={next}
		/>
	);
}

/** A task on one line of English: write it, fill a gap, or say it. */
function LineExercise({
	exercise: { task, item },
	pending,
	disabled,
	error,
	result,
	save,
	clearError,
	next,
}: {
	exercise: Exclude<Exercise, { task: "say" }>;
	pending: boolean;
	disabled: boolean;
	error: ReactNode;
	result?: Result;
	save: (answer: Answer) => void;
	clearError: () => void;
	next: (result: Result) => void;
}) {
	const { t } = useTranslation("app");
	const { stop } = useReportAudio();
	const [revealed, setRevealed] = useState(false);
	const [draft, setDraft] = useState("");
	const nextButton = useRef<HTMLButtonElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	const comparison = useRef<HTMLHeadingElement>(null);
	const spoken = task === "speak";
	const selfCheck = spoken || task === "recall";
	const Icon = spoken ? Mic : item.kind === "grammar" ? PenLine : Languages;
	useEffect(() => {
		window.scrollTo(0, 0);
		if (spoken || !window.matchMedia("(pointer: fine)").matches) {
			heading.current?.focus({ preventScroll: true });
		}
	}, [spoken]);
	useEffect(() => {
		if (result && !selfCheck) nextButton.current?.focus();
	}, [result, selfCheck]);
	useEffect(() => {
		if (revealed) comparison.current?.focus({ preventScroll: true });
	}, [revealed]);

	return (
		<>
			<div className="flex items-center gap-3 font-semibold text-base tracking-tight sm:text-lg">
				<span
					className={cn(
						"grid size-9 shrink-0 place-items-center rounded-xl sm:size-11",
						spoken
							? SKILL_TINT.conversation
							: item.kind === "grammar"
								? SKILL_TINT.grammar
								: SKILL_TINT.vocabulary,
					)}
				>
					<Icon className="size-5 sm:size-6" strokeWidth={1.7} aria-hidden />
				</span>
				<span dir="auto">
					{task === "recall" ? t("bank.phrases") : item.name}
				</span>
			</div>
			<h1
				id="exercise-prompt"
				ref={heading}
				dir="auto"
				tabIndex={-1}
				className={exerciseTitle}
			>
				{t(`bank.${task}`)}
			</h1>
			{!spoken && !revealed && !result && (
				<Writing
					item={item}
					task={task}
					pending={pending}
					clearError={clearError}
					submit={(text) => {
						setDraft(text);
						if (task === "recall") {
							stop();
							setRevealed(true);
						} else {
							save(
								task === "rewrite" ? rewriteAnswer(item, text) : { task, text },
							);
						}
					}}
				/>
			)}
			{spoken && (
				<>
					<Original item={item} />
					{!revealed && (
						<p className="mt-6 text-[#5B6478]">{t("bank.selfCheck")}</p>
					)}
					<div className="mt-5 flex flex-wrap items-center gap-3">
						<PracticeRecording
							onPractice={() => setRevealed(true)}
							disabled={disabled}
						/>
						{!revealed && (
							<Button
								size="lg"
								variant="outline"
								className="min-h-11 cursor-pointer"
								disabled={disabled}
								onClick={() => setRevealed(true)}
							>
								{t("bank.reveal")}
							</Button>
						)}
					</div>
				</>
			)}
			{(revealed || result) && (
				<div className={cn("space-y-4", spoken && "mt-6")} aria-live="polite">
					{!spoken &&
						(result?.correct ? (
							<Original item={item} />
						) : (
							<Attempt
								text={
									task === "fill"
										? item.gap.before + draft + item.gap.after
										: draft
								}
							/>
						))}
					<div className="space-y-2 pt-2">
						{selfCheck ? (
							<h2
								ref={comparison}
								tabIndex={-1}
								className="font-semibold outline-none"
							>
								{t(spoken ? "report.correction" : "report.native")}
							</h2>
						) : (
							<h2
								className={cn(
									"flex items-center gap-2 font-semibold text-lg",
									result?.correct && "text-emerald-700",
								)}
							>
								{result?.correct && (
									<CheckCircle2 aria-hidden className="size-5" />
								)}
								{t(result?.correct ? "bank.correct" : "bank.correction")}
							</h2>
						)}
						<Correction item={item} />
					</div>
					<p dir="auto" className="text-[#5B6478] leading-relaxed">
						{item.explanation}
					</p>
				</div>
			)}
			{error}
			{result && !selfCheck ? (
				<div className="mt-6 flex justify-end">
					<Button
						variant="cobalt"
						size="lg"
						ref={nextButton}
						className={primary}
						onClick={() => next(result)}
					>
						{t("bank.continue")}
						<CornerDownLeft className="hidden size-4 sm:block" aria-hidden />
					</Button>
				</div>
			) : revealed && selfCheck ? (
				<div className="mt-6">
					<Rating
						question={t("vocabulary.session.ratePrompt")}
						disabled={disabled}
						pending={pending}
						rate={(remembered) => save({ task, remembered })}
					/>
				</div>
			) : null}
		</>
	);
}
