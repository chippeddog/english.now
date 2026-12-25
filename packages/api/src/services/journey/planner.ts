import type { JourneyPlan, JourneyProgress } from "@english.now/db";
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
		| "sourceType"
		| "sessionId"
		| "sourceId"
		| "name"
		| "source"
		| "correction"
		| "explanation"
		| "due"
	>[];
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

function revisitTargetsForLevel(
	levelUnits: Unit[],
	saved: Map<string, JourneyProgress>,
) {
	return levelUnits.slice(0, -1).map((unit, index) => {
		const first = saved.get(`${unit.key}/first`)?.missed.length ?? 0;
		const second = saved.get(`${unit.key}/second`)?.missed.length ?? 0;
		return first > second || (first === second && index % 2 === 0)
			? unit.first
			: unit.second;
	});
}

function lessonTitleFor(
	unit: Unit,
	kind: LessonKind,
	setting: string,
	final: boolean,
) {
	if (kind === "workshop") return sceneFor(setting).title;
	if (kind === "checkpoint")
		return final ? `${unit.level} checkpoint` : "Unit checkpoint";
	return unit[kind].name;
}

const lessonKinds = new Set<LessonKind>([
	"first",
	"second",
	"workshop",
	"checkpoint",
]);

export function lessonFromProgress(
	row: JourneyProgress,
	saved: Map<string, JourneyProgress>,
): Lesson | null {
	const [unitKey, rawKind] = row.lessonKey.split("/");
	if (!unitKey || !rawKind || !lessonKinds.has(rawKind as LessonKind)) {
		return null;
	}
	const kind = rawKind as LessonKind;
	const unit = units.find((candidate) => candidate.key === unitKey);
	if (!unit) return null;
	const levelUnits = units.filter(
		(candidate) => candidate.level === unit.level,
	);
	const index = levelUnits.findIndex((candidate) => candidate.key === unit.key);
	const final = kind === "checkpoint" && index === levelUnits.length - 1;
	const setting = row.plan.scene;
	return {
		key: row.lessonKey,
		kind,
		unit,
		scene: setting,
		revisit: final ? revisitTargetsForLevel(levelUnits, saved) : undefined,
		title: lessonTitleFor(unit, kind, setting, final),
		started: true,
		status: row.completedAt ? "done" : "current",
	};
}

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
		const revisit = revisitTargetsForLevel(levelUnits, saved);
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
				const title = lessonTitleFor(unit, kind, setting, final);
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

/** The first unit a new learner gets, from onboarding answers not saved yet. */
export function previewFirstUnit(
	answers: Pick<Profile, "level" | "goal" | "interests">,
) {
	const course = planCourse(
		{ ...answers, focusAreas: null, dailyGoal: null },
		[],
	);
	const chapters = course.sections.flatMap((section) => section.chapters);
	const chapter = chapters.find(({ lessons }) =>
		lessons.some((lesson) => lesson.key === course.next?.key),
	);
	return {
		level: course.level,
		title: chapter?.unit.title ?? "",
		lessons: (chapter?.lessons ?? []).map(({ key, kind, title }) => ({
			key,
			kind,
			title,
		})),
	};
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
			p.due &&
			!(p.sourceType === "journey" && p.sessionId === lesson.key) &&
			!recent.some((h) => h.plan.correction?.sourceId === p.sourceId),
	);
	const focuses = profile.focusAreas ?? [];
	const focus = focuses.length
		? focuses[history.length % focuses.length]
		: "speaking";
	const plan: JourneyPlan = { scene: lesson.scene, focus: focus ?? "speaking" };
	// A longer daily goal has room for both personal exercises. A
	// short session gets one, favoring the chosen skill.
	const long = (profile.dailyGoal ?? 5) >= 10;
	const priority = focus === "vocabulary" ? [term, fix] : [fix, term];
	const chosen = priority.find(Boolean);
	if (term && (long || chosen === term))
		plan.vocabulary = { kind: term.kind, id: term.id };
	if (fix && (long || chosen === fix))
		plan.correction = {
			sourceType: fix.sourceType,
			sessionId: fix.sessionId,
			sourceId: fix.sourceId,
		};
	return plan;
}
