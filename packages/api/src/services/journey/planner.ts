import type {
	GrammarMistake,
	JourneyPlan,
	JourneyProgress,
} from "@english.now/db";
import { profileLevelToCefr } from "../../lib/cefr";
import type { BankItem } from "../mistake-bank";
import { type Scene, scenes } from "./scenes";
import { type Level, levels, type Target, type Unit, units } from "./syllabus";

export type Profile = {
	level: string | null;
	goal: string | null;
	interests: string[] | null;
	focusAreas: string[] | null;
	dailyGoal: number | null;
};

export type Term = {
	id: string;
	kind: "word" | "phrase";
	text: string;
	meaning: string;
	example: string | null;
	due: Date;
};

export type Material = {
	terms: Term[];
	patterns: Pick<
		BankItem,
		| "sessionId"
		| "sourceId"
		| "name"
		| "source"
		| "correction"
		| "explanation"
		| "due"
	>[];
	reviews: Pick<GrammarMistake, "id" | "grammarTopicId" | "itemSnapshot">[];
};

const library = new Map<string, Scene>(Object.entries(scenes));
export const sceneFor = (key: string) => library.get(key) ?? scenes.catchup;
const tracks = Object.keys(levels) as Level[];

function contexts(profile: Profile) {
	const goal = profile.goal ?? "personal";
	const interests = profile.interests ?? [];
	const related: Record<string, string> = {
		career: "business",
		content: "movies",
	};
	// The same CEFR objectives can be rehearsed in different settings.
	const topics = [
		goal,
		...interests,
		related[goal],
		"personal",
		"social",
		"travel",
	];
	const keys = [...library.keys()];
	return [
		...new Set([
			...topics.flatMap((topic) =>
				keys.filter((key) => library.get(key)?.topic === topic).slice(0, 1),
			),
			...topics.flatMap((topic) =>
				keys.filter((key) => library.get(key)?.topic === topic),
			),
			...keys,
		]),
	];
}

export function startingLevel(profile: Profile) {
	const code = profile.level?.toUpperCase() as Level;
	return tracks.includes(code) ? code : profileLevelToCefr(profile.level);
}

export type LessonKind = "first" | "second" | "workshop" | "checkpoint";
export type Lesson = {
	key: string;
	kind: LessonKind;
	unit: Unit;
	scene: string;
	title: string;
	status: "done" | "current" | "locked" | "available";
	started: boolean;
	revisit?: Target[];
};

export function planCourse(profile: Profile, history: JourneyProgress[]) {
	const level = startingLevel(profile);
	const choices = contexts(profile);
	const saved = new Map(history.map((row) => [row.lessonKey, row]));
	// Earlier levels are optional revision. Only the first unfinished lesson
	// from the learner’s entry level onward can advance their main course.
	let next: Lesson | undefined;
	const sections = tracks.map((code) => {
		const earlier = tracks.indexOf(code) < tracks.indexOf(level);
		let revisionOpen = earlier;
		const levelUnits = units.filter((unit) => unit.level === code);
		// By the final checkpoint, every earlier unit in this level is complete.
		// Revisit one skill per unit, preferring the lesson with more retries.
		const revisit = levelUnits.slice(0, -1).map((unit, index) => {
			const first = saved.get(`${unit.key}/first`)?.missed.length ?? 0;
			const second = saved.get(`${unit.key}/second`)?.missed.length ?? 0;
			return first > second || (first === second && index % 2 === 0)
				? unit.first
				: unit.second;
		});
		const chapters = levelUnits.map((unit, index) => {
			const contextIndex =
				((tracks.indexOf(code) - tracks.indexOf(level) + tracks.length) %
					tracks.length) *
					levelUnits.length +
				index;
			const scene = choices[contextIndex % choices.length] ?? "catchup";
			const kinds: LessonKind[] = ["first", "second", "workshop", "checkpoint"];
			const lessons = kinds.map((kind): Lesson => {
				const key = `${unit.key}/${kind}`;
				const row = saved.get(key);
				const setting = row?.plan.scene ?? scene;
				const final = kind === "checkpoint" && index === levelUnits.length - 1;
				const title =
					kind === "workshop"
						? sceneFor(setting).title
						: kind === "checkpoint"
							? final
								? `${code} checkpoint`
								: "Unit checkpoint"
							: unit[kind].name;
				const lesson: Lesson = {
					key,
					kind,
					unit,
					scene: setting,
					revisit: final ? revisit : undefined,
					title,
					started: !!row,
					status: row?.completedAt ? "done" : "locked",
				};
				if (!row?.completedAt) {
					if (revisionOpen) {
						lesson.status = "available";
						revisionOpen = false;
					} else if (!earlier && !next) {
						lesson.status = "current";
						next = lesson;
					}
				}
				return lesson;
			});
			return { unit, lessons };
		});
		return { code, name: levels[code], chapters };
	});
	return { level, sections, next };
}

export function planLesson(
	lesson: Lesson,
	profile: Profile,
	history: JourneyProgress[],
	material: Material,
): JourneyPlan {
	const recent = history.slice(0, 3);
	const fresh = material.terms.find(
		(t) => !recent.some((h) => h.plan.vocabulary?.id === t.id),
	);
	const term =
		fresh ??
		material.terms.find((t) => history[0]?.plan.vocabulary?.id !== t.id);
	const fix = material.patterns.find(
		(p) =>
			p.due && !recent.some((h) => h.plan.correction?.sourceId === p.sourceId),
	);
	const review = material.reviews.find(
		(r) => r.id !== history[0]?.plan.reviewId,
	);
	const focuses = profile.focusAreas ?? [];
	const focus = focuses.length
		? focuses[history.length % focuses.length]
		: "speaking";
	const plan: JourneyPlan = { scene: lesson.scene, focus: focus ?? "speaking" };
	// A longer daily goal has room for all three personal exercises. A
	// short session gets one, favoring a due rule or the chosen skill.
	const long = (profile.dailyGoal ?? 5) >= 10;
	const priority =
		focus === "vocabulary"
			? [term, review, fix]
			: focus === "grammar"
				? [review, fix, term]
				: [fix, review, term];
	const chosen = priority.find(Boolean);
	if (review && (long || chosen === review)) plan.reviewId = review.id;
	if (term && (long || chosen === term))
		plan.vocabulary = { kind: term.kind, id: term.id };
	if (fix && (long || chosen === fix))
		plan.correction = { sessionId: fix.sessionId, sourceId: fix.sourceId };
	return plan;
}
