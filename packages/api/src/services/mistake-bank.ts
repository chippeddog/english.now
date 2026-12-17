import { createHash } from "node:crypto";
import type {
	BankProgress,
	BankSourceType,
	ConversationReviewProblem,
} from "@english.now/db";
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
]);

// Keep private expressions out of the progress table and request keys.
function digest(...parts: string[]) {
	return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

// The missing span is the change, with one adjacent word for deletion-only fixes.
function gap(source: string, correction: string) {
	const words = (s: string) => [
		...s.matchAll(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu),
	];
	const a = words(source);
	const b = words(correction);
	let start = 0;
	let end = b.length;
	let tail = a.length;
	while (
		start < Math.min(a.length, b.length) &&
		normalize(a[start]?.[0]) === normalize(b[start]?.[0])
	)
		start++;
	while (
		tail > start &&
		end > start &&
		normalize(a[tail - 1]?.[0]) === normalize(b[end - 1]?.[0])
	) {
		tail--;
		end--;
	}
	if (start === end) {
		if (end < b.length) end++;
		else start--;
	}
	const first = b[start];
	const last = b[end - 1];
	if (!first || !last) return { before: "", answer: correction, after: "" };
	const stop = last.index + last[0].length;
	return {
		before: correction.slice(0, first.index),
		answer: correction.slice(first.index, stop),
		after: correction.slice(stop),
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
	// Before feedbackKind, vocabulary suggestions were optional upgrades.
	const phrase =
		problem.feedbackKind === "rephrase" ||
		(!problem.feedbackKind && problem.type === "vocabulary");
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
const priority = { high: 3, medium: 2, low: 1 };
const MASTERY_ROUNDS = 4;
const fresh = {
	repetition: 0,
	intervalDays: 0,
	easeFactor: SM2_INITIAL_EASE_FACTOR,
	lapses: 0,
};

function makeItem(
	example: Example,
	count: number,
	saved: BankProgress | undefined,
	thirdLatestTalk: Date | undefined,
	now: Date,
) {
	// A new slip reopens even a graduated pattern. Hearing another example
	// of an optional expression, however, isn't evidence of a lapse.
	const current =
		example.kind === "phrase" || saved?.sourceId === example.sourceId
			? saved
			: undefined;
	// A clean run in actual conversations can retire a pattern earlier.
	// SM-2 stores whole 24-hour intervals after each successful round.
	const lastSuccess =
		current?.nextReviewAt && current.repetition > 0
			? current.nextReviewAt.getTime() - current.intervalDays * 86_400_000
			: null;
	const mastered =
		(current?.repetition ?? 0) >= MASTERY_ROUNDS ||
		Boolean(
			example.kind !== "phrase" &&
				current &&
				current.step === 0 &&
				current.repetition >= 2 &&
				thirdLatestTalk &&
				lastSuccess !== null &&
				thirdLatestTalk.getTime() > lastSuccess,
		);
	const due =
		!mastered && (!current?.nextReviewAt || current.nextReviewAt <= now);
	return {
		...example,
		count,
		revision: saved?.revision ?? 0,
		focusWeek: saved?.focusWeek,
		step: current?.step ?? 0,
		due,
		mastered,
		nextReviewAt: mastered ? null : (current?.nextReviewAt ?? null),
		gap: gap(example.source, example.correction),
	};
}

export type BankItem = ReturnType<typeof makeItem>;

export function buildMistakeBank(
	reports: BankReport[],
	progress: BankProgress[],
	week: string,
	now: Date,
) {
	const groups = new Map<string, { example: Example; count: number }>();
	for (const report of reports) {
		const seen = new Set<string>();
		for (const problem of report.problems) {
			const item = exampleFor(report, problem);
			if (!item || seen.has(item.key)) continue;
			seen.add(item.key);
			const group = groups.get(item.key);
			if (!group) groups.set(item.key, { example: item, count: 1 });
			else {
				group.count++;
				if (item.seenAt > group.example.seenAt) group.example = item;
			}
		}
	}
	const saved = new Map(progress.map((p) => [p.itemKey, p]));
	// Only full conversation reports can support an inference that an error didn't recur.
	const thirdLatestTalk = reports
		.filter(
			(r) => (r.sourceType ?? "conversation") === "conversation" && !r.partial,
		)
		.map((r) => r.date)
		.sort((a, b) => b.getTime() - a.getTime())[2];
	const items = Array.from(groups.values(), ({ example, count }) =>
		makeItem(example, count, saved.get(example.key), thirdLatestTalk, now),
	);
	items.sort(
		(a, b) =>
			Number(b.due) - Number(a.due) ||
			Number(a.mastered) - Number(b.mastered) ||
			(a.nextReviewAt ?? now).getTime() - (b.nextReviewAt ?? now).getTime() ||
			b.count - a.count ||
			priority[b.severity] - priority[a.severity] ||
			b.seenAt.getTime() - a.seenAt.getTime() ||
			a.key.localeCompare(b.key),
	);
	const patterns = items.filter((item) => item.kind !== "phrase");
	const phrases = items.filter((item) => item.kind === "phrase");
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
	return { patterns, phrases, focus };
}

export type BankAnswer =
	| { task: "choose" | "fill"; text: string }
	| { task: "speak" | "recall"; remembered: boolean };

export function answerBankItem(
	item: BankItem,
	saved: BankProgress | undefined,
	answer: BankAnswer,
	now: Date,
) {
	const task =
		item.kind === "phrase" ? "recall" : ["choose", "fill", "speak"][item.step];
	if (
		!item.due ||
		answer.task !== task ||
		(saved?.revision ?? 0) !== item.revision
	)
		return;
	const correct =
		"remembered" in answer
			? answer.remembered
			: normalize(answer.text) ===
				normalize(answer.task === "choose" ? item.correction : item.gap.answer);
	const previous =
		item.kind === "phrase" || item.sourceId === saved?.sourceId
			? saved
			: undefined;
	const missed = !correct || Boolean(previous?.missed);
	const finished = task === "speak" || task === "recall";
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
