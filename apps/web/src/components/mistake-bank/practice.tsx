import { useTranslation } from "@english.now/i18n";
import { CircleCheck, RotateCcw, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ReportAudio } from "@/components/conversation/review/report-audio";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LessonExercise, RetryExercise } from "./exercise";
import { Correction, primary } from "./exercise-ui";
import { buildLesson, type Entry, type Result } from "./lesson";
import { SoundName } from "./say";

type Progress = { current: number; total: number };

export function LessonPage({
	children,
	close,
	progress,
}: {
	children: ReactNode;
	close: () => void;
	progress?: Progress;
}) {
	const { t } = useTranslation("app");
	return (
		<div className="min-h-dvh bg-white text-[#172033]">
			<header className="sticky top-0 z-10 border-[#172033]/10 border-b bg-white">
				<div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 ps-5 pe-2 sm:min-h-[76px] sm:ps-6 sm:pe-4">
					<LogoMark className="size-9 shrink-0 sm:size-9" />
					{progress && (
						<div className="flex min-w-0 max-w-md flex-1 items-center gap-3">
							<div
								role="progressbar"
								aria-label={t("bank.title")}
								aria-valuenow={progress.current}
								aria-valuemin={0}
								aria-valuemax={progress.total}
								aria-valuetext={t("bank.task", progress)}
								className="flex flex-1 gap-1 sm:gap-1.5"
							>
								{Array.from({ length: progress.total }, (_, i) => (
									<span
										// biome-ignore lint/suspicious/noArrayIndexKey: Each segment represents a fixed position.
										key={i}
										className={cn(
											"h-1.5 flex-1 rounded-full motion-safe:transition-colors sm:h-2",
											i < progress.current ? "bg-[#0062CC]" : "bg-[#172033]/15",
										)}
									/>
								))}
							</div>
							<span
								dir="ltr"
								aria-live="polite"
								className="shrink-0 font-medium text-[#5B6478] text-sm tabular-nums sm:text-base"
							>
								{progress.current} / {progress.total}
							</span>
						</div>
					)}
					<Button
						variant="ghost"
						size="icon"
						aria-label={t("vocabulary.session.close")}
						className="size-9 cursor-pointer rounded-xl text-[#5B6478]"
						onClick={close}
					>
						<X className="size-5" />
					</Button>
				</div>
			</header>
			<main className="mx-auto w-full max-w-3xl px-5 pt-8 pb-[max(3rem,env(safe-area-inset-bottom))] [overflow-wrap:anywhere] sm:px-8 sm:pt-[clamp(3rem,8.5dvh,7rem)]">
				{children}
			</main>
		</div>
	);
}

export function Practice({
	items,
	close,
}: {
	items: Entry[];
	close: () => void;
}) {
	// Keep the starting order and revisions stable while individual answers save.
	const [{ queue, total }] = useState(() => buildLesson(items));
	const [answers, setAnswers] = useState<AnswerRecord[]>([]);
	const [retryIndex, setRetryIndex] = useState<number | null>(null);
	const exercise = queue[answers.length];
	const position = total - queue.length + answers.length + 1;
	const missed = new Set(
		answers.filter(({ result }) => !result.correct).map(({ item }) => item),
	);
	const retry =
		retryIndex === null ? undefined : Array.from(missed)[retryIndex];
	if (retry && retryIndex !== null) {
		return (
			<LessonPage
				close={close}
				progress={{ current: retryIndex + 1, total: missed.size }}
			>
				<ReportAudio key={retry.key}>
					<RetryExercise
						item={retry}
						next={() => setRetryIndex(retryIndex + 1)}
					/>
				</ReportAudio>
			</LessonPage>
		);
	}
	return (
		<LessonPage
			close={close}
			progress={{ current: Math.min(position, total), total }}
		>
			<ReportAudio key={answers.length}>
				{exercise ? (
					<LessonExercise
						exercise={exercise}
						close={close}
						next={(result) =>
							setAnswers([...answers, { item: exercise.item, result }])
						}
					/>
				) : (
					<LessonSummary
						reviews={answers.filter(({ result }) => result.finished)}
						missed={missed}
						review={() => setRetryIndex(0)}
						close={close}
					/>
				)}
			</ReportAudio>
		</LessonPage>
	);
}

type AnswerRecord = { item: Entry; result: Result };

function LessonSummary({
	reviews,
	missed,
	review,
	close,
}: {
	reviews: AnswerRecord[];
	missed: Set<Entry>;
	review: () => void;
	close: () => void;
}) {
	const { t, i18n } = useTranslation("app");
	const heading = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		window.scrollTo(0, 0);
		heading.current?.focus({ preventScroll: true });
	}, []);
	return (
		<>
			<h1
				ref={heading}
				tabIndex={-1}
				className="font-geist-serif text-4xl tracking-[-0.03em] outline-none"
			>
				{t("vocabulary.session.completeTitle")}
			</h1>
			<p className="mt-2 text-[#5B6478]">
				{t("vocabulary.session.completeSubtitle", { count: reviews.length })}
			</p>
			<ul className="mt-3 divide-y divide-[#172033]/10">
				{reviews.map(({ item, result }) => (
					<li key={item.key} className="space-y-3 py-6">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 dir="auto" className="font-semibold text-lg">
								{item.kind === "sound" ? <SoundName item={item} /> : item.name}
							</h2>
							{missed.has(item) ? (
								<span className="flex items-center gap-1.5 text-[#5B6478] text-sm">
									<RotateCcw className="size-4" aria-hidden />
									{t("vocabulary.session.needsWork")}
								</span>
							) : (
								<span className="flex items-center gap-1.5 text-emerald-700 text-sm">
									<CircleCheck className="size-4" aria-hidden />
									{t("vocabulary.session.remembered")}
								</span>
							)}
						</div>
						{item.kind !== "sound" && <Correction item={item} />}
						<p className="text-[#5B6478] text-sm">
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
						</p>
					</li>
				))}
			</ul>
			<div className="flex flex-wrap justify-end gap-3">
				{missed.size > 0 && (
					<Button
						size="lg"
						variant="outline"
						className="min-h-12 cursor-pointer whitespace-normal text-base max-sm:w-full"
						onClick={review}
					>
						<RotateCcw aria-hidden />
						{t("vocabulary.session.reviewMissed", { count: missed.size })}
					</Button>
				)}
				<Button
					variant="cobalt"
					size="lg"
					className={cn(primary, "min-w-40 max-sm:w-full")}
					onClick={close}
				>
					{t("bank.done")}
				</Button>
			</div>
		</>
	);
}
