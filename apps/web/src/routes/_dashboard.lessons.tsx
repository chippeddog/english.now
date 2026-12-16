import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { LessonDetailDrawer } from "@/components/lessons/lesson-detail-drawer";
import { resolveLessonType } from "@/components/lessons/lesson-type-config";
import {
	type LevelSummary,
	LevelSwitcher,
} from "@/components/lessons/level-switcher";
import { UnitCard } from "@/components/lessons/unit-card";
import { Switch } from "@/components/ui/switch";
import type {
	CefrLevel,
	LessonDetail,
	LessonStatus,
	LessonTreeLesson,
	LessonTreeUnit,
	UnitStatus,
} from "@/types/lesson";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/lessons")({
	component: RouteComponent,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.lessons),
			},
		],
	}),
});

const CEFR_LABELS: Record<CefrLevel, string> = {
	A1: "Beginner",
	A2: "Elementary",
	B1: "Intermediate",
	B2: "Upper-Intermediate",
	C1: "Advanced",
	C2: "Proficiency",
};

const NEXT_CEFR_LEVEL: Partial<Record<CefrLevel, CefrLevel>> = {
	A1: "A2",
	A2: "B1",
	B1: "B2",
	B2: "C1",
	C1: "C2",
};

function FooterMessage({ message }: { message: string }) {
	return (
		<div className="flex justify-center py-6">
			<div className="rounded-full bg-neutral-100 px-5 py-2.5 text-muted-foreground text-sm">
				{message}
			</div>
		</div>
	);
}

function LearningPathOverview({
	summary,
	units,
}: {
	summary: LevelSummary;
	units: LessonTreeUnit[];
}) {
	const { t } = useTranslation("app");
	const nextLevel = NEXT_CEFR_LEVEL[summary.level];

	return (
		<section className="border-border/70 border-b pb-6">
			<div className="flex justify-between gap-5 lg:items-end">
				<div className="min-w-0">
					<h1 className="font-bold font-lyon text-2xl tracking-tight md:text-3xl">
						{t("nav.lessons")}
					</h1>
					<p className="mt-3 max-w-2xl text-muted-foreground text-sm leading-6 md:text-base">
						A guided route from {CEFR_LABELS[summary.level]}{" "}
						{nextLevel ? `to ${nextLevel}` : "to fluency"} - {units.length}{" "}
						units, each unlocking the next. You're {summary.progressPercent}%
						through.
					</p>
				</div>
				<div className="shrink-0 text-right">
					<p className="font-bold text-xl tracking-tight">
						{summary.completedLessons}/{summary.totalLessons}
					</p>
					<p className="mt-1 text-muted-foreground text-xs">lessons done</p>
				</div>
			</div>
		</section>
	);
}

function RouteComponent() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { openDialog } = useUpgradeDialog();

	const { data: levels } = useQuery(
		trpc.content.listEnrollments.queryOptions(),
	);

	const primaryLevel = useMemo<CefrLevel | null>(
		() => levels?.find((l) => l.isPrimary)?.level ?? null,
		[levels],
	);

	const [selectedLevel, setSelectedLevel] = useState<CefrLevel | null>(null);

	// Default selection syncs to the user's primary level the first time the
	// list loads, then falls back to the first available level if none is
	// primary.
	useEffect(() => {
		if (selectedLevel || !levels) return;
		const fallback =
			primaryLevel ??
			levels.find((l) => l.enrollmentId)?.level ??
			levels.find((l) => l.courseVersionId)?.level ??
			null;
		if (fallback) setSelectedLevel(fallback);
	}, [levels, primaryLevel, selectedLevel]);

	const activeLevel = selectedLevel ?? primaryLevel;

	const { data: courseData, isLoading } = useQuery({
		...trpc.content.getCourse.queryOptions(
			activeLevel ? { level: activeLevel } : undefined,
		),
		enabled: Boolean(activeLevel),
	});

	const setActiveMutation = useMutation(
		trpc.content.setActiveLevel.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.content.listEnrollments.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.content.getCourse.queryKey(),
				});
			},
		}),
	);

	const units = useMemo<LessonTreeUnit[]>(() => {
		if (!courseData?.units) return [];
		return courseData.units.map((u) => ({
			id: u.id,
			title: u.title,
			status: u.status as UnitStatus,
			progress: u.progress,
			lockReason: (u as typeof u & { lockReason?: string | null }).lockReason,
			unlockMessage:
				(u as typeof u & { unlockMessage?: string | undefined })
					.unlockMessage ??
				(u.status === "locked"
					? "Complete previous units to unlock"
					: undefined),
			lessons: u.lessons.map((l) => {
				const apiLesson = l as typeof l & { lessonType?: string };
				return {
					id: l.id,
					title: l.title,
					subtitle: l.subtitle ?? "",
					type: resolveLessonType(apiLesson.lessonType, l.type),
					status: l.status as LessonStatus,
					progress: l.progress,
					estimatedMinutes:
						(l as typeof l & { estimatedMinutes?: number | null })
							.estimatedMinutes ?? null,
					lockReason: (l as typeof l & { lockReason?: string | null })
						.lockReason,
					replayAllowed: (l as typeof l & { replayAllowed?: boolean })
						.replayAllowed,
					detail: (l.content as LessonDetail) ?? {
						description: "",
						grammarPoints: [],
						vocabulary: [],
					},
				};
			}),
		}));
	}, [courseData]);

	const [collapsedUnits, setCollapsedUnits] = useState<Set<string>>(new Set());
	const [showCompletedUnits, setShowCompletedUnits] = useState(false);
	const [selectedLesson, setSelectedLesson] = useState<LessonTreeLesson | null>(
		null,
	);
	const [dialogOpen, setDialogOpen] = useState(false);

	useEffect(() => {
		if (units.length > 0) {
			setCollapsedUnits(
				new Set(units.filter((u) => u.status === "completed").map((u) => u.id)),
			);
		}
	}, [units]);

	const visibleUnits = useMemo(
		() => units.filter((unit) => unit.status !== "completed"),
		[units],
	);
	const completedUnits = useMemo(
		() => units.filter((unit) => unit.status === "completed"),
		[units],
	);
	const displayedUnits = showCompletedUnits ? units : visibleUnits;

	const selectedLevelSummary: LevelSummary | null = useMemo(() => {
		if (!levels || !activeLevel) return null;
		return levels.find((l) => l.level === activeLevel) ?? null;
	}, [levels, activeLevel]);

	const handleSelectLevel = (level: LevelSummary) => {
		if (level.status === "unavailable") return;

		if (level.requiresUpgrade && !level.enrollmentId) {
			openDialog();
			return;
		}

		setSelectedLevel(level.level);
		setActiveMutation.mutate({ level: level.level });
	};

	const handleSelectLesson = (lesson: LessonTreeLesson) => {
		if (
			lesson.status === "locked" &&
			(lesson.lockReason === "free_unit_locked" ||
				lesson.lockReason === "daily_new_lesson_limit")
		) {
			openDialog();
			return;
		}

		if (lesson.status === "current" || lesson.status === "available") {
			navigate({ to: "/lesson/$lessonId", params: { lessonId: lesson.id } });
			return;
		}

		setSelectedLesson(lesson);
		setDialogOpen(true);
	};

	const handleCloseDialog = () => {
		setDialogOpen(false);
		setSelectedLesson(null);
	};

	const toggleUnitCollapse = (unitId: string) => {
		setCollapsedUnits((prev) => {
			const next = new Set(prev);
			if (next.has(unitId)) {
				next.delete(unitId);
			} else {
				next.add(unitId);
			}
			return next;
		});
	};

	if (!levels || (activeLevel && isLoading)) {
		return (
			<div className="flex min-h-[50vh] items-center justify-center">
				<Loader className="size-5 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<div className="min-h-screen">
			<div className="container relative z-10 mx-auto max-w-2xl px-4 py-6 pt-8">
				<div className="mb-6">
					{courseData && units.length > 0 && selectedLevelSummary ? (
						<LearningPathOverview
							summary={selectedLevelSummary}
							units={units}
						/>
					) : (
						<h1 className="font-bold font-lyon text-3xl tracking-tight md:text-3xl">
							{t("nav.lessons")}
						</h1>
					)}
				</div>

				<div className="mb-6">
					<LevelSwitcher
						levels={levels}
						selectedLevel={activeLevel ?? "A1"}
						onSelect={handleSelectLevel}
					/>
				</div>

				{!courseData || units.length === 0 ? (
					<div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-center">
						<p className="text-muted-foreground">
							No lessons available for this level yet.
						</p>
						<p className="text-muted-foreground text-sm">
							Pick another level above or complete onboarding to generate your
							learning path.
						</p>
					</div>
				) : (
					<div className="space-y-4">
						{displayedUnits.map((u) => (
							<UnitCard
								key={u.id}
								unit={u}
								onSelectLesson={handleSelectLesson}
								isCollapsed={collapsedUnits.has(u.id)}
								onToggleCollapse={() => toggleUnitCollapse(u.id)}
							/>
						))}

						{completedUnits.length > 0 && (
							<section className="flex items-center justify-between px-4 py-3">
								<p className="font-medium text-sm">Show completed units</p>
								<Switch
									checked={showCompletedUnits}
									onCheckedChange={setShowCompletedUnits}
									aria-label="Show completed units"
								/>
							</section>
						)}

						<FooterMessage message="Finish these lessons to receive new material." />
					</div>
				)}
			</div>
			<LessonDetailDrawer
				lesson={selectedLesson}
				open={dialogOpen}
				onClose={handleCloseDialog}
				onStart={(lesson) => {
					handleCloseDialog();
					navigate({
						to: "/lesson/$lessonId",
						params: { lessonId: lesson.id },
					});
				}}
			/>
		</div>
	);
}
