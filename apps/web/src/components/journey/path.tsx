import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import type { inferRouterOutputs } from "@trpc/server";
import {
	BookOpen,
	Check,
	ChevronDown,
	CircleCheck,
	Flag,
	LockKeyhole,
	MessagesSquare,
	NotebookPen,
	Play,
	RotateCcw,
	SpellCheck,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GrammarBank } from "./grammar-bank";

export type Course = inferRouterOutputs<AppRouter>["journey"]["get"];
export type Lesson = inferRouterOutputs<AppRouter>["journey"]["start"];
type Section = Course["sections"][number];
type Unit = Section["units"][number];
type Item = Unit["lessons"][number];

function LevelBanner({
	course,
	section,
	select,
}: {
	course: Course;
	section: Section;
	select: (code: Section["code"]) => void;
}) {
	const { t } = useTranslation("app");
	const lessons = section.units.flatMap((unit) => unit.lessons);
	const done = lessons.filter((l) => l.status === "done").length;
	return (
		<section className="mb-4 overflow-hidden rounded-3xl bg-[#EEF7FF] ring-1 ring-[#172033]/[.06] sm:mb-7">
			<div className="relative isolate flex min-h-40 flex-col items-start justify-center gap-2 overflow-hidden px-5 py-4 sm:min-h-52 sm:gap-3 sm:px-8">
				<img
					className="-z-10 rtl:-scale-x-100 -end-8 pointer-events-none absolute bottom-0 h-full w-[96%] object-cover object-right sm:end-0 sm:w-auto sm:max-w-[70%]"
					src="/images/journey-coast.svg"
					alt=""
				/>
				<div className="-z-10 absolute inset-0 bg-linear-to-r from-30% from-[#EEF7FF] via-50% via-[#EEF7FF]/90 to-[75%] to-transparent sm:hidden rtl:bg-linear-to-l" />
				<p className="font-medium text-[#0062CC] text-[13px] sm:text-sm">
					{t(`journey.goal.${course.goal}`, {
						defaultValue: t("journey.goal.personal"),
					})}
				</p>
				<h2 className="w-[60%] text-balance font-semibold text-[23px] leading-[1.14] tracking-[-0.035em] sm:text-[32px]">
					{section.code} {section.name}
				</h2>
				<div className="w-[52%] max-w-64">
					<p className="font-medium text-[#435573] text-[13px] tabular-nums leading-5 sm:text-sm">
						{t("journey.completed", { done, count: lessons.length })}
					</p>
					<div className="mt-2.5 flex gap-1" aria-hidden>
						{section.units.map((unit) => (
							<div
								className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#CFDFEF]"
								key={unit.key}
							>
								<div
									className="h-full rounded-full bg-[#1D92FB] motion-safe:transition-[width]"
									style={{
										width: `${(100 * unit.lessons.filter((l) => l.status === "done").length) / unit.lessons.length}%`,
									}}
								/>
							</div>
						))}
					</div>
				</div>
			</div>
			<fieldset
				aria-label={t("journey.level")}
				className="flex items-center gap-1 bg-white p-1.5"
			>
				{course.sections.map((s) => (
					<button
						key={s.code}
						type="button"
						aria-label={`${s.code} ${s.name}`}
						title={s.name}
						aria-pressed={section.code === s.code}
						onClick={() => select(s.code)}
						className={cn(
							"inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-2xl font-semibold text-[14px] focus-visible:outline-[#007AFF]",
							section.code === s.code
								? "bg-[#E6F3FF] text-[#0062CC]"
								: "text-[#5B6478] hover:bg-[#F5F7FA]",
						)}
					>
						{s.code}
						{s.code === course.level && course.current ? (
							<span
								aria-hidden
								className="size-1.5 rounded-full bg-[#007AFF]"
							/>
						) : s.units.every((u) =>
								u.lessons.every((l) => l.status === "done"),
							) ? (
							<Check aria-hidden className="size-3.5 text-emerald-700" />
						) : null}
					</button>
				))}
			</fieldset>
		</section>
	);
}

function PersonalPractice({ personal }: { personal: Course["personal"] }) {
	const { t } = useTranslation("app");
	const items = [
		[BookOpen, personal.word, t("journey.word")],
		[MessagesSquare, personal.correction, t("journey.conversation")],
		[NotebookPen, personal.grammar, t("journey.bank")],
	] as const;
	if (!items.some(([, value]) => value)) return null;
	return (
		<div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[#435573] text-[13px]">
			{items.map(([Icon, value, label]) =>
				value ? (
					<span
						key={label}
						className="inline-flex min-w-0 items-center gap-1.5"
					>
						<Icon className="size-3.5 shrink-0 text-[#0062CC]" aria-hidden />
						<span className="truncate">
							{label} ·{" "}
							<strong className="font-medium text-[#172033]">{value}</strong>
						</span>
					</span>
				) : null,
			)}
		</div>
	);
}

const icons = {
	first: BookOpen,
	second: SpellCheck,
	workshop: MessagesSquare,
	checkpoint: Flag,
};
function LessonRow({
	lesson,
	course,
	open,
}: {
	lesson: Item;
	course: Course;
	open: (key: string) => void;
}) {
	const { t } = useTranslation("app");
	const active = lesson.status === "current" || lesson.status === "available";
	const done = lesson.status === "done";
	const Icon = done ? Check : icons[lesson.kind];
	return (
		<li
			aria-current={active ? "step" : undefined}
			className="group relative flex gap-3 pb-2 last:pb-0 sm:gap-5"
		>
			<div className="relative flex w-10 shrink-0 justify-center" aria-hidden>
				<div
					className={cn(
						"-bottom-6 absolute top-10 w-[2px] group-last:hidden",
						done ? "bg-[#70B2F5]" : "bg-[#E3EAF2]",
					)}
				/>
				<div
					className={cn(
						"relative mt-3 flex size-10 items-center justify-center rounded-full ring-4 ring-white",
						done
							? "bg-[#E0F6EB] text-emerald-700"
							: active
								? "bg-[#0062CC] text-white shadow-[inset_0_2px_3px_rgba(255,255,255,.3)]"
								: "bg-[#F1F4F8] text-[#68778E]",
					)}
				>
					<Icon className="size-[19px]" />
				</div>
			</div>
			<div
				className={cn(
					"flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl px-2 sm:px-5",
					active
						? "flex-wrap bg-[#F3F9FF] px-4 py-4 ring-1 ring-[#1D92FB]/20 sm:flex-nowrap sm:py-5"
						: "min-h-[64px] py-2",
				)}
			>
				<div className="min-w-0">
					<div
						className={cn(
							"mb-0.5 font-medium text-[13px]",
							active ? "text-[#0062CC]" : "text-[#5B6478]",
						)}
					>
						{t(`journey.${lesson.kind}`)}
					</div>
					<h4
						className={cn(
							"text-balance font-semibold leading-tight tracking-[-.02em]",
							active ? "text-xl" : "text-[#35435C] text-[16px]",
						)}
					>
						{lesson.title}
					</h4>
					{active && (
						<>
							<p className="mt-1.5 max-w-[44ch] text-[#5B6478] text-[14px] leading-[1.5]">
								{lesson.detail}
							</p>
							{lesson.status === "current" && (
								<PersonalPractice personal={course.personal} />
							)}
						</>
					)}
				</div>
				{active ? (
					<Button
						onClick={() => open(lesson.key)}
						className="h-11 w-full rounded-full bg-[#0062CC] px-5 font-semibold text-white hover:bg-[#0056B3] sm:w-auto"
					>
						<Play aria-hidden className="size-3.5 fill-current" />
						{t(lesson.started ? "journey.resume" : "journey.begin")}
					</Button>
				) : done ? (
					<Button
						onClick={() => open(lesson.key)}
						variant="ghost"
						className="h-11 rounded-xl px-2 text-[#0062CC]"
					>
						<RotateCcw />
						{t("journey.review")}
					</Button>
				) : (
					<LockKeyhole
						aria-label={t("journey.locked")}
						className="size-4 shrink-0 text-[#8892A4]"
					/>
				)}
			</div>
		</li>
	);
}

function UnitRow({
	index,
	unit,
	course,
	open,
	expanded,
}: {
	index: number;
	unit: Unit;
	course: Course;
	open: (key: string) => void;
	expanded: boolean;
}) {
	const { t } = useTranslation("app");
	const [show, setShow] = useState(expanded);
	const count = unit.lessons.filter((l) => l.status === "done").length;
	return (
		<section className="border-[#172033]/10 border-b pb-4 last:border-0">
			<h3>
				<button
					className="flex min-h-16 w-full items-center gap-3 rounded-xl py-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
					type="button"
					onClick={() => setShow(!show)}
					aria-expanded={show}
				>
					<span className="min-w-0 flex-1">
						<span className="font-medium text-[#5B6478] text-[13px]">
							{t("journey.unit", { number: index + 1 })}
						</span>
						<span className="mt-0.5 block font-semibold text-[22px] leading-tight tracking-[-.03em]">
							{unit.title}
						</span>
					</span>
					{count === unit.lessons.length ? (
						<CircleCheck className="size-5 text-emerald-700" />
					) : (
						<span className="font-medium text-[#5B6478] text-sm tabular-nums">
							{count}/{unit.lessons.length}
						</span>
					)}
					<ChevronDown
						aria-hidden
						className={cn(
							"size-5 text-[#5B6478] motion-safe:transition-transform",
							show && "rotate-180",
						)}
					/>
				</button>
			</h3>
			{show && (
				<ol className="mt-3 px-0.5">
					{unit.lessons.map((lesson) => (
						<LessonRow key={lesson.key} {...{ lesson, course, open }} />
					))}
				</ol>
			)}
		</section>
	);
}

export function Path({
	course,
	open,
}: {
	course: Course;
	open: (key: string) => void;
}) {
	const { t } = useTranslation("app");
	const [selected, setSelected] = useState<Section["code"]>();
	const section =
		course.sections.find((s) => s.code === (selected ?? course.level)) ??
		course.sections[0];
	const current = section.units.findIndex((u) =>
		u.lessons.some((l) => l.status === "current" || l.status === "available"),
	);
	return (
		<>
			<header className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
				<h1 className="font-geist-serif text-[32px] leading-tight tracking-[-0.035em] sm:text-4xl">
					{t("journey.title")}
				</h1>
				<GrammarBank due={course.due} />
			</header>
			<LevelBanner
				course={course}
				section={section}
				select={(code) => setSelected(code === course.level ? undefined : code)}
			/>
			{section.code !== course.level && (
				<div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F7FA] px-4 py-2 text-[#5B6478] text-sm">
					{current >= 0
						? t("journey.revision")
						: section.units.every((u) =>
									u.lessons.every((l) => l.status === "done"),
								)
							? t("journey.levelComplete", { level: section.code })
							: t("journey.preview")}
					<Button
						variant="link"
						className="px-0 text-[#0062CC]"
						onClick={() => setSelected(undefined)}
					>
						{t("journey.back")}
					</Button>
				</div>
			)}
			{!course.current && section.code === course.level && (
				<p className="mb-5 font-medium text-[#0062CC]">
					{t("journey.finished")}
				</p>
			)}
			<div className="grid gap-3">
				{section.units.map((unit, index) => (
					<UnitRow
						key={`${unit.key}-${current}`}
						{...{ unit, index, course, open }}
						expanded={index === Math.max(0, current)}
					/>
				))}
			</div>
		</>
	);
}
