import { describe, expect, it } from "vitest";
import {
	assembleSessionReport,
	buildLanguageReport,
	buildSpeechReport,
	reportTranscript,
	sessionReportSchema,
} from "./conversation-report";
import { limitReviewForPreview } from "./conversation-review";

const message = (
	id: string,
	role: string,
	content: string,
	channel: "live" | "messages" = "messages",
) => ({ id, role, content, channel, metadata: null, audioUrl: null });
const transcript = reportTranscript([
	message("hidden", "system", "Internal"),
	message("t", "assistant", "Where did you go?"),
	message("one", "user", "I go there yesterday."),
	message(
		"two",
		"user",
		"🙂 I go there yesterday. I need more time to decide.",
		"live",
	),
	message("three", "user", "He is doctor."),
	message("four", "user", "He is doctor.", "live"),
]);
const fix = {
	turn: 3,
	sourceText: "I go there yesterday.",
	suggestedText: "I went there yesterday.",
	type: "grammar" as const,
	subtype: "Past tense",
	severity: "high" as const,
	explanation: "Use the past for yesterday.",
};
const native = {
	turn: 3,
	sourceText: "I need more time to decide.",
	suggestedText: "I need to think it over.",
	expression: "think it over",
	explanation: "This fits an open decision.",
};
const analysis = sessionReportSchema.parse({
	grammarScore: 48,
	vocabularyScore: 70,
	mistakes: [fix],
	nativeRephrases: [native],
	strength: null,
});

describe("session report", () => {
	it("keeps tutor context and binds repeated quotes to the right turn using UTF-16 offsets", () => {
		expect(transcript[0]?.role).toBe("assistant");
		const report = assembleSessionReport(
			transcript,
			analysis,
			buildSpeechReport([]),
		);
		expect(report.problems[0]?.transcriptSpan).toEqual({
			messageId: "two",
			start: 3,
			end: 3 + fix.sourceText.length,
		});
		expect(report.problems[1]).toMatchObject({
			feedbackKind: "rephrase",
			vocabularyItems: ["think it over"],
		});
		expect(report.tasks.map((t) => t.problemId)).toEqual(
			report.problems.map((p) => p.id),
		);
		expect(report.scores.pronunciation).toBeNull();
		expect(report.overallScore).toBe(59);
	});
	it("rejects fabricated quotes, tutor examples, cosmetic edits and overlapping suggestions", () => {
		const tutor = { ...fix, turn: 1, sourceText: "Where did you go?" };
		const invalid = buildLanguageReport(transcript, {
			...analysis,
			mistakes: [
				tutor,
				{ ...fix, sourceText: "A made-up sentence." },
				{ ...fix, suggestedText: "i go there yesterday!" },
			],
			nativeRephrases: [],
			strength: tutor,
		});
		expect(invalid.problems).toEqual([]);
		expect(invalid.strength).toBeUndefined();
		expect(
			buildLanguageReport(transcript, {
				...analysis,
				mistakes: [fix, fix],
				nativeRephrases: [{ ...native, sourceText: "go there" }],
			}).problems,
		).toHaveLength(1);
	});
	it("shows the unedited transcript when a model standardizes apostrophes or punctuation", () => {
		const history = reportTranscript([
			message("id", "user", "i didn’t saw it", "live"),
		]);
		const report = buildLanguageReport(history, {
			...analysis,
			mistakes: [
				{
					...fix,
					turn: 1,
					sourceText: "I didn't saw it.",
					suggestedText: "I didn't see it.",
				},
				{ ...fix, turn: 1, sourceText: "aw", suggestedText: "ee" },
			],
		});
		expect(report.problems).toHaveLength(1);
		expect(report.problems[0]?.sourceText).toBe("i didn’t saw it");
	});
	it("ignores article-only changes in speech but keeps them for typed messages", () => {
		const article = {
			...fix,
			sourceText: "He is doctor.",
			suggestedText: "He is a doctor.",
			severity: "low" as const,
		};
		const report = assembleSessionReport(
			transcript,
			{
				...analysis,
				mistakes: [{ ...article, turn: 5 }, { ...article, turn: 4 }, fix],
			},
			buildSpeechReport([]),
		);
		expect(report.problems.map((p) => p.messageId)).toEqual([
			"two",
			"three",
			"two",
		]);
		const preview = limitReviewForPreview(report, 2);
		expect(preview.problems.map((p) => p.feedbackKind)).toEqual([
			"mistake",
			"rephrase",
		]);
		expect(preview.tasks.map((t) => t.problemId)).toEqual(
			preview.problems.map((p) => p.id),
		);
		expect(preview.stats.totalTasks).toBe(3);
	});
	it("allows no mistakes and prevents the model from padding the report", () => {
		expect(
			sessionReportSchema.safeParse({
				...analysis,
				mistakes: Array(4).fill(fix),
			}).success,
		).toBe(false);
		const clean = buildLanguageReport(transcript, {
			...analysis,
			mistakes: [],
			nativeRephrases: [],
			strength: native,
		});
		expect(clean.problems).toEqual([]);
		expect(clean.strength?.quote).toBe(native.sourceText);
	});
	it("uses assessed speech only, separates strengths, and locates the weak occurrence", () => {
		const word = (word: string, accuracyScore: number, errorType = "None") => ({
			word,
			accuracyScore,
			errorType,
			phonemes: [],
		});
		const sample = {
			messageId: "msg",
			referenceText: "Really really clear",
			pronunciationScore: 83,
			completenessScore: 80,
			fluencyScore: 105,
			prosodyScore: 95,
			words: [
				word("really", 95),
				word("really", 42),
				word("clear", 97),
				word("junk", 0, "Insertion"),
			],
		};
		const result = buildSpeechReport([sample]);
		expect(result.speech).toMatchObject({
			fluency: 100,
			clearWords: [{ text: "clear", score: 97 }],
		});
		expect(result.problems).toHaveLength(1);
		expect(result.problems[0]?.transcriptSpan).toEqual({
			messageId: "msg",
			start: 7,
			end: 13,
		});
		expect(
			buildSpeechReport([{ ...sample, words: [word("really", 0, "Omission")] }])
				.score,
		).toBeNull();
	});
});
