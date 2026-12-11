import type { CourseData, CourseLesson, CourseUnit } from "@/lib/api-types";

export const LESSON_ACTION_LABELS = {
	start: "Start lesson",
	resume: "Resume lesson",
	review: "Review lesson",
	upgrade: "Unlock with Pro",
};

export function getCurrentUnit(course: CourseData): CourseUnit | undefined {
	const units = course.units.filter((unit) => unit.lessons.length > 0);
	return (
		units.find((unit) =>
			unit.lessons.some(
				(lesson) => lesson.status === "current" && lesson.activeAttemptId,
			),
		) ??
		units.find((unit) => unit.status === "active") ??
		units.find((unit) =>
			unit.lessons.some((lesson) => lesson.status !== "completed"),
		) ??
		units[units.length - 1]
	);
}

export function getCurrentLesson(unit: CourseUnit): CourseLesson | undefined {
	const lessons = unit.lessons;
	return (
		lessons.find(
			(lesson) => lesson.status === "current" && lesson.activeAttemptId,
		) ??
		lessons.find((lesson) => lesson.status === "current") ??
		lessons.find((lesson) => lesson.status === "available") ??
		lessons.find((lesson) => lesson.status === "locked") ??
		lessons[lessons.length - 1]
	);
}

export function getLessonAction(lesson: CourseLesson) {
	if (lesson.status === "completed") {
		return lesson.replayAllowed ? "review" : "upgrade";
	}
	if (lesson.status === "locked") {
		return lesson.lockReason === "free_unit_locked" ||
			lesson.lockReason === "daily_new_lesson_limit"
			? "upgrade"
			: null;
	}
	return lesson.activeAttemptId ? "resume" : "start";
}

export function getLessonLockMessage(lesson: CourseLesson) {
	switch (lesson.lockReason) {
		case "daily_new_lesson_limit":
			return "Your next free lesson unlocks tomorrow.";
		case "free_unit_locked":
			return "This unit is included with Pro.";
		case "curriculum_locked":
			return "Complete the previous unit to unlock this lesson.";
		default:
			return lesson.status === "completed" && !lesson.replayAllowed
				? "Review this lesson with Pro."
				: null;
	}
}
