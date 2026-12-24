import { createHash } from "node:crypto";
import type {
	BankProgress,
	BankSourceType,
	ConversationReviewProblem,
	ConversationReviewPronunciationTarget,
	ConversationReviewSound,
} from "@english.now/db";
import { getSound } from "./english-sounds";
import { isUpgrade } from "./report-criteria";
import { findText, slipIn } from "./report-view";
import { applySm2Review, SM2_INITIAL_EASE_FACTOR } from "./sm-2";

export type BankSourceMeta = {
	label?: string;
	lessonId?: string;
	topicSlug?: string;
};

export type BankReport = {
	sourceType?: BankSourceType;
	sessionId: string;
	date: Date;
	problems: ConversationReviewProblem[];
	/** How every sound came out in this talk, not only the ones to work on. */
	sounds?: ConversationReviewSound[];
	partial?: boolean;
	sourceMeta?: BankSourceMeta;
};

export function normalizeBankText(text = "") {
	return (
		text
			.normalize("NFKC")
			.toLowerCase()
			.replace(/[’']/g, "")
			.match(/[\p{L}\p{N}]+/gu)
			?.join(" ") ?? ""
	);
}

const normalize = normalizeBankText;

const labels = new Map([
	["past simple", "Past tense"],
	["simple past", "Past tense"],
	["simple past tense", "Past tense"],
	["past simple tense", "Past tense"],
	["present simple", "Present simple"],
	["simple present", "Present simple"],
	["present continuous", "Present continuous"],
	["present progressive", "Present continuous"],
	["present perfect", "Present perfect"],
	["article", "Articles"],
	["articles a an the", "Articles"],
	["article usage", "Articles"],
	["article use", "Articles"],
	["preposition", "Prepositions"],
	["preposition use", "Prepositions"],
	["preposition usage", "Prepositions"],
	["subject verb agreement", "Subject–verb agreement"],
	["verb to be", "Verb to be"],
	["forms of be", "Verb to be"],
	["be verb", "Verb to be"],
]);

// Keep private expressions out of the progress table and request keys.
function digest(...parts: string[]) {
	return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

/** The words to work on: the phrase to learn, or the change the report marks. */
function gap({ kind, name, source, correction }: Example) {
	const phrase =
		kind === "phrase" && name !== correction
			? findText(name, correction)
			: undefined;
	const { start, end } = phrase ?? slipIn(correction, source);
	return {
		before: correction.slice(0, start),
		answer: correction.slice(start, end),
		after: correction.slice(end),
	};
}

function exampleFor(report: BankReport, problem: ConversationReviewProblem) {
	if (problem.type !== "grammar" && problem.type !== "vocabulary") return;
	const source = problem.sourceText?.trim();
	const correction = problem.suggestedText?.trim();
	if (
		!source ||
		!correction ||
		!normalize(source) ||
		!normalize(correction) ||
		normalize(source) === normalize(correction)
	)
		return;
	const phrase = isUpgrade(problem);
	const expression = problem.vocabularyItems?.[0]?.trim();
	const subtype = problem.skillSubtype?.trim() || problem.title?.trim();
	const name = phrase
		? expression && correction.toLowerCase().includes(expression.toLowerCase())
			? expression
			: correction
		: labels.get(normalize(subtype || "")) ||
			subtype ||
			(problem.type === "grammar" ? "Grammar" : "Word choice");
	const kind = phrase ? "phrase" : problem.type;
	const sourceType: BankSourceType = report.sourceType ?? "conversation";
	return {
		key: digest(phrase ? "phrase" : "pattern", normalize(name)),
		sourceId:
			sourceType === "conversation"
				? digest(report.sessionId, problem.id)
				: digest(sourceType, report.sessionId, problem.id),
		/** The correction to open in the report it came from. */
		problemId: problem.id,
		sourceType,
		sourceMeta: report.sourceMeta,
		sessionId: report.sessionId,
		seenAt: report.date,
		kind,
		name,
		source,
		correction,
		explanation: problem.explanation,
		severity: problem.severity,
	} as const;
}

type Example = NonNullable<ReturnType<typeof exampleFor>>;

function soundFor(report: BankReport, problem: ConversationReviewProblem) {
	const { phoneme } = problem;
	if (problem.type !== "pronunciation" || !phoneme || !getSound(phoneme))
		return;
	const sourceType: BankSourceType = report.sourceType ?? "conversation";
	return {
		key: digest("sound", phoneme),
		sourceId: digest(report.sessionId, problem.id),
		problemId: problem.id,
		sourceType,
		sessionId: report.sessionId,
		seenAt: report.date,
		kind: "sound",
		phoneme,
		heardAs: problem.heardAs,
		explanation: problem.explanation,
		severity: problem.severity,
		words: problem.pronunciationTargets ?? [],
	} as const;
}

type SoundExample = Omit<NonNullable<ReturnType<typeof soundFor>>, "words"> & {
	words: ConversationReviewPronunciationTarget[];
};

const priority = { high: 3, medium: 2, low: 1 };
const MASTERY_ROUNDS = 4;
const MAX_SOUND_WORDS = 5;
/** Two later talks where a sound came out clearly are enough to retire it. */
const CLEAR_TALKS = 2;
const fresh = {
	repetition: 0,
	intervalDays: 0,
	easeFactor: SM2_INITIAL_EASE_FACTOR,
	lapses: 0,
};

/** Where an item is in its review cycle. */
function schedule(
	{ kind, sourceId }: Pick<Example | SoundExample, "kind" | "sourceId">,
	saved: BankProgress | undefined,
	now: Date,
	learnedInTalks: (current?: BankProgress) => boolean,
) {
	// A new slip reopens even a graduated pattern. Hearing another example
	// of an optional expression, however, isn't evidence of a lapse.
	const current =
		kind === "phrase" || saved?.sourceId === sourceId ? saved : undefined;
	const mastered =
		(current?.repetition ?? 0) >= MASTERY_ROUNDS || learnedInTalks(current);
	return {
		revision: saved?.revision ?? 0,
		focusWeek: saved?.focusWeek,
		step: current?.step ?? 0,
		due: !mastered && (!current?.nextReviewAt || current.nextReviewAt <= now),
		mastered,
		nextReviewAt: mastered ? null : (current?.nextReviewAt ?? null),
	};
}

function makeItem(
	example: Example,
	count: number,
	saved: BankProgress | undefined,
	thirdLatestTalk: Date | undefined,
	now: Date,
) {
	return {
		...example,
		count,
		...schedule(example, saved, now, (current) => {
			if (example.kind === "phrase" || !current || !thirdLatestTalk)
				return false;
			// A clean run in actual conversations can retire a pattern earlier.
			// SM-2 stores whole 24-hour intervals after each successful round.
			const lastSuccess =
				current.nextReviewAt && current.repetition > 0
					? current.nextReviewAt.getTime() - current.intervalDays * 86_400_000
					: null;
			return (
				current.step === 0 &&
				current.repetition >= 2 &&
				lastSuccess !== null &&
				thirdLatestTalk.getTime() > lastSuccess
			);
		}),
		gap: gap(example),
	};
}

export type BankItem = ReturnType<typeof makeItem>;

function makeSound(
	example: SoundExample,
	count: number,
	saved: BankProgress | undefined,
	reports: BankReport[],
	now: Date,
) {
	const words = new Map<string, ConversationReviewPronunciationTarget>();
	for (const word of example.words) {
		const text = word.text.toLowerCase();
		if (!words.has(text)) words.set(text, word);
	}
	return {
		...example,
		words: Array.from(words.values()).slice(0, MAX_SOUND_WORDS),
		count,
		...schedule(example, saved, now, () => {
			// Unlike a missing mistake, a clear sound is measured directly.
			const later = reports.flatMap(({ date, sounds = [] }) =>
				date > example.seenAt
					? sounds.filter(
							({ phoneme, status }) =>
								phoneme === example.phoneme && status !== "unclear",
						)
					: [],
			);
			return (
				later.length >= CLEAR_TALKS &&
				later.every(({ status }) => status === "solid")
			);
		}),
	};
}

export type BankSound = ReturnType<typeof makeSound>;

/** Count an item once per activity and keep the latest example of it. */
function group<T extends { key: string; seenAt: Date }>(
	reports: BankReport[],
	read: (
		report: BankReport,
		problem: ConversationReviewProblem,
	) => T | undefined,
	merge: (latest: T, earlier: T) => T = (latest) => latest,
) {
	const groups = new Map<string, { example: T; count: number }>();
	for (const report of reports) {
		const seen = new Set<string>();
		for (const problem of report.problems) {
			const item = read(report, problem);
			if (!item || seen.has(item.key)) continue;
			seen.add(item.key);
			const existing = groups.get(item.key);
			if (!existing) groups.set(item.key, { example: item, count: 1 });
			else {
				existing.count++;
				existing.example =
					item.seenAt > existing.example.seenAt
						? merge(item, existing.example)
						: merge(existing.example, item);
			}
		}
	}
	return Array.from(groups.values());
}

type Ranked = Pick<
	BankItem | BankSound,
	"due" | "mastered" | "nextReviewAt" | "count" | "severity" | "seenAt" | "key"
>;

function byUrgency(now: Date) {
	return (a: Ranked, b: Ranked) =>
		Number(b.due) - Number(a.due) ||
		Number(a.mastered) - Number(b.mastered) ||
		(a.nextReviewAt ?? now).getTime() - (b.nextReviewAt ?? now).getTime() ||
		b.count - a.count ||
		priority[b.severity] - priority[a.severity] ||
		b.seenAt.getTime() - a.seenAt.getTime() ||
		a.key.localeCompare(b.key);
}

export function buildMistakeBank(
	reports: BankReport[],
	progress: BankProgress[],
	week: string,
	now: Date,
) {
	const saved = new Map(progress.map((p) => [p.itemKey, p]));
	// Only full conversation reports can support an inference that an error didn't recur.
	const thirdLatestTalk = reports
		.filter(
			(r) => (r.sourceType ?? "conversation") === "conversation" && !r.partial,
		)
		.map((r) => r.date)
		.sort((a, b) => b.getTime() - a.getTime())[2];
	const items = group(reports, exampleFor)
		.map(({ example, count }) =>
			makeItem(example, count, saved.get(example.key), thirdLatestTalk, now),
		)
		.sort(byUrgency(now));
	const patterns = items.filter((item) => item.kind !== "phrase");
	const phrases = items.filter((item) => item.kind === "phrase");
	const sounds = group<SoundExample>(reports, soundFor, (latest, earlier) => ({
		...latest,
		words: [...latest.words, ...earlier.words],
	}))
		.map(({ example, count }) =>
			makeSound(example, count, saved.get(example.key), reports, now),
		)
		.sort(byUrgency(now));
	// Hold practiced patterns through Sunday, without forcing an early review.
	const focus = patterns
		.filter((item) => item.focusWeek === week || item.due)
		.sort(
			(a, b) =>
				Number(b.focusWeek === week) - Number(a.focusWeek === week) ||
				Number(b.step > 0) - Number(a.step > 0) ||
				b.count - a.count ||
				priority[b.severity] - priority[a.severity] ||
				b.seenAt.getTime() - a.seenAt.getTime(),
		)
		.slice(0, 2);
	return { patterns, phrases, sounds, focus };
}

/** The bank's entries for one report, tied to the corrections behind them. */
export function bankItemsInReport(
	report: BankReport,
	{
		patterns,
		phrases,
		sounds,
	}: Pick<
		ReturnType<typeof buildMistakeBank>,
		"patterns" | "phrases" | "sounds"
	>,
) {
	const problemIds = new Map<string, string[]>();
	for (const problem of report.problems) {
		const key = (exampleFor(report, problem) ?? soundFor(report, problem))?.key;
		if (key) problemIds.set(key, [...(problemIds.get(key) ?? []), problem.id]);
	}
	const mine = <T extends { key: string }>(items: T[]) =>
		items.flatMap((item) => {
			const ids = problemIds.get(item.key);
			return ids ? [{ ...item, problemIds: ids }] : [];
		});
	return {
		patterns: mine(patterns),
		phrases: mine(phrases),
		sounds: mine(sounds),
	};
}

export type BankAnswer =
	| { task: "choose" | "fill"; text: string }
	| { task: "speak" | "recall" | "say"; remembered: boolean };

export function answerBankItem(
	item: BankItem | BankSound,
	saved: BankProgress | undefined,
	answer: BankAnswer,
	now: Date,
) {
	const task =
		item.kind === "sound"
			? "say"
			: item.kind === "phrase"
				? "recall"
				: ["choose", "fill", "speak"][item.step];
	if (
		!item.due ||
		answer.task !== task ||
		(saved?.revision ?? 0) !== item.revision
	)
		return;
	const correct =
		"remembered" in answer
			? answer.remembered
			: item.kind !== "sound" &&
				normalize(answer.text) ===
					normalize(
						answer.task === "choose" ? item.correction : item.gap.answer,
					);
	const previous =
		item.kind === "phrase" || item.sourceId === saved?.sourceId
			? saved
			: undefined;
	const missed = !correct || Boolean(previous?.missed);
	const finished = "remembered" in answer;
	const { repetition, intervalDays, easeFactor, lapses } = previous ?? fresh;
	const schedule = { repetition, intervalDays, easeFactor, lapses };
	const review = finished
		? applySm2Review({ ...schedule, reviewedAt: now, quality: missed ? 1 : 4 })
		: null;
	const state = {
		...schedule,
		...(review && {
			repetition: review.repetition,
			intervalDays: review.intervalDays,
			easeFactor: review.easeFactor,
			lapses: review.lapses,
		}),
		itemKey: item.key,
		sourceId: item.sourceId,
		revision: item.revision + 1,
		step: finished ? 0 : item.step + 1,
		missed: !finished && missed,
		nextReviewAt:
			review && review.repetition < MASTERY_ROUNDS ? review.nextReviewAt : null,
	};
	return { correct, finished, state };
}
