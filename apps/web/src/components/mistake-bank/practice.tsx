import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
	Listen,
	ReportAudio,
} from "@/components/conversation/review/report-audio";
import { ProgressBar } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useTRPC } from "@/utils/trpc";

type Bank = inferRouterOutputs<AppRouter>["mistakeBank"];
type Answer = inferRouterInputs<AppRouter>["mistakeBank"]["answer"]["answer"];
export type Item = Bank["get"]["patterns"][number];

function tasksFor(items: Item[]) {
	const tasks = ["choose", "fill", "speak"] as const;
	// Interleave the two patterns so each recall follows a different example.
	const total = items.reduce(
		(sum, item) => sum + (item.kind === "phrase" ? 1 : 3),
		0,
	);
	return tasks.flatMap((task, step) =>
		items.flatMap((item) => {
			if (!item.due || step < item.step || (item.kind === "phrase" && step > 0))
				return [];
			return [
				{
					item,
					total,
					task: item.kind === "phrase" ? ("recall" as const) : task,
					revision: item.revision + step - item.step,
				},
			];
		}),
	);
}

export function useBankPractice() {
	const [queue, setQueue] = useState<ReturnType<typeof tasksFor>>([]);
	const trpc = useTRPC();
	const client = useQueryClient();
	const trigger = useRef<HTMLElement | null>(null);
	function close() {
		setQueue([]);
		requestAnimationFrame(() =>
			trigger.current?.focus({ preventScroll: true }),
		);
		void client.invalidateQueries({ queryKey: trpc.mistakeBank.pathKey() });
	}
	return {
		start: (items: Item[]) => {
			trigger.current =
				document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;
			setQueue(tasksFor(items));
		},
		dialog: queue.length > 0 && <Practice queue={queue} close={close} />,
	};
}

function Practice({
	queue,
	close,
}: {
	queue: ReturnType<typeof tasksFor>;
	close: () => void;
}) {
	const { t } = useTranslation("app");
	const [index, setIndex] = useState(0);
	const current = queue[index];
	const { total } = current;
	const position = total - queue.length + index + 1;
	const title = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		if (current) title.current?.focus();
	}, [current]);
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<DialogContent className="max-h-[90dvh] overflow-y-auto text-[#172033] [overflow-wrap:anywhere] sm:p-7">
				<DialogTitle
					ref={title}
					tabIndex={-1}
					className="pe-8 text-lg outline-none"
					dir="auto"
				>
					{current.task === "recall" ? t("bank.phrases") : current.item.name}
				</DialogTitle>
				<DialogDescription
					className="-mt-2 text-[#5B6478] tabular-nums"
					aria-live="polite"
				>
					{t("bank.task", { current: position, total })}
				</DialogDescription>
				<ProgressBar label={t("bank.title")} value={(position / total) * 100} />
				<ReportAudio key={index}>
					<Exercise
						{...current}
						last={index === queue.length - 1}
						next={() =>
							index === queue.length - 1 ? close() : setIndex(index + 1)
						}
					/>
				</ReportAudio>
			</DialogContent>
		</Dialog>
	);
}

function Exercise({
	item,
	task,
	revision,
	last,
	next,
}: ReturnType<typeof tasksFor>[number] & {
	last: boolean;
	next: () => void;
}) {
	const { t, i18n } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const active = useRef(true);
	useEffect(() => {
		active.current = true;
		return () => {
			active.current = false;
		};
	}, []);
	const [text, setText] = useState("");
	const [revealed, setRevealed] = useState(false);
	const [options] = useState(() =>
		Math.random() < 0.5
			? [item.source, item.correction]
			: [item.correction, item.source],
	);
	const mutation = useMutation(
		trpc.mistakeBank.answer.mutationOptions({
			gcTime: 0,
			onSettled: () =>
				client.invalidateQueries({
					queryKey: trpc.mistakeBank.pathKey(),
					refetchType: active.current ? "none" : "active",
				}),
		}),
	);
	const result = mutation.data;
	const conflict = mutation.error?.data?.code === "CONFLICT";
	const disabled = mutation.isPending || conflict;
	const nextButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (result) nextButton.current?.focus();
	}, [result]);

	function submit(answer: Answer) {
		if (disabled || result) return;
		mutation.mutate({
			key: item.key,
			sourceId: item.sourceId,
			sessionId: item.sessionId,
			revision,
			answer,
		});
	}
	const selfCheck = task === "speak" || task === "recall";
	return (
		<>
			<h3 className="font-semibold text-xl leading-tight tracking-tight">
				{t(`bank.${task}`)}
			</h3>
			{!result && task === "choose" && (
				<div className="grid gap-2.5">
					{options.map((option) => (
						<Button
							key={option}
							variant="outline"
							disabled={disabled}
							className="h-auto min-h-14 justify-start whitespace-normal rounded-xl p-4 text-start text-base hover:bg-[#EEF7FF]"
							dir="ltr"
							onClick={() => submit({ task, text: option })}
						>
							{option}
						</Button>
					))}
				</div>
			)}
			{!result && task === "fill" && (
				<form
					className="grid gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						if (text.trim()) submit({ task, text });
					}}
				>
					<p dir="ltr" className="text-lg leading-relaxed">
						{item.gap.before}
						<span className="text-[#0062CC]">_____</span>
						{item.gap.after}
					</p>
					<input
						className="h-12 w-full min-w-0 rounded-xl border border-[#172033]/20 px-3 text-base outline-none focus:ring-2 focus:ring-[#0062CC]"
						dir="ltr"
						autoComplete="off"
						autoCapitalize="off"
						spellCheck={false}
						aria-label={t("bank.answer")}
						placeholder={t("bank.answer")}
						value={text}
						maxLength={5000}
						onChange={(e) => setText(e.target.value)}
						disabled={disabled}
					/>
					<Button size="lg" disabled={!text.trim() || disabled}>
						{t("bank.check")}
					</Button>
				</form>
			)}
			{selfCheck && !revealed && (
				<>
					<p dir="ltr" className="text-lg">
						“{item.source}”
					</p>
					<p className="text-[#5B6478] text-sm">{t("bank.selfCheck")}</p>
					<Button size="lg" onClick={() => setRevealed(true)}>
						{t("bank.reveal")}
					</Button>
				</>
			)}
			{(revealed || result) && (
				<div aria-live="polite" className="space-y-3">
					{result && !selfCheck && (
						<p className="font-semibold">
							{result.correct ? t("bank.correct") : t("bank.correction")}
						</p>
					)}
					<div className="flex items-center justify-between gap-3 rounded-xl bg-[#EEF7FF] p-3.5 text-[#0062CC]">
						<p dir="ltr" className="font-semibold text-lg">
							{item.correction}
						</p>
						<Listen
							id={item.key}
							text={item.correction}
							label={t("bank.listen")}
							className="bg-white"
						/>
					</div>
					<p className="text-[#5B6478] text-[15px]" dir="auto">
						{item.explanation}
					</p>
					{result?.finished && (
						<div className="flex items-center gap-2 text-sm">
							<CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
							{result.nextReviewAt
								? t("bank.next", {
										date: new Date(result.nextReviewAt).toLocaleString(
											i18n.language,
											{
												month: "short",
												day: "numeric",
												hour: "numeric",
												minute: "2-digit",
											},
										),
									})
								: t("bank.mastered")}
						</div>
					)}
				</div>
			)}
			{mutation.error && (
				<p role="alert" className="text-destructive text-sm">
					{t(conflict ? "bank.changed" : "bank.saveError")}
				</p>
			)}
			{mutation.isPending && (
				<Loader2
					aria-label={t("bank.title")}
					className="mx-auto size-5 motion-safe:animate-spin"
				/>
			)}
			{result ? (
				<Button size="lg" ref={nextButton} onClick={next}>
					{t(last ? "bank.done" : "bank.continue")}
				</Button>
			) : (
				revealed &&
				selfCheck && (
					<div className="grid grid-cols-2 gap-2">
						<Button
							size="lg"
							variant="outline"
							className="h-auto min-h-11 whitespace-normal px-2"
							disabled={disabled}
							onClick={() => submit({ task, remembered: false })}
						>
							{t("bank.again")}
						</Button>
						<Button
							size="lg"
							disabled={disabled}
							onClick={() => submit({ task, remembered: true })}
						>
							{t("bank.remembered")}
						</Button>
					</div>
				)
			)}
		</>
	);
}
