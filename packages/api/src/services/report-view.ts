import type {
	ConversationMessage,
	ConversationReview,
	ConversationReviewHesitation,
	ConversationReviewProblem,
} from "@english.now/db";
import { criterionOf, isUpgrade, REPORT_SKILLS } from "./report-criteria";
import { FILLER } from "./speech-report";

type Span = { start: number; end: number };
type Message = { id: string; content: string };

/** Whether a reply was said out loud. Its recording can still be missing. */
export function wasSpoken({
	channel,
	audioUrl,
	metadata,
}: Pick<ConversationMessage, "channel" | "audioUrl" | "metadata">) {
	return Boolean(
		channel === "live" || audioUrl || metadata?.transcribedFrom === "voice",
	);
}

/** The words of a line. An "um" is left out, since it's never the mistake. */
function wordsIn(line: string) {
	return Array.from(
		line.matchAll(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu),
		({ 0: text, index }) => ({
			text: text.toLowerCase().replaceAll("’", "'"),
			start: index,
			end: index + text.length,
		}),
	).filter(({ text }) => !FILLER.test(text));
}

/**
 * The one stretch of words that differs between two versions of a line. A side
 * with nothing to mark gets an empty span at the spot where the change belongs.
 */
export function compareLines(before: string, after: string) {
	const a = wordsIn(before);
	const b = wordsIn(after);
	const shorter = Math.min(a.length, b.length);
	let head = 0;
	let tail = 0;
	while (head < shorter && a[head]?.text === b[head]?.text) head++;
	while (
		tail < shorter - head &&
		a.at(-1 - tail)?.text === b.at(-1 - tail)?.text
	)
		tail++;
	const changed = (words: typeof a): Span => {
		const first = words[head];
		const last = words[words.length - 1 - tail];
		if (first && last && first.start <= last.start)
			return { start: first.start, end: last.end };
		const spot = first?.start ?? words.at(-1)?.end ?? 0;
		return { start: spot, end: spot };
	};
	return { before: changed(a), after: changed(b) };
}

/** The words to mark as the slip. A missing word has none, so mark the next one. */
export function slipIn(source: string, correction: string): Span {
	const { before } = compareLines(source, correction);
	if (before.end > before.start) return before;
	const words = wordsIn(source);
	const { start, end } =
		words.find((word) => word.start >= before.start) ?? words.at(-1) ?? before;
	return { start, end };
}

/** Skills with a score, in report order. */
export function skillScores({ version, scores, speech }: ConversationReview) {
	return REPORT_SKILLS.flatMap(({ skill }) => {
		// Before the five-skill report, fluency lived with the speech numbers.
		const score =
			scores[skill] ??
			(skill === "fluency" && version !== 2 ? speech?.fluency : null);
		return score == null ? [] : [{ skill, score }];
	});
}

const NOISE = 3;

/** Scores drift by a point or two between equal talks, so ignore that much. */
export function scoreChange(score: number, before: number | null | undefined) {
	const change = before == null ? 0 : score - before;
	return Math.abs(change) < NOISE ? 0 : change;
}

const criteria = REPORT_SKILLS.flatMap((entry) => entry.criteria);

/** The order corrections appear in on the page. */
export function inReadingOrder<T extends ConversationReviewProblem>(
	problems: T[],
) {
	return [...problems].sort(
		(a, b) =>
			criteria.indexOf(criterionOf(a)) - criteria.indexOf(criterionOf(b)),
	);
}

/** Where a line has some text. */
export function findText(text: string, content: string): Span | undefined {
	const quote = text.trim().toLowerCase();
	const start = quote ? content.toLowerCase().indexOf(quote) : -1;
	return start < 0 ? undefined : { start, end: start + quote.length };
}

function findWord(word: string, content: string): Span | undefined {
	const target = word.trim().toLowerCase().replaceAll("’", "'");
	return wordsIn(content).find(({ text }) => text === target);
}

/** Where a message holds a correction. Older reports store only its quote. */
function findInMessage(
	problem: ConversationReviewProblem,
	{ id, content }: Message,
) {
	const span = problem.transcriptSpan;
	if (span) return span.messageId === id ? span : undefined;
	if (problem.messageId && problem.messageId !== id) return;
	return findText(problem.sourceText, content);
}

/** The learner's message that a correction comes from. */
export function messageOf<T extends Message>(
	problem: ConversationReviewProblem,
	replies: T[],
) {
	const id = problem.transcriptSpan?.messageId ?? problem.messageId;
	return replies.find((reply) =>
		id ? reply.id === id : findInMessage(problem, reply),
	);
}

/** The order corrections come up in the talk, for reading the transcript. */
export function inTalkOrder<T extends ConversationReviewProblem>(
	problems: T[],
	replies: Message[],
) {
	const place = (problem: T) => {
		// A sound has several words. Its first one decides.
		const word = problem.pronunciationTargets?.[0];
		const id = word?.messageId ?? messageOf(problem, replies)?.id;
		const turn = replies.findIndex((reply) => reply.id === id);
		const span = word?.transcriptSpan ?? problem.transcriptSpan;
		return { turn: turn < 0 ? replies.length : turn, at: span?.start ?? 0 };
	};
	const places = new Map(problems.map((problem) => [problem, place(problem)]));
	return [...problems].sort((a, b) => {
		const [first, second] = [places.get(a), places.get(b)];
		if (!first || !second) return 0;
		return first.turn - second.turn || first.at - second.at;
	});
}

export type MessagePart = {
	start: number;
	text: string;
	/** A slip in these words, which opens its correction. */
	slip?: { problemId: string; kind: "mistake" | "sound" };
	/** Better ways to say the line that ends here. */
	upgrades: string[];
};

/** Split a learner's message wherever feedback attaches to it. */
export function markMessage(
	message: Message,
	problems: ConversationReviewProblem[],
): MessagePart[] {
	const { id, content } = message;
	const mistakes: Array<Span & NonNullable<MessagePart["slip"]>> = [];
	const sounds: typeof mistakes = [];
	const upgrades: Array<{ at: number; problemId: string }> = [];
	for (const problem of problems) {
		const problemId = problem.id;
		if (problem.type === "pronunciation") {
			for (const target of problem.pronunciationTargets ?? []) {
				const place = target.transcriptSpan;
				if ((place ?? target).messageId !== id) continue;
				const span = place ?? findWord(target.text, content);
				if (span) sounds.push({ ...span, problemId, kind: "sound" });
			}
			continue;
		}
		const span = findInMessage(problem, message);
		if (!span) continue;
		if (isUpgrade(problem)) {
			upgrades.push({ at: span.end, problemId });
			continue;
		}
		const quote = content.slice(span.start, span.end);
		const slip = slipIn(quote, problem.suggestedText);
		mistakes.push({
			start: span.start + slip.start,
			end: span.start + slip.end,
			problemId,
			kind: "mistake",
		});
	}

	// One word can need work in two ways. Show the mistake and leave the sound
	// to the sound list, because a tap can only open one of them.
	const marks: typeof mistakes = [];
	for (const mark of [...mistakes, ...sounds]) {
		if (
			mark.end > mark.start &&
			!marks.some((other) => mark.start < other.end && other.start < mark.end)
		)
			marks.push(mark);
	}
	for (const upgrade of upgrades) {
		const inside = marks.find(
			({ start, end }) => start < upgrade.at && upgrade.at < end,
		);
		if (inside) upgrade.at = inside.end;
	}

	const cuts = Array.from(
		new Set([
			0,
			content.length,
			...marks.flatMap(({ start, end }) => [start, end]),
			...upgrades.map(({ at }) => at),
		]),
	).sort((a, b) => a - b);
	return cuts.slice(0, -1).map((start, index) => {
		const end = cuts[index + 1] ?? content.length;
		const mark = marks.find((m) => m.start <= start && end <= m.end);
		return {
			start,
			text: content.slice(start, end),
			slip: mark && { problemId: mark.problemId, kind: mark.kind },
			upgrades: upgrades
				.filter(({ at }) => at === end)
				.map(({ problemId }) => problemId),
		};
	});
}

export type LinePart = {
	start: number;
	kind: "text" | ConversationReviewHesitation["kind"];
	/** Empty for a pause, and for a filler the transcript left out. */
	text: string;
	seconds?: number;
};

/** The sentences around the hesitations, so a long reply stays readable. */
function excerpt(content: string, { start, end }: Span): Span {
	const before = content.slice(0, start).search(/[^.!?…]*$/);
	const after = content.slice(end).match(/^[^.!?…]*[.!?…]*/)?.[0].length ?? 0;
	return {
		start: before + (content.slice(before).match(/^\s*/)?.[0].length ?? 0),
		end: end + after,
	};
}

/** The learner's least smooth replies, with each hesitation in place. */
export function hesitantLines<T extends Message>(
	hesitations: ConversationReviewHesitation[],
	replies: T[],
	limit = 3,
) {
	const lines = replies.flatMap((message) => {
		const found = hesitations.filter((h) => h.messageId === message.id);
		return found.length ? [{ message, found }] : [];
	});
	const shown = new Set(
		[...lines].sort((a, b) => b.found.length - a.found.length).slice(0, limit),
	);
	return lines
		.filter((line) => shown.has(line))
		.map(({ message, found }) => {
			const { content } = message;
			const range = excerpt(content, {
				start: Math.min(...found.map((h) => h.start)),
				end: Math.max(...found.map((h) => h.end)),
			});
			// The shortest first, so an "um" inside a repeat still reads as a filler.
			const spans = found
				.filter((h) => h.kind !== "pause" && h.end > h.start)
				.sort((a, b) => a.end - a.start - (b.end - b.start));
			const points = found
				.filter((h) => !spans.includes(h))
				// Put a pause after the space, right before the next word.
				.map((h) => ({ ...h, start: h.end }));
			const cuts = Array.from(
				new Set([
					range.start,
					range.end,
					...spans.flatMap(({ start, end }) => [start, end]),
					...points.map(({ start }) => start),
				]),
			).sort((a, b) => a - b);
			const parts = cuts.flatMap((start, index): LinePart[] => {
				const end = cuts[index + 1];
				const here = points
					.filter((point) => point.start === start)
					.map(({ kind, seconds }) => ({ start, kind, text: "", seconds }));
				if (end === undefined) return here;
				const span = spans.find((h) => h.start <= start && end <= h.end);
				const text = content.slice(start, end);
				return [...here, { start, kind: span?.kind ?? "text", text }];
			});
			return { message, parts };
		});
}

const HOUR = 3600;

/** Seconds from the first turn to each later one. Older turns have no time. */
export function turnTimes(
	messages: Array<{ id: string; metadata: { startedAt?: string } | null }>,
) {
	const starts = messages.flatMap(({ id, metadata }) =>
		metadata?.startedAt
			? [{ id, at: new Date(metadata.startedAt).getTime() / 1000 }]
			: [],
	);
	const first = starts[0]?.at ?? 0;
	return new Map(
		starts.flatMap(({ id, at }) => {
			const seconds = Math.floor(at - first);
			// A talk picked up again later would show a meaningless time.
			return seconds >= 0 && seconds < HOUR ? [[id, seconds] as const] : [];
		}),
	);
}
