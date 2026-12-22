import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { inferRouterInputs } from "@trpc/server";
import {
	Check,
	CircleCheck,
	Lightbulb,
	Loader2,
	NotebookPen,
	RotateCcw,
	Trophy,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PracticeRecording } from "@/components/conversation/review/practice-recording";
import {
	Listen,
	ReportAudio,
	useReportAudio,
} from "@/components/conversation/review/report-audio";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import type { Lesson } from "./path";

type Answer = inferRouterInputs<AppRouter>["journey"]["answer"]["answer"];
type Task = NonNullable<Lesson["task"]>;
const primary = "min-h-12 w-full rounded-xl text-base";

function Line({ line, tip }: { line: string; tip?: string }) {
	const { t } = useTranslation("app");
	return (
		<div>
			<div className="flex items-center justify-between gap-3 rounded-2xl bg-[#EEF7FF] py-2 ps-4 pe-2">
				<p className="font-semibold text-[#0062CC] text-lg">{line}</p>
				<Listen
					label={t("journey.listen")}
					id={line}
					text={line}
					className="shrink-0 bg-white"
				/>
			</div>
			{tip && (
				<p className="mt-3 text-[#5B6478] text-[15px] leading-relaxed">{tip}</p>
			)}
		</div>
	);
}

function OrderWords({
	options,
	submit,
	pending,
}: {
	options: string[];
	submit: (a: Answer) => void;
	pending: boolean;
}) {
	const { t } = useTranslation("app");
	const [order, setOrder] = useState<number[]>([]);
	const chip =
		"min-h-11 rounded-xl border border-[#172033]/15 px-3 font-medium hover:border-[#0062CC] focus-visible:outline-[#007AFF]";
	return (
		<>
			<div
				aria-live="polite"
				className="flex min-h-24 flex-wrap content-start gap-1.5 rounded-2xl bg-[#F5F7FA] p-3"
			>
				{!order.length && (
					<span className="px-1 py-2 text-[#5B6478] text-sm">
						{t("journey.arrange")}
					</span>
				)}
				{order.map((i) => (
					<button
						type="button"
						disabled={pending}
						key={i}
						className={cn(chip, "bg-white")}
						onClick={() => setOrder((prev) => prev.filter((n) => n !== i))}
					>
						{options[i]}
					</button>
				))}
			</div>
			<div className="flex flex-wrap gap-2">
				{options.map((word, i) => (
					<button
						type="button"
						className={cn(
							chip,
							"disabled:border-transparent disabled:bg-[#F5F7FA] disabled:text-[#8892A4]",
						)}
						disabled={pending || order.includes(i)}
						// biome-ignore lint/suspicious/noArrayIndexKey: Repeated words have fixed positions for this question.
						key={`${word}-${i}`}
						onClick={() => setOrder((prev) => [...prev, i])}
					>
						{word}
					</button>
				))}
			</div>
			<Button
				variant="cobalt"
				className={primary}
				disabled={pending || order.length !== options.length}
				onClick={() => submit({ text: order.map((i) => options[i]).join(" ") })}
			>
				{t("journey.check")}
			</Button>
		</>
	);
}

function Question({
	task,
	submit,
	pending,
}: {
	task: Task;
	submit: (a: Answer) => void;
	pending: boolean;
}) {
	const { t } = useTranslation("app");
	const [text, setText] = useState("");
	const [hint, setHint] = useState(false);
	const [compare, setCompare] = useState(false);
	const { recording } = useReportAudio();
	return (
		<>
			{task.source && (
				<p className="-mb-2 font-medium text-[#0062CC] text-sm">
					{task.source}
				</p>
			)}
			<h3 className="font-semibold text-[23px] leading-tight tracking-[-0.025em]">
				{task.instruction}
			</h3>
			{task.prompt && (
				<p id="journey-prompt" className="text-lg leading-relaxed">
					{task.prompt}
				</p>
			)}
			{task.audio && (
				<div className="flex flex-wrap items-center gap-3">
					<Listen
						id={task.token}
						text={task.audio}
						label={t("journey.listen")}
						className="min-h-12 px-5"
					>
						{t("journey.listen")}
					</Listen>
					<details className="text-[#5B6478] text-sm">
						<summary className="cursor-pointer py-2">
							{t("journey.transcript")}
						</summary>
						{task.audio}
					</details>
				</div>
			)}
			{task.mode === "order" ? (
				<OrderWords
					options={task.options ?? []}
					submit={submit}
					pending={pending}
				/>
			) : task.options ? (
				<div className="grid gap-3">
					{task.options.map((option) => (
						<button
							key={option}
							type="button"
							disabled={pending}
							onClick={() => submit({ text: option })}
							className="min-h-14 rounded-2xl border border-[#172033]/15 px-4 py-3 text-start font-medium leading-snug hover:border-[#0062CC] hover:bg-[#EEF7FF] focus-visible:outline-[#007AFF] disabled:opacity-60"
						>
							{option}
						</button>
					))}
				</div>
			) : null}
			{task.hint && (
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (text.trim()) submit({ text });
					}}
				>
					<input
						type="text"
						value={text}
						aria-labelledby="journey-prompt"
						onChange={(e) => setText(e.target.value)}
						disabled={pending}
						autoCapitalize="off"
						autoCorrect="off"
						autoComplete="off"
						spellCheck={false}
						maxLength={500}
						className="h-12 w-full rounded-xl border border-[#172033]/20 px-4 text-base outline-none focus:border-[#0062CC] focus:ring-2 focus:ring-[#28A4FE]/30"
						placeholder={t("journey.placeholder")}
					/>
					<div className="my-2 flex flex-wrap items-center justify-between gap-2">
						{hint ? (
							<span
								aria-live="polite"
								className="break-all px-2 text-[#0062CC]"
							>
								{task.hint}
							</span>
						) : (
							<Button
								variant="ghost"
								type="button"
								onClick={() => setHint(true)}
							>
								<Lightbulb />
								{t("journey.hint")}
							</Button>
						)}
						<Button
							variant="ghost"
							disabled={pending}
							type="button"
							onClick={() => submit({ reveal: true })}
						>
							{t("journey.reveal")}
						</Button>
					</div>
					<Button
						variant="cobalt"
						className={primary}
						type="submit"
						disabled={pending || !text.trim()}
					>
						{t("journey.check")}
					</Button>
				</form>
			)}
			{task.model && (
				<div className="flex flex-wrap items-center gap-2">
					<PracticeRecording
						disabled={pending}
						onPractice={() => setCompare(true)}
					/>
					<p className="basis-full text-[#5B6478] text-sm">
						{t("journey.microphone")}
					</p>
				</div>
			)}
			{task.model &&
				(compare ? (
					<>
						<h4 className="-mb-3 font-semibold">{t("journey.example")}</h4>
						<Line {...task.model} />
						<div className="grid grid-cols-2 gap-2">
							<Button
								className="h-12 rounded-xl"
								variant="outline"
								disabled={pending || recording}
								onClick={() => submit({ remembered: false })}
							>
								{t("journey.again")}
							</Button>
							<Button
								variant="cobalt"
								className={primary}
								disabled={pending || recording}
								onClick={() => submit({ remembered: true })}
							>
								{t("journey.gotIt")}
							</Button>
						</div>
					</>
				) : (
					<Button
						variant="cobalt"
						className={primary}
						disabled={recording}
						onClick={() => setCompare(true)}
					>
						{t("journey.compare")}
					</Button>
				))}
		</>
	);
}

function Exercise({
	lesson,
	task,
	next,
	close,
}: {
	lesson: Lesson;
	task: Task;
	next: (lesson: Lesson) => void;
	close: () => void;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const [started] = useState(Date.now);
	const panel = useRef<HTMLDivElement>(null);
	const mutation = useMutation(
		trpc.journey.answer.mutationOptions({
			onSuccess: ({ feedback, lesson: updated }) => {
				if (feedback.banked)
					void client.invalidateQueries({
						queryKey: trpc.mistakeBank.pathKey(),
					});
				if (!updated.task || feedback.banked)
					void client.invalidateQueries({ queryKey: trpc.journey.pathKey() });
				if (feedback.advances)
					void client.invalidateQueries({ queryKey: trpc.profile.pathKey() });
			},
			onError: (e) => {
				if (e.data?.code === "CONFLICT")
					void client.invalidateQueries({ queryKey: trpc.journey.pathKey() });
			},
		}),
	);
	const result = mutation.data;
	const feedback = result?.feedback;
	const submitted = mutation.variables?.answer;
	const conflict = mutation.error?.data?.code === "CONFLICT";
	useEffect(() => {
		panel.current?.focus();
	}, [result]);
	function submit(answer: Answer) {
		if (mutation.isPending || result) return;
		mutation.mutate({
			key: lesson.key,
			token: task.token,
			answer,
			durationSeconds: Math.min(
				300,
				Math.max(1, Math.round((Date.now() - started) / 1000)),
			),
		});
	}
	return (
		<div tabIndex={-1} ref={panel} className="grid gap-5 outline-none">
			<ReportAudio key={result ? "feedback" : "question"}>
				{result && feedback ? (
					<div aria-live="polite" className="grid gap-5">
						<div className="flex items-center gap-2 font-semibold text-lg">
							{feedback.correct ? (
								<CircleCheck aria-hidden className="size-5 text-emerald-700" />
							) : (
								<RotateCcw aria-hidden className="size-5 text-[#0062CC]" />
							)}
							{t(
								feedback.correct
									? task.mode === "speak"
										? "journey.saved"
										: "journey.correct"
									: feedback.advances
										? "journey.later"
										: "journey.retryHint",
							)}
						</div>
						{!feedback.correct && submitted && "text" in submitted && (
							<p className="text-[#5B6478] text-sm">
								{t("journey.answer")} · <del>{submitted.text}</del>
							</p>
						)}
						<Line line={feedback.line} tip={feedback.tip} />
						{feedback.banked && (
							<p className="flex items-center gap-2 text-[#5B6478] text-sm">
								<Check className="size-4" />
								{t("journey.banked")}
							</p>
						)}
						<Button
							variant="cobalt"
							className={primary}
							onClick={() => next(result.lesson)}
						>
							{t(
								!feedback.advances
									? "journey.retry"
									: result.lesson.task
										? "journey.continue"
										: "journey.finish",
							)}
						</Button>
					</div>
				) : conflict ? (
					<>
						<p role="alert">{t("journey.changed")}</p>
						<Button variant="cobalt" className={primary} onClick={close}>
							{t("journey.back")}
						</Button>
					</>
				) : (
					<>
						{mutation.isError && (
							<p role="alert" className="text-destructive text-sm">
								{t("journey.saveError")}
							</p>
						)}
						<Question
							task={task}
							submit={submit}
							pending={mutation.isPending}
						/>
						{mutation.isPending && (
							<Loader2
								aria-label={t("journey.loading")}
								className="mx-auto size-5 motion-safe:animate-spin"
							/>
						)}
					</>
				)}
			</ReportAudio>
		</div>
	);
}

export function Practice({
	initial,
	close,
	restoreFocus,
}: {
	initial: Lesson;
	close: () => void;
	restoreFocus: (event: Event) => void;
}) {
	const { t } = useTranslation("app");
	const [lesson, setLesson] = useState(initial);
	const [intro, setIntro] = useState(!initial.step);
	const { task } = lesson;
	const title = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		if (!task || intro) title.current?.focus();
	}, [task, intro]);
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<DialogContent
				showCloseButton={false}
				onCloseAutoFocus={restoreFocus}
				className="max-h-[92dvh] gap-6 overflow-y-auto p-5 text-[#172033] [overflow-wrap:anywhere] motion-reduce:animate-none sm:max-w-[560px] sm:p-8"
				dir="ltr"
			>
				<div>
					<DialogClose
						className="absolute end-4 top-4 flex size-10 items-center justify-center rounded-full bg-[#F5F7FA] text-[#5B6478] hover:bg-[#E9EEF5] focus-visible:outline-[#007AFF]"
						aria-label={t("journey.back")}
					>
						<X className="size-5" />
					</DialogClose>
					<DialogDescription className="mb-2 pe-9 font-medium text-[#5B6478] tabular-nums">
						{lesson.level} / {lesson.unit}
					</DialogDescription>
					<DialogTitle
						ref={title}
						tabIndex={-1}
						className={cn(
							"pe-9 font-semibold leading-tight tracking-tight outline-none",
							intro ? "text-[26px]" : "text-lg",
						)}
					>
						{lesson.title}
					</DialogTitle>
				</div>
				{intro ? (
					<ReportAudio>
						<p className="text-[#435573] leading-relaxed">
							{lesson.description}
						</p>
						<Line line={lesson.example} />
						<Button
							variant="cobalt"
							className={primary}
							onClick={() => setIntro(false)}
						>
							{t("journey.practice", { count: lesson.questions })}
						</Button>
					</ReportAudio>
				) : task ? (
					<>
						<div className="flex items-center gap-3">
							<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]">
								<div
									className="h-full rounded-full bg-[#1D92FB] motion-safe:transition-[width]"
									style={{ width: `${(100 * lesson.step) / lesson.total}%` }}
								/>
							</div>
							<span className="text-[#5B6478] text-sm tabular-nums">
								{lesson.step + 1} / {lesson.total}
							</span>
						</div>
						<Exercise
							key={task.token}
							task={task}
							lesson={lesson}
							next={setLesson}
							close={close}
						/>
					</>
				) : (
					<ReportAudio>
						<div className="flex items-center gap-4">
							<div className="rounded-full bg-[#FFE3A3] p-3">
								<Trophy className="size-6 text-[#694714]" />
							</div>
							<div>
								<h3 className="font-semibold text-xl">
									{lesson.levelCheckpoint
										? t("journey.levelComplete", { level: lesson.level })
										: t("journey.complete")}
								</h3>
								<p className="text-[#5B6478] text-sm">
									{t("journey.score", {
										done: lesson.firstTry,
										count: lesson.questions,
									})}
								</p>
							</div>
						</div>
						{lesson.bankCount > 0 && (
							<div className="flex flex-wrap items-center justify-between gap-2 text-[#5B6478] text-sm">
								{t("journey.banked")}
								<Link
									to="/mistake-bank"
									className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#172033]/10 bg-white px-3 font-medium text-[#35435C] text-sm hover:bg-[#F5F7FA] focus-visible:outline-[#007AFF]"
								>
									<NotebookPen className="size-4 text-[#0062CC]" aria-hidden />
									{t("bank.title")}
								</Link>
							</div>
						)}
						<details
							className="rounded-2xl border border-[#172033]/10 p-4"
							open={!initial.task}
						>
							<summary className="cursor-pointer font-medium">
								{t("journey.recap")}
							</summary>
							<div className="mt-4 grid gap-4">
								{lesson.review.map((row) => (
									<Line key={row.line} {...row} />
								))}
							</div>
						</details>
						<Button variant="cobalt" className={primary} onClick={close}>
							{t("journey.back")}
						</Button>
					</ReportAudio>
				)}
			</DialogContent>
		</Dialog>
	);
}
