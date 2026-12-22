import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	CheckCircle2,
	CornerDownLeft,
	Languages,
	Loader2,
	Mic,
	PenLine,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
	Writing,
} from "./exercise-ui";
import {
	type Answer,
	type Exercise,
	type Item,
	type Result,
	rewriteAnswer,
} from "./lesson";

// A second pass is for recall only. The first pass already scheduled each review.
export function RetryExercise({
	item,
	next,
}: {
	item: Item;
	next: () => void;
}) {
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
	const { task, item, revision } = exercise;
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const { recording, stop } = useReportAudio();
	const [revealed, setRevealed] = useState(false);
	const [draft, setDraft] = useState("");
	const mounted = useRef(true);
	const nextButton = useRef<HTMLButtonElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	const comparison = useRef<HTMLHeadingElement>(null);
	const rating = useRef<HTMLFieldSetElement>(null);
	const spoken = task === "speak";
	const selfCheck = spoken || task === "recall";
	const Icon = spoken ? Mic : item.kind === "grammar" ? PenLine : Languages;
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
	useEffect(() => {
		mounted.current = true;
		window.scrollTo(0, 0);
		if (spoken || !window.matchMedia("(pointer: fine)").matches) {
			heading.current?.focus({ preventScroll: true });
		}
		return () => {
			mounted.current = false;
		};
	}, [spoken]);
	useEffect(() => {
		if (result && !selfCheck) nextButton.current?.focus();
	}, [result, selfCheck]);
	useEffect(() => {
		if (!revealed) return;
		comparison.current?.focus({ preventScroll: true });
		rating.current?.scrollIntoView({ block: "nearest" });
	}, [revealed]);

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
			{ onSuccess: selfCheck ? next : undefined },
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
				{t(
					spoken ? "bank.speak" : task === "fill" ? "bank.fill" : "bank.recall",
				)}
			</h1>
			{!spoken && !revealed && !result && (
				<Writing
					item={item}
					task={task}
					pending={mutation.isPending}
					clearError={() => {
						if (mutation.isError) mutation.reset();
					}}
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
			{mutation.error && (
				<p role="alert" className="mt-4 text-destructive">
					{t("bank.saveError")}
				</p>
			)}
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
				<fieldset ref={rating} className="mt-6 scroll-mb-6" disabled={disabled}>
					<legend className="mb-3 font-medium">
						{t("vocabulary.session.ratePrompt")}
					</legend>
					<div className="grid grid-cols-2 gap-3">
						{[false, true].map((remembered) => (
							<Button
								key={String(remembered)}
								size="lg"
								variant={remembered ? "cobalt" : "outline"}
								className={
									remembered
										? primary
										: "h-auto min-h-12 cursor-pointer whitespace-normal px-3 text-base"
								}
								onClick={() => save({ task, remembered })}
							>
								{mutation.isPending &&
									mutation.variables.answer.task === task &&
									mutation.variables.answer.remembered === remembered && (
										<Loader2 className="motion-safe:animate-spin" />
									)}
								{t(remembered ? "bank.remembered" : "bank.again")}
							</Button>
						))}
					</div>
				</fieldset>
			) : null}
		</>
	);
}
