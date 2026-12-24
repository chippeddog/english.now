import { describe, expect, it } from "vitest";
import {
	assembleSessionReport,
	buildLanguageReport,
	reportTranscript,
	type SessionReportAnalysis,
	sessionReportSchema,
} from "./conversation-report";
import type { SpeechReport } from "./speech-report";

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
const upgrade = {
	turn: 3,
	sourceText: "I need more time to decide.",
	suggestedText: "I need to think it over.",
	expression: "think it over",
	area: "vocabulary" as const,
	level: "B1" as const,
	explanation: "This fits an open decision.",
};
const analysis: SessionReportAnalysis = {
	mistakes: [fix],
	upgrades: [upgrade],
	sayMore: [],
	strength: null,
	notes: {
		vocabularyRange: "You used everyday words. ",
		vocabularyControl: "Your words were precise.",
		grammarAccuracy: "The past tense slipped once.",
		grammarRange: " ",
		cohesion: "You answered in single sentences.",
		development: "You could add reasons.",
	},
	scores: { vocabulary: 70, grammar: 48.4, coherence: 62 },
};
const typed: SpeechReport = {
	scores: { pronunciation: null, fluency: null },
	problems: [],
};

describe("session report", () => {
	it("binds repeated quotes to the right turn using UTF-16 offsets", () => {
		expect(transcript[0]?.role).toBe("assistant");
		const report = assembleSessionReport(transcript, analysis, typed);
		expect(report.problems).toMatchObject([
			{
				type: "grammar",
				feedbackKind: "mistake",
				criterion: "grammarAccuracy",
				title: "Past tense",
				transcriptSpan: {
					messageId: "two",
					start: 3,
					end: 3 + fix.sourceText.length,
				},
			},
			{
				type: "vocabulary",
				feedbackKind: "rephrase",
				criterion: "vocabularyRange",
				title: "think it over",
				vocabularyItems: ["think it over"],
				level: "B1",
			},
		]);
	});
	it("averages only the skills it could measure", () => {
		const text = assembleSessionReport(transcript, analysis, typed);
		expect(text.version).toBe(2);
		expect(text.scores).toEqual({
			pronunciation: null,
			vocabulary: 70,
			grammar: 48,
			fluency: null,
			coherence: 62,
		});
		expect(text.overallScore).toBe(60);
		// An empty note would leave a blank line in the report.
		expect(text.notes).not.toHaveProperty("grammarRange");
		expect(text.notes?.vocabularyRange).toBe("You used everyday words.");
		const voice = assembleSessionReport(transcript, analysis, {
			...typed,
			scores: { pronunciation: 90, fluency: 80 },
		});
		expect(voice.overallScore).toBe(70);
	});
	it("files each upgrade under the part of the skill it develops", () => {
		const { problems } = buildLanguageReport(
			reportTranscript([
				message("a", "user", "I like it. It is cheap."),
				message("b", "user", "I have a friend. He lives in Rome."),
			]),
			{
				...analysis,
				mistakes: [],
				upgrades: [
					{
						...upgrade,
						turn: 1,
						sourceText: "I like it. It is cheap.",
						suggestedText: "I like it because it's cheap.",
						expression: "because",
						area: "cohesion",
					},
					{
						...upgrade,
						turn: 2,
						sourceText: "I have a friend. He lives in Rome.",
						suggestedText: "I have a friend who lives in Rome.",
						// Not in the new line, so there is no expression to save.
						expression: "that lives",
						area: "grammar",
					},
				],
			},
		);
		expect(problems).toMatchObject([
			{ criterion: "cohesion", type: "vocabulary", title: "because" },
			{
				criterion: "grammarRange",
				type: "grammar",
				title: "I have a friend who lives in Rome.",
				vocabularyItems: undefined,
			},
		]);
	});
	it("rejects fabricated quotes, tutor examples, cosmetic edits and overlapping suggestions", () => {
		const tutor = { ...fix, turn: 1, sourceText: "Where did you go?" };
		const invalid = buildLanguageReport(transcript, {
			...analysis,
			mistakes: [
				tutor,
				{ ...fix, sourceText: "A made-up sentence." },
				{ ...fix, suggestedText: "i go there yesterday!" },
				{ ...fix, explanation: " " },
			],
			upgrades: [],
			strength: tutor,
			sayMore: [
				{ ...tutor, question: "Why?" },
				{ turn: 3, sourceText: "Something else.", question: "Why?" },
			],
		});
		expect(invalid).toEqual({
			problems: [],
			strength: undefined,
			sayMore: [],
		});
		expect(
			buildLanguageReport(transcript, {
				...analysis,
				mistakes: [fix, fix],
				upgrades: [{ ...upgrade, sourceText: "go there" }],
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
		const { problems } = buildLanguageReport(transcript, {
			...analysis,
			mistakes: [{ ...article, turn: 5 }, { ...article, turn: 4 }, fix],
		});
		expect(problems.map((p) => p.messageId)).toEqual(["two", "three", "two"]);
	});
	it("keeps a strength and a question in the learner's own words", () => {
		const praise = {
			turn: 3,
			sourceText: "i need more time to decide",
			explanation: "It bought you time politely.",
		};
		const clean = buildLanguageReport(transcript, {
			...analysis,
			mistakes: [],
			upgrades: [],
			strength: praise,
			sayMore: [{ ...praise, question: " What is the choice? " }],
		});
		expect(clean).toEqual({
			problems: [],
			strength: {
				messageId: "two",
				quote: "I need more time to decide",
				explanation: praise.explanation,
			},
			sayMore: [
				{
					messageId: "two",
					quote: "I need more time to decide",
					question: "What is the choice?",
				},
			],
		});
		expect(
			buildLanguageReport(transcript, {
				...analysis,
				strength: { ...praise, sourceText: fix.sourceText },
			}).strength,
		).toBeUndefined();
	});
	it("stops the model from padding the report", () => {
		expect(sessionReportSchema.safeParse(analysis).success).toBe(true);
		expect(
			sessionReportSchema.safeParse({
				...analysis,
				mistakes: Array(7).fill(fix),
			}).success,
		).toBe(false);
	});
});
