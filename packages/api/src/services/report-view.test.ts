import type {
	ConversationReview,
	ConversationReviewProblem,
} from "@english.now/db";
import { describe, expect, it } from "vitest";
import {
	compareLines,
	hesitantLines,
	inReadingOrder,
	inTalkOrder,
	markMessage,
	messageOf,
	scoreChange,
	skillScores,
	slipIn,
	turnTimes,
	wasSpoken,
} from "./report-view";

function problem(
	fields: Partial<ConversationReviewProblem>,
): ConversationReviewProblem {
	return {
		id: "p1",
		type: "grammar",
		feedbackKind: "mistake",
		title: "Past tense",
		sourceText: "",
		suggestedText: "",
		explanation: "",
		severity: "medium",
		...fields,
	};
}

function spanned(content: string, quote: string, messageId = "m1") {
	const start = content.indexOf(quote);
	return { messageId, start, end: start + quote.length };
}

describe("wasSpoken", () => {
	it("knows a spoken reply even when its recording is missing", () => {
		const reply = {
			channel: "messages" as const,
			audioUrl: null,
			metadata: null,
		};
		expect(wasSpoken({ ...reply, audioUrl: "/files/audio/a.wav" })).toBe(true);
		expect(
			wasSpoken({ ...reply, metadata: { transcribedFrom: "voice" } }),
		).toBe(true);
		expect(wasSpoken({ ...reply, channel: "live" })).toBe(true);
		expect(wasSpoken({ ...reply, metadata: { transcribedFrom: "text" } })).toBe(
			false,
		);
		expect(wasSpoken(reply)).toBe(false);
	});
});

describe("compareLines", () => {
	function diff(before: string, after: string) {
		const change = compareLines(before, after);
		return [
			before.slice(change.before.start, change.before.end),
			after.slice(change.after.start, change.after.end),
		];
	}

	it("finds the words that changed", () => {
		expect(diff("He want it.", "He wants it.")).toEqual(["want", "wants"]);
	});

	it("doesn't count an um as a mistake", () => {
		expect(
			diff(
				"a client, um, who change his mind",
				"a client who changed his mind",
			),
		).toEqual(["change", "changed"]);
	});

	it("ignores case, punctuation, and the apostrophe style", () => {
		expect(diff("i don’t know", "I don't know.")).toEqual(["", ""]);
	});

	it("points to the spot of a missing or extra word", () => {
		const missing = compareLines("I bought car", "I bought a car");
		expect(missing.before).toEqual({ start: 9, end: 9 });
		expect(diff("I bought car", "I bought a car")).toEqual(["", "a"]);
		const extra = compareLines("I went to home", "I went home");
		expect(extra.after).toEqual({ start: 7, end: 7 });
		expect(diff("I went to home", "I went home")).toEqual(["to", ""]);
	});

	it("handles repeated words and empty lines", () => {
		expect(diff("the the cat", "the cat")).toEqual(["the", ""]);
		expect(compareLines("", "Hello")).toEqual({
			before: { start: 0, end: 0 },
			after: { start: 0, end: 5 },
		});
	});
});

describe("slipIn", () => {
	const marked = (source: string, correction: string) => {
		const { start, end } = slipIn(source, correction);
		return source.slice(start, end);
	};

	it("marks the wrong words, or the neighbor of a missing one", () => {
		expect(marked("She go home", "She goes home")).toBe("go");
		expect(marked("I bought car", "I bought a car")).toBe("car");
		expect(marked("I listen", "I listen to it")).toBe("listen");
	});
});

describe("skillScores", () => {
	const review: ConversationReview = {
		version: 2,
		overallScore: 70,
		scores: {
			grammar: 60,
			vocabulary: 70,
			pronunciation: null,
			fluency: null,
			coherence: 80,
		},
		problems: [],
		stats: { totalProblems: 0 },
	};

	it("keeps the report order and leaves out skills nobody measured", () => {
		expect(skillScores(review)).toEqual([
			{ skill: "vocabulary", score: 70 },
			{ skill: "grammar", score: 60 },
			{ skill: "coherence", score: 80 },
		]);
	});

	it("reads fluency from older reports", () => {
		const legacy: ConversationReview = {
			...review,
			version: undefined,
			scores: { grammar: 60, vocabulary: null, pronunciation: 50 },
			speech: {
				assessedReplies: 3,
				fluency: 64,
				completeness: 90,
				prosody: 70,
				clearWords: [],
			},
		};
		expect(skillScores(legacy)).toEqual([
			{ skill: "pronunciation", score: 50 },
			{ skill: "grammar", score: 60 },
			{ skill: "fluency", score: 64 },
		]);
	});
});

describe("scoreChange", () => {
	it("ignores noise and missing scores", () => {
		expect(scoreChange(70, 68)).toBe(0);
		expect(scoreChange(70, null)).toBe(0);
		expect(scoreChange(70, undefined)).toBe(0);
		expect(scoreChange(70, 64)).toBe(6);
		expect(scoreChange(61, 64)).toBe(-3);
	});
});

describe("inReadingOrder", () => {
	it("follows the page and keeps the order inside a criterion", () => {
		const problems = [
			problem({ id: "accuracy", criterion: "grammarAccuracy" }),
			problem({ id: "older" }),
			problem({ id: "linking", criterion: "cohesion" }),
			problem({ id: "sound", type: "pronunciation" }),
			problem({ id: "range", criterion: "vocabularyRange" }),
		];
		expect(inReadingOrder(problems).map(({ id }) => id)).toEqual([
			"sound",
			"range",
			"accuracy",
			"older",
			"linking",
		]);
	});
});

describe("inTalkOrder", () => {
	it("follows the transcript, with a sound at its first word", () => {
		const replies = [
			{ id: "m1", content: "I am there since three years." },
			{ id: "m2", content: "He want it, I think." },
		];
		const [first, second] = replies.map(({ content }) => content);
		const problems = [
			problem({ id: "lost", sourceText: "Never said." }),
			problem({ id: "quote", sourceText: "He want it" }),
			problem({
				id: "sound",
				type: "pronunciation",
				pronunciationTargets: [
					{
						text: "three",
						score: 40,
						messageId: "m1",
						transcriptSpan: spanned(first ?? "", "three"),
					},
					{
						text: "think",
						score: 40,
						messageId: "m2",
						transcriptSpan: spanned(second ?? "", "think", "m2"),
					},
				],
			}),
			problem({
				id: "tense",
				sourceText: "I am there since",
				transcriptSpan: spanned(first ?? "", "I am there since"),
			}),
		];
		expect(inTalkOrder(problems, replies).map(({ id }) => id)).toEqual([
			"tense",
			"sound",
			"quote",
			"lost",
		]);
	});
});

describe("markMessage", () => {
	const content = "Last week I had a client who change his mind. I think so.";
	const message = { id: "m1", content };
	const past = problem({
		id: "past",
		sourceText: "Last week I had a client who change his mind.",
		suggestedText: "Last week I had a client who changed his mind.",
		transcriptSpan: spanned(
			content,
			"Last week I had a client who change his mind.",
		),
	});
	const sound = problem({
		id: "sound",
		type: "pronunciation",
		pronunciationTargets: [
			{ text: "think", score: 20, transcriptSpan: spanned(content, "think") },
			{ text: "change", score: 20, transcriptSpan: spanned(content, "change") },
			{
				text: "the",
				score: 20,
				transcriptSpan: { messageId: "m2", start: 0, end: 3 },
			},
		],
	});
	const upgrade = problem({
		id: "upgrade",
		feedbackKind: "rephrase",
		sourceText: "I had a client",
		suggestedText: "I was working with a client",
		transcriptSpan: spanned(content, "I had a client"),
	});

	it("keeps the whole message and attaches each piece of feedback", () => {
		const parts = markMessage(message, [past, sound, upgrade]);
		expect(parts.map(({ text }) => text).join("")).toBe(content);
		expect(parts.filter(({ slip }) => slip)).toMatchObject([
			{ text: "change", slip: { problemId: "past", kind: "mistake" } },
			{ text: "think", slip: { problemId: "sound", kind: "sound" } },
		]);
		expect(parts.filter(({ upgrades }) => upgrades.length)).toMatchObject([
			{ text: "Last week I had a client", upgrades: ["upgrade"] },
		]);
	});

	it("never splits a slip to place an upgrade", () => {
		const parts = markMessage(message, [
			past,
			{ ...upgrade, transcriptSpan: { messageId: "m1", start: 12, end: 31 } },
		]);
		expect(parts.find(({ slip }) => slip)).toMatchObject({
			text: "change",
			upgrades: ["upgrade"],
		});
	});

	it("finds the quote in reports that stored no position", () => {
		const legacy = { ...past, transcriptSpan: undefined };
		expect(markMessage(message, [legacy])).toHaveLength(3);
		expect(markMessage({ id: "m2", content: "Hello." }, [legacy])).toEqual([
			{ start: 0, text: "Hello.", slip: undefined, upgrades: [] },
		]);
		const word = problem({
			type: "pronunciation",
			messageId: "m1",
			pronunciationTargets: [{ text: "Think", score: 40, messageId: "m1" }],
		});
		expect(markMessage(message, [word]).find(({ slip }) => slip)?.text).toBe(
			"think",
		);
	});

	it("returns nothing for an empty message", () => {
		expect(markMessage({ id: "m1", content: "" }, [past])).toEqual([]);
	});
});

describe("messageOf", () => {
	const replies = [
		{ id: "m1", content: "Hello there." },
		{ id: "m2", content: "She go home." },
	];

	it("uses the stored message, then the quote", () => {
		expect(messageOf(problem({ messageId: "m1" }), replies)?.id).toBe("m1");
		expect(messageOf(problem({ sourceText: "she go" }), replies)?.id).toBe(
			"m2",
		);
		expect(messageOf(problem({ sourceText: "nothing" }), replies)).toBe(
			undefined,
		);
	});
});

describe("hesitantLines", () => {
	const content = "Hello. I want to, um, to learn more about design. It helps.";
	const message = { id: "m1", content };
	const at = (text: string, from = 0) => {
		const start = content.indexOf(text, from);
		return { messageId: "m1", start, end: start + text.length };
	};

	it("shows only the sentence, with every hesitation in place", () => {
		const [line] = hesitantLines(
			[
				{ kind: "repeat", ...at("to, um, to") },
				{ kind: "filler", ...at("um") },
				{ kind: "pause", ...at(", ", 20), seconds: 1.4 },
			],
			[message],
		);
		expect(line?.parts).toEqual([
			{ start: 7, kind: "text", text: "I want " },
			{ start: 14, kind: "repeat", text: "to, " },
			{ start: 18, kind: "filler", text: "um" },
			{ start: 20, kind: "repeat", text: ", " },
			{ start: 22, kind: "pause", text: "", seconds: 1.4 },
			{ start: 22, kind: "repeat", text: "to" },
			{ start: 24, kind: "text", text: " learn more about design." },
		]);
	});

	it("shows a filler that the transcript left out", () => {
		const [line] = hesitantLines(
			[{ kind: "filler", messageId: "m1", start: 14, end: 14 }],
			[message],
		);
		expect(line?.parts.map(({ kind, text }) => [kind, text])).toEqual([
			["text", "I want "],
			["filler", ""],
			["text", "to, um, to learn more about design."],
		]);
	});

	it("keeps two fillers in a row and the pause between them", () => {
		const spot = { messageId: "m1", start: 14, end: 14 };
		const [line] = hesitantLines(
			[
				{ kind: "filler", ...spot },
				{ kind: "pause", ...spot, seconds: 1.2 },
				{ kind: "filler", ...spot },
			],
			[message],
		);
		expect(line?.parts.map(({ kind }) => kind)).toEqual([
			"text",
			"filler",
			"pause",
			"filler",
			"text",
		]);
	});

	it("picks the least smooth replies in the order they were said", () => {
		const replies = ["a", "b", "c"].map((id) => ({
			id,
			content: "Um, um, I go.",
		}));
		const filler = (messageId: string, start: number) => ({
			kind: "filler" as const,
			messageId,
			start,
			end: start + 2,
		});
		const lines = hesitantLines(
			[
				filler("a", 0),
				filler("b", 0),
				filler("b", 4),
				filler("c", 0),
				filler("c", 4),
			],
			replies,
			2,
		);
		expect(lines.map(({ message }) => message.id)).toEqual(["b", "c"]);
		expect(hesitantLines([], replies)).toEqual([]);
	});
});

describe("turnTimes", () => {
	it("counts from the first turn and skips turns without a useful time", () => {
		const turn = (id: string, startedAt?: string) => ({
			id,
			metadata: startedAt ? { startedAt } : null,
		});
		expect(
			Array.from(
				turnTimes([
					turn("a", "2026-01-01T10:00:00.000Z"),
					turn("b"),
					turn("c", "2026-01-01T10:01:07.900Z"),
					turn("d", "2026-01-02T10:00:00.000Z"),
				]),
			),
		).toEqual([
			["a", 0],
			["c", 67],
		]);
	});
});
