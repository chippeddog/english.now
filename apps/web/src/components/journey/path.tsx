import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import type { inferRouterOutputs } from "@trpc/server";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	BookAIcon,
	BookOpenIcon,
	BookTextIcon,
	CheckIcon,
	GraduationCapIcon,
	LoaderIcon,
	LockIcon,
	MessagesIcon,
	PlayIcon,
} from "@/components/ui/icons";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CourseHeader } from "./course-header";

export type Course = inferRouterOutputs<AppRouter>["journey"]["get"];
export type Lesson = inferRouterOutputs<AppRouter>["journey"]["start"];
export type Section = Course["sections"][number];
type Unit = Section["units"][number];
type Item = Unit["lessons"][number];
type OpenLesson = (key: string, trigger: HTMLButtonElement) => void;

const icons = {
	first: BookOpenIcon,
	second: BookTextIcon,
	workshop: MessagesIcon,
	checkpoint: GraduationCapIcon,
};

const trail = "mx-auto grid w-full max-w-[440px] gap-5 sm:gap-6";
const step = "flex items-center gap-4 sm:gap-5";
const disc =
	"flex size-18 shrink-0 items-center justify-center rounded-full sm:size-22";
const offsets = [
	"ms-[12%] sm:ms-16",
	"ms-0",
	"ms-[12%] sm:ms-16",
	"ms-[24%] sm:ms-32",
];

export function PathSkeleton() {
	const { t } = useTranslation("app");
	return (
		<div aria-live="polite" className="motion-reduce:[&_*]:animate-none">
			<span className="sr-only">{t("journey.loading")}</span>
			<Skeleton className="h-36 rounded-[28px] bg-white" />
			<div
				aria-hidden
				className="my-9 grid justify-items-center gap-3 sm:mt-14 sm:mb-12"
			>
				<Skeleton className="h-6 w-52 bg-ink/5" />
				<Skeleton className="h-8 w-full max-w-sm bg-ink/5" />
			</div>
			<div aria-hidden className={trail}>
				{Object.keys(icons).map((key, index) => (
					<div key={key} className={cn(step, offsets[index])}>
						<Skeleton className={cn(disc, "bg-white")} />
						<div className="grid w-full max-w-40 gap-2">
							<Skeleton className="h-3 w-16 bg-ink/5" />
							<Skeleton className="h-5 w-full bg-ink/5" />
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

function PersonalPractice({ personal }: { personal: Course["personal"] }) {
	const { t } = useTranslation("app");
	if (!personal.word && !personal.correction) return null;
	return (
		<span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[#5B6478] text-[13px]">
			{personal.word && (
				<span className="flex items-center gap-1.5">
					<BookAIcon aria-label={t("journey.word")} className="size-4" />
					<bdi>{personal.word}</bdi>
				</span>
			)}
			{personal.correction && (
				<span className="flex items-center gap-1.5">
					<BookTextIcon aria-label={t("bank.title")} className="size-4" />
					<bdi>{personal.correction}</bdi>
				</span>
			)}
		</span>
	);
}

function LessonStep({
	lesson,
	index,
	total,
	open,
	opening,
	personal,
	preview,
}: {
	lesson: Item;
	index: number;
	total: number;
	open: OpenLesson;
	opening?: string;
	personal: Course["personal"];
	preview: boolean;
}) {
	const { t } = useTranslation("app");
	const locked = lesson.status === "locked";
	const done = lesson.status === "done";
	const active = !locked && !done;
	const busy = opening === lesson.key;
	const unlock = t(preview ? "journey.preview" : "journey.locked");
	const Icon = busy
		? LoaderIcon
		: active
			? PlayIcon
			: done
				? CheckIcon
				: icons[lesson.kind];
	const action = done
		? t("journey.review")
		: lesson.started
			? t("journey.resume")
			: t("journey.begin");
	const button = (
		<button
			type="button"
			aria-current={active ? "step" : undefined}
			aria-busy={busy || undefined}
			aria-description={locked ? unlock : lesson.detail}
			aria-disabled={busy || undefined}
			disabled={!!opening && !busy}
			onClick={
				locked ? undefined : (event) => open(lesson.key, event.currentTarget)
			}
			className={cn(
				step,
				"group w-fit max-w-full cursor-pointer scroll-mt-24 scroll-mb-28 rounded-2xl text-start focus-visible:outline-2 focus-visible:outline-signal focus-visible:outline-offset-8 aria-disabled:cursor-wait",
			)}
		>
			<span
				className={cn(
					disc,
					"motion-safe:transition-[scale,box-shadow] motion-safe:duration-150 motion-safe:group-active:scale-95",
					active
						? "bg-linear-to-b from-sky-top to-signal text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.4),0_12px_32px_-6px_rgb(29_146_251/0.36)] group-hover:shadow-[0_12px_36px_-4px_rgb(29_146_251/0.5)]"
						: "border border-white bg-white shadow-[0_10px_24px_-6px_rgba(23,32,51,0.07)] group-hover:shadow-[0_10px_24px_-4px_rgba(23,32,51,0.13)]",
					done && "text-emerald-700",
					locked && "text-[#7A869C]",
				)}
			>
				<Icon
					variant="filled"
					className={cn(
						"size-8 sm:size-10",
						busy && "motion-safe:animate-spin",
					)}
					strokeWidth={done && !busy ? 3 : 2}
				/>
			</span>
			<span className="wrap-anywhere min-w-0">
				<span
					className={cn(
						"mb-1 flex items-center gap-1.5 font-medium text-[13px] tabular-nums sm:mb-1.5",
						active ? "text-cobalt" : "text-[#5B6478]",
					)}
				>
					{t("home.continue.lessonOf", { current: index + 1, total })}
					{locked && <LockIcon className="size-3.5" />}
				</span>
				<bdi className="block font-semibold text-base leading-snug tracking-[-0.018em]">
					{lesson.title}
				</bdi>
				{!locked && (
					<span
						className={
							active && lesson.started
								? "mt-1 block font-medium text-[13px] text-cobalt"
								: "sr-only"
						}
					>
						{action}
					</span>
				)}
				{lesson.status === "current" && (
					<PersonalPractice personal={personal} />
				)}
			</span>
		</button>
	);
	return (
		<li className={offsets[index % offsets.length]}>
			{locked ? (
				<Popover>
					<PopoverTrigger asChild>{button}</PopoverTrigger>
					<PopoverContent
						sideOffset={10}
						collisionPadding={16}
						aria-label={lesson.title}
						className="max-w-[calc(100vw-2rem)] rounded-2xl border-ink/10 bg-white text-ink text-sm shadow-[0_12px_32px_-8px_rgba(23,32,51,.15)] motion-reduce:animate-none!"
					>
						<p className="font-semibold">{t(`journey.${lesson.kind}`)}</p>
						<p className="mt-1" dir="auto">
							{lesson.detail}
						</p>
						<p className="mt-3 flex items-start gap-2 text-[#5B6478] text-[13px]">
							<LockIcon className="mt-0.5 size-4" />
							{unlock}
						</p>
					</PopoverContent>
				</Popover>
			) : (
				button
			)}
		</li>
	);
}

export function Path({
	course,
	open,
	opening,
}: {
	course: Course;
	open: OpenLesson;
	opening?: string;
}) {
	const { t } = useTranslation("app");
	const [selected, setSelected] = useState<Section["code"]>();
	const section =
		course.sections.find((s) => s.code === (selected ?? course.level)) ??
		course.sections[0];
	const lessons = section.units.flatMap((unit) => unit.lessons);
	const revision = lessons.some((lesson) => lesson.status === "available");
	const complete = lessons.every((lesson) => lesson.status === "done");
	const preview = section.code !== course.level && !revision && !complete;
	const path = useRef<HTMLDivElement>(null);
	const previousLevel = useRef(section.code);

	useEffect(() => {
		const changed = previousLevel.current !== section.code;
		previousLevel.current = section.code;
		// Respect the router's initial scroll restoration when returning to Journey.
		if (!changed && window.scrollY > 0) return;
		const next = path.current?.querySelector<HTMLButtonElement>(
			"[aria-current=step]",
		);
		if (!next) return;
		const { top, bottom } = next.getBoundingClientRect();
		if (top < 64 || bottom > window.innerHeight - 96) {
			next.scrollIntoView({ block: "center" });
			if (changed) next.focus({ preventScroll: true });
		}
	}, [section.code]);

	return (
		<>
			<CourseHeader
				course={course}
				section={section}
				opening={!!opening}
				select={(code) => setSelected(code === course.level ? undefined : code)}
			/>
			{section.code !== course.level ? (
				<div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 rounded-2xl bg-white px-4 py-2 text-[#5B6478] text-sm">
					{revision
						? t("journey.revision")
						: complete
							? t("journey.levelComplete", { level: section.code })
							: t("journey.preview")}
					<Button
						variant="link"
						className="px-0"
						disabled={!!opening}
						onClick={() => setSelected(undefined)}
					>
						{t("journey.back")}
					</Button>
				</div>
			) : (
				!course.current && (
					<output
						tabIndex={-1}
						className="mt-6 block text-center font-medium text-cobalt"
					>
						{t("journey.finished")}
					</output>
				)
			)}
			<div ref={path} className="mt-10 grid gap-14 sm:mt-14 sm:gap-[72px]">
				{section.units.map((unit, index) => (
					<section key={unit.key} aria-labelledby={`unit-${unit.key}`}>
						<div className="mb-9 flex items-center gap-3 text-center sm:mb-12 sm:gap-7">
							<div className="h-px flex-1 bg-ink/8" />
							<div className="w-[82%] sm:w-[62%]">
								<h2
									id={`unit-${unit.key}`}
									className="text-balance font-semibold text-xl leading-6 tracking-[-0.03em]"
								>
									<span className="sr-only">
										{t("journey.unit", { number: index + 1 })}{" "}
									</span>
									<bdi>{unit.title}</bdi>
								</h2>
								<p
									className="mt-1.5 text-pretty text-[#5B6478] text-[13px] leading-[19px]"
									dir="auto"
								>
									{unit.description}
								</p>
							</div>
							<div className="h-px flex-1 bg-ink/8" />
						</div>
						<ol className={trail}>
							{unit.lessons.map((lesson, position) => (
								<LessonStep
									key={lesson.key}
									lesson={lesson}
									index={position}
									total={unit.lessons.length}
									personal={course.personal}
									preview={preview}
									open={open}
									opening={opening}
								/>
							))}
						</ol>
					</section>
				))}
			</div>
		</>
	);
}
