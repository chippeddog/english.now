import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Text, View } from "react-native";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CourseData, CourseLesson, CourseUnit } from "@/lib/api-types";
import { getCurrentUnit, getLessonAction } from "@/lib/course";
import { openOnWeb } from "@/lib/open-on-web";
import { useNativeBillingAvailable } from "@/lib/revenuecat";
import { useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { trpc } from "@/lib/trpc";
import { LessonTimeline } from "./components/lesson-timeline";
import { UnitStrip } from "./components/unit-strip";

function CoursePath({
	course,
	canUpgrade,
	onOpen,
}: {
	course: CourseData;
	canUpgrade: boolean;
	onOpen: (lesson: CourseLesson) => void;
}) {
	const [browsingId, setBrowsingId] = useState<string | null>(null);
	const current = getCurrentUnit(course);
	const selected =
		course.units.find((unit) => unit.id === browsingId) ??
		current ??
		course.units[0];
	const colors = useThemeColors();
	const completed = selected.lessons.filter(
		(lesson) => lesson.status === "completed",
	).length;
	const curriculumLocked =
		selected.lessons.length > 0 &&
		selected.lessons.every(
			(lesson) => lesson.lockReason === "curriculum_locked",
		);
	const courseComplete =
		course.units.some((unit) => unit.lessons.length > 0) &&
		course.units.every((unit) =>
			unit.lessons.every((lesson) => lesson.status === "completed"),
		);

	function selectUnit(unit: CourseUnit) {
		setBrowsingId(unit.id === current?.id ? null : unit.id);
	}

	return (
		<>
			<View className="mt-1 flex-row flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
				<Text className="shrink font-medium text-[16px] text-ink-muted">
					{course.title}
				</Text>
				<Text
					className="font-semibold text-[13px] text-accent"
					style={{ fontVariant: ["tabular-nums"] }}
				>
					{courseComplete ? "Course complete" : `${course.progress}% complete`}
				</Text>
			</View>
			<View className="mt-4">
				<UnitStrip
					units={course.units}
					selected={selected}
					onSelect={selectUnit}
				/>
			</View>
			<View className="mt-5 mb-4">
				<View className="flex-row items-center gap-2">
					<Text
						accessibilityRole="header"
						className="flex-1 font-bold text-[24px] text-ink leading-[29px] tracking-tight"
					>
						{selected.title}
					</Text>
					{selected.lessons.length > 0 ? (
						<View
							accessible
							accessibilityLabel={`${completed} of ${selected.lessons.length} lessons complete`}
							className="flex-row items-center gap-1.5 rounded-full bg-surface px-2.5 py-1"
						>
							<Ionicons
								name={
									completed === selected.lessons.length
										? "checkmark-circle"
										: "flag-outline"
								}
								size={13}
								color={
									completed === selected.lessons.length
										? colors.success
										: colors.inkMuted
								}
							/>
							<Text
								className="font-semibold text-[12px] text-ink-muted"
								style={{ fontVariant: ["tabular-nums"] }}
							>
								{completed}/{selected.lessons.length}
							</Text>
						</View>
					) : null}
				</View>
				{curriculumLocked || selected.description ? (
					<Text className="mt-1.5 text-[15px] text-ink-muted leading-[21px]">
						{curriculumLocked
							? "Complete the previous unit to unlock these lessons."
							: selected.description}
					</Text>
				) : null}
			</View>
			{selected.lessons.length > 0 ? (
				<LessonTimeline
					key={selected.id}
					unit={selected}
					canUpgrade={canUpgrade}
					onOpen={onOpen}
				/>
			) : (
				<Text className="text-ink-muted">
					Lessons for this unit haven’t been published yet.
				</Text>
			)}
		</>
	);
}

export function Journey() {
	const router = useRouter();
	const colors = useThemeColors();
	const canUpgrade = useNativeBillingAvailable();
	const {
		data: course,
		isPending,
		isError,
		isRefetching,
		refetch,
	} = useQuery(trpc.content.getCourse.queryOptions());
	const refresh = useCallback(() => {
		void refetch({ cancelRefetch: false });
	}, [refetch]);

	useFocusEffect(
		useCallback(() => {
			refresh();
			const listener = AppState.addEventListener("change", (state) => {
				if (state === "active") refresh();
			});
			return () => listener.remove();
		}, [refresh]),
	);

	async function openCoursePage(path: string) {
		try {
			const result = await openOnWeb(path);
			if (result.type !== "opened") refresh();
		} catch {
			showMessage("Couldn't open the course", "Please try again.");
		}
	}

	function openLesson(lesson: CourseLesson) {
		const action = getLessonAction(lesson);
		if (action === "upgrade") {
			if (canUpgrade) router.push("/upgrade");
		} else if (action) {
			void openCoursePage(`/lesson/${lesson.id}`);
		}
	}

	return (
		<TabScreen refreshing={isRefetching} onRefresh={refresh}>
			<View className="mx-auto w-full max-w-2xl pt-1">
				<Text
					accessibilityRole="header"
					className="font-bold text-[34px] text-ink tracking-tight"
				>
					Journey
				</Text>
				{isPending ? (
					<View
						className="mt-3 gap-4"
						accessible
						accessibilityLabel="Loading your course"
					>
						<Skeleton className="h-4 w-1/2 bg-track" />
						<Skeleton className="mt-2 h-2 w-full bg-track" />
						<Skeleton className="mt-4 h-6 w-2/3 bg-track" />
						<Skeleton className="ml-9 h-48 rounded-[24px] bg-track" />
					</View>
				) : course?.units.length ? (
					<CoursePath
						key={course.enrollmentId}
						course={course}
						canUpgrade={canUpgrade}
						onOpen={openLesson}
					/>
				) : (
					<View className="mt-6 items-center gap-3 rounded-3xl border border-line bg-surface px-6 py-8">
						<Ionicons
							name={isError ? "cloud-offline-outline" : "map-outline"}
							size={32}
							color={colors.accent}
						/>
						<Text className="text-center font-semibold text-ink text-lg">
							{isError
								? "Couldn't load your course"
								: "Your journey starts here"}
						</Text>
						<Text className="mb-1 text-center text-ink-muted text-sm">
							{isError
								? "Check your connection and try again."
								: "Choose a course to see your units and lessons."}
						</Text>
						<Button
							label={isError ? "Try again" : "Browse levels"}
							size="sm"
							onPress={
								isError ? refresh : () => void openCoursePage("/lessons")
							}
						/>
					</View>
				)}
			</View>
		</TabScreen>
	);
}
