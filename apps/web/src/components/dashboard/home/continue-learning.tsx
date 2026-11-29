import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import type { inferRouterOutputs } from "@trpc/server";
import { Clock, Lock } from "lucide-react";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CefrBadge, ProgressBar } from "./shared";

type Course = NonNullable<
	inferRouterOutputs<AppRouter>["content"]["getCourse"]
>;
type Unit = Course["units"][number];
type Lesson = Unit["lessons"][number];

const NAVY_SURFACE =
	"bg-[radial-gradient(120%_150%_at_100%_0%,#3479D7_0%,#20264F_34%,#181633_64%)]";

function findCurrent(course: Course) {
	const unitIndex = Math.max(
		0,
		course.units.findIndex((unit) => unit.status === "active"),
	);
	const unit = course.units[unitIndex];
	if (!unit) return null;

	const lessonIndex = (() => {
		const current = unit.lessons.findIndex(
			(lesson) => lesson.status === "current",
		);
		if (current >= 0) return current;
		const available = unit.lessons.findIndex(
			(lesson) => lesson.status === "available",
		);
		if (available >= 0) return available;
		const locked = unit.lessons.findIndex(
			(lesson) => lesson.status === "locked",
		);
		return locked >= 0 ? locked : unit.lessons.length - 1;
	})();
	const lesson = unit.lessons[lessonIndex] ?? null;
	const nextLesson =
		unit.lessons[lessonIndex + 1] ??
		course.units[unitIndex + 1]?.lessons[0] ??
		null;

	return { unit, unitIndex, lesson, lessonIndex, nextLesson };
}

export default function ContinueLearning({
	course,
	isLoading,
	className,
}: {
	course: Course | null;
	isLoading: boolean;
	className?: string;
}) {
	const { t } = useTranslation("app");

	if (isLoading) {
		return (
			<section
				aria-busy="true"
				className={cn(
					"min-h-[248px] animate-pulse rounded-2xl",
					NAVY_SURFACE,
					className,
				)}
			/>
		);
	}

	const current = course ? findCurrent(course) : null;

	return (
		<section
			className={cn(
				"relative isolate flex min-h-[248px] flex-col overflow-hidden rounded-2xl p-6 text-white md:p-7",
				NAVY_SURFACE,
				className,
			)}
		>
			<LogoMark className="-z-10 sm:-right-6 sm:-bottom-8 pointer-events-none absolute top-3 right-3 size-14 sm:top-auto sm:size-44 sm:opacity-90 md:size-52" />
			<div
				aria-hidden="true"
				className="-z-10 pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_0_0_1px_rgba(65,147,255,0.22)]"
			/>

			{course && current?.lesson ? (
				<CurrentLesson
					course={course}
					unit={current.unit}
					unitIndex={current.unitIndex}
					lesson={current.lesson}
					lessonIndex={current.lessonIndex}
					nextLesson={current.nextLesson}
				/>
			) : (
				<div className="flex max-w-sm flex-1 flex-col justify-center">
					<h2 className="font-semibold text-2xl tracking-[-0.015em]">
						{t("home.continue.emptyTitle")}
					</h2>
					<p className="mt-2 text-white/70 leading-[1.55]">
						{t("home.continue.emptyBody")}
					</p>
					<Button
						asChild
						className="mt-6 h-10 w-fit rounded-[10px] bg-white px-5 text-[#172033] hover:bg-white/90"
					>
						<Link to="/courses">{t("home.continue.emptyCta")}</Link>
					</Button>
				</div>
			)}
		</section>
	);
}

function CurrentLesson({
	course,
	unit,
	unitIndex,
	lesson,
	lessonIndex,
	nextLesson,
}: {
	course: Course;
	unit: Unit;
	unitIndex: number;
	lesson: Lesson;
	lessonIndex: number;
	nextLesson: Lesson | null;
}) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	const isLocked = lesson.status === "locked";
	const isCompleted = lesson.status === "completed";

	const ctaLabel = isCompleted
		? t("home.continue.review")
		: lesson.activeAttemptId
			? t("home.continue.resume")
			: t("home.continue.start");

	return (
		<div className="flex max-w-md flex-1 flex-col">
			<div className="flex items-center gap-2.5 pr-14 sm:pr-0">
				<CefrBadge
					level={course.level}
					className="bg-white/12 text-white backdrop-blur-sm"
				/>
				<p className="truncate text-sm text-white/70">
					{t("home.continue.unit", { number: unitIndex + 1 })}
					<span className="mx-1.5 text-white/40" aria-hidden="true">
						/
					</span>
					{unit.title}
				</p>
			</div>

			<h2 className="mt-5 font-semibold text-[1.625rem] leading-[1.2] tracking-[-0.02em]">
				{lesson.title}
			</h2>
			{lesson.subtitle ? (
				<p className="mt-1.5 line-clamp-2 text-white/70 leading-[1.55]">
					{lesson.subtitle}
				</p>
			) : null}

			<div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/70">
				<span>
					{t("home.continue.lessonOf", {
						current: lessonIndex + 1,
						total: unit.lessons.length,
					})}
				</span>
				{lesson.estimatedMinutes ? (
					<span className="flex items-center gap-1.5">
						<Clock className="size-3.5" />
						{t("home.continue.minutes", { count: lesson.estimatedMinutes })}
					</span>
				) : null}
			</div>

			<div className="mt-5 max-w-xs">
				<ProgressBar
					value={unit.progress}
					label={t("home.continue.unitProgress", { percent: unit.progress })}
					trackClassName="bg-white/12"
					fillClassName="bg-[linear-gradient(90deg,#4193FF,#8CC2FF)]"
				/>
				<p className="mt-2 text-white/60 text-xs">
					{t("home.continue.unitProgress", { percent: unit.progress })}
				</p>
			</div>

			<div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
				{isLocked ? (
					lesson.lockReason === "free_unit_locked" ? (
						<Button
							type="button"
							variant="gradientBlue"
							onClick={openDialog}
							className="h-10 rounded-[10px] px-5 text-sm"
						>
							<Lock className="size-4" />
							{t("home.continue.unlockPro")}
						</Button>
					) : (
						<p className="flex h-10 items-center gap-2 rounded-[10px] bg-white/10 px-4 text-sm text-white/80">
							<Lock className="size-4" />
							{t("home.continue.lockedDaily")}
						</p>
					)
				) : (
					<Button
						asChild
						className="h-10 rounded-[10px] bg-white px-5 text-[#172033] hover:bg-white/90 focus-visible:ring-white/40"
					>
						<Link to="/lesson/$lessonId" params={{ lessonId: lesson.id }}>
							{ctaLabel}
						</Link>
					</Button>
				)}
				<Link
					to="/lessons"
					className="rounded-[10px] px-3 py-2 font-medium text-sm text-white/80 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-[3px] focus-visible:ring-white/40"
				>
					{t("home.continue.allLessons")}
				</Link>
			</div>

			{nextLesson && !isLocked ? (
				<p className="mt-4 truncate text-white/50 text-xs">
					{t("home.continue.upNext", { title: nextLesson.title })}
				</p>
			) : null}
		</div>
	);
}
