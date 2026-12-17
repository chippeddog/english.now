import type { JourneyProgress } from "@english.now/db";
import { describe, expect, it } from "vitest";
import { type Lesson, type Material, planCourse, planLesson } from "./planner";
import {
	buildLesson,
	gradeStep,
	parseExample,
	presentLesson,
} from "./practice";
import { levels, units } from "./syllabus";

const profile = {
	level: "intermediate",
	goal: "travel",
	interests: ["music"],
	focusAreas: ["grammar"],
	dailyGoal: 10,
};
const empty: Material = { terms: [], patterns: [], reviews: [] };
const word = {
	id: "w",
	kind: "word" as const,
	text: "affordable",
	meaning: "Not too expensive",
	example: null,
	due: new Date(),
};
const pattern = {
	name: "Past tense",
	sourceId: "a",
	sessionId: "s",
	source: "I go yesterday.",
	correction: "I went yesterday.",
	explanation: "Use the past.",
	due: true,
};
const material: Material = {
	terms: [word],
	patterns: [pattern],
	reviews: [
		{
			id: "r",
			grammarTopicId: "g",
			itemSnapshot: {
				id: "r",
				ruleTitle: "Articles",
				type: "multiple_choice",
				prompt: "___ apple",
				correctAnswer: "an",
				options: ["an", "a"],
				difficulty: "easy",
				phase: "controlled",
				explanation: "A vowel sound.",
			},
		},
	],
};
const course = planCourse(profile, []);
const all = course.sections.flatMap((s) =>
	s.chapters.flatMap((c) => c.lessons),
);
function progress(lesson: Lesson, m: Material = empty): JourneyProgress {
	return {
		userId: "user",
		lessonKey: lesson.key,
		plan: planLesson(lesson, profile, [], m),
		step: 0,
		missed: [],
		revision: 0,
		updatedAt: new Date(),
		completedAt: null,
	};
}

describe("Journey course", () => {
	it("starts at the selected CEFR level, personalizes workshops and retains prerequisite order", () => {
		expect(course.next?.unit.level).toBe("B1");
		expect(course.next?.scene).toBe("cafe");
		expect(course.sections[2]?.chapters[1]?.lessons[2]?.scene).toBe("music");
		expect(all.filter((l) => l.status === "current")).toHaveLength(1);
		expect(all.find((l) => l.unit.level === "B2")?.status).toBe("locked");
		expect(
			planCourse({ ...profile, level: "C1", goal: "career" }, []).next?.scene,
		).toBe("project");
		const complete = all
			.filter((l) => l.unit.level === "B1")
			.map((l) => ({ ...progress(l), completedAt: new Date() }));
		expect(planCourse(profile, complete).next?.unit.level).toBe("B2");
		expect(
			planCourse(
				profile,
				all.map((l) => ({ ...progress(l), completedAt: new Date() })),
			).next,
		).toBeUndefined();
	});
	it("all lessons and checkpoints are playable from scratch with no duplicate keys", () => {
		expect(new Set(all.map((l) => l.key)).size).toBe(96);
		for (const level of Object.keys(levels))
			expect(units.filter((u) => u.level === level)).toHaveLength(4);
		for (const lesson of all) {
			let row = progress(lesson);
			const built = buildLesson(lesson, row.plan, empty);
			expect(
				new Set(built.tasks.map((t) => t.mode)).size,
			).toBeGreaterThanOrEqual(4);
			for (const task of built.tasks) {
				expect(task.answer.trim()).not.toBe("");
				expect(task.line).not.toMatch(/[[\]]/);
				if (task.options && task.mode !== "order") {
					expect(task.options).toContain(task.answer);
					expect(new Set(task.options).size).toBe(task.options.length);
				}
				const result = gradeStep(
					row,
					built,
					task.mode === "speak" ? { remembered: true } : { text: task.answer },
				);
				expect(result?.feedback.correct).toBe(true);
				row = { ...row, ...result?.update };
			}
			expect(row.completedAt).toBeInstanceOf(Date);
			expect(presentLesson(lesson, row, built).task).toBeNull();
			expect(gradeStep(row, built, { text: "skip" })).toBeUndefined();
		}
	});
	it("turns a real grammar error into a playable bank card and requires a delayed retry", () => {
		const lesson = course.next as Lesson;
		let state = progress(lesson);
		const built = buildLesson(lesson, state.plan, empty);
		const first = parseExample(lesson.unit.first.examples[1]);
		expect(gradeStep(state, built, { remembered: true })).toBeUndefined();
		expect(gradeStep(state, built, { text: "skip" })).toBeUndefined();
		const result = gradeStep(state, built, { text: first.other });
		expect(result?.grammar?.item).toMatchObject({
			prompt: first.prompt,
			correctAnswer: first.answer,
			type: "multiple_choice",
		});
		expect(result?.update.missed).toEqual([0]);
		state = { ...state, ...result?.update, step: built.tasks.length };
		expect(
			gradeStep(state, built, { text: first.other })?.feedback.advances,
		).toBe(false);
		expect(
			gradeStep(state, built, { text: first.other })?.grammar,
		).toBeUndefined();
		expect(
			gradeStep(state, built, { text: first.answer })?.update.completedAt,
		).toBeInstanceOf(Date);
	});
	it("pins personal material, respects the time goal, and falls back in place on removal", () => {
		const lesson = course.next as Lesson;
		const row = progress(lesson, material);
		const built = buildLesson(lesson, row.plan, material);
		expect(built.tasks.map((t) => t.source)).toEqual(
			expect.arrayContaining([
				"Your vocabulary",
				"Your grammar bank",
				"Your conversation",
			]),
		);
		const removed = buildLesson(lesson, row.plan, empty);
		expect(removed.tasks.length).toBe(built.tasks.length);
		expect(JSON.stringify(removed)).not.toContain(word.text);
		expect(
			planLesson(lesson, { ...profile, dailyGoal: 5 }, [], material),
		).toEqual({ focus: "grammar", scene: "cafe", reviewId: "r" });
	});
	it("rejects forged ordering results and never banks speech or vocabulary self-checks", () => {
		const lesson = course.next as Lesson;
		const row = progress(lesson, material);
		const built = buildLesson(lesson, row.plan, material);
		expect(
			gradeStep({ ...row, step: 1 }, built, { text: "forged" }),
		).toBeUndefined();
		expect(
			gradeStep({ ...row, step: 2 }, built, { reveal: true })?.grammar,
		).toBeUndefined();
		const last = { ...row, step: built.tasks.length - 1 };
		expect(
			gradeStep(last, built, { remembered: false })?.grammar,
		).toBeUndefined();
		expect(
			gradeStep(last, built, { remembered: false })?.update.completedAt,
		).toBeNull();
	});
	it("revisits the harder lessons in the level checkpoint and preserves the original starting level", () => {
		const rows = all
			.filter((l) => l.unit.level === "B1")
			.slice(0, -1)
			.map((l) => ({
				...progress(l),
				completedAt: new Date(),
				missed: l.kind === "second" ? [1, 2] : [],
			}));
		const final = planCourse(profile, rows).next as Lesson;
		expect(final.title).toBe("B1 checkpoint");
		expect(final.revisit).toEqual(
			units
				.filter((unit) => unit.level === "B1")
				.slice(0, -1)
				.map((unit) => unit.second),
		);
		const quiz = buildLesson(final, progress(final).plan, empty);
		expect(
			quiz.tasks.filter((t) => t.source?.startsWith("From earlier")),
		).toHaveLength(3);
		expect(planCourse(profile, rows).level).toBe("B1");
	});
	it("selects short personal practice by focus and gives credit only for a first-pass bank review", () => {
		const lesson = course.next as Lesson;
		const short = { ...profile, dailyGoal: 5 };
		expect(
			planLesson(lesson, { ...short, focusAreas: ["speaking"] }, [], material)
				.correction?.sourceId,
		).toBe("a");
		expect(
			planLesson(lesson, { ...short, focusAreas: ["vocabulary"] }, [], material)
				.vocabulary?.id,
		).toBe("w");
		const state = progress(lesson, material);
		const content = buildLesson(lesson, state.plan, material);
		const step = content.tasks.findIndex(
			(t) => t.source === "Your grammar bank",
		);
		const right = gradeStep({ ...state, step }, content, { text: "an" });
		expect(right?.reviewedId).toBe("r");
		const wrong = gradeStep({ ...state, step }, content, { text: "a" });
		expect(wrong?.grammar?.topicId).toBe("g");
		expect(
			gradeStep(
				{ ...state, step: content.tasks.length, missed: [step] },
				content,
				{ text: "an" },
			)?.reviewedId,
		).toBeUndefined();
	});
	it("keeps the course usable after changing profile goals, clearing sources, or finishing a prior level", () => {
		const entry = course.next as Lesson;
		const started = progress(entry, material);
		const changed = planCourse({ ...profile, goal: "education" }, [started]);
		expect(changed.next?.scene).toBe("cafe");
		const before = presentLesson(
			entry,
			{ ...started, step: 2 },
			buildLesson(entry, started.plan, material),
		);
		const after = presentLesson(
			entry,
			{ ...started, step: 2 },
			buildLesson(entry, started.plan, empty),
		);
		expect(before.task?.token).not.toBe(after.task?.token);
		expect(after.task?.mode).toBe("order");
		const revision = all
			.filter((l) => l.unit.level === "A2")
			.map((l) => ({ ...progress(l), completedAt: new Date() }));
		expect(planCourse(profile, revision).next?.key).toBe(entry.key);
	});
});
