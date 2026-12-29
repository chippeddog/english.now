import type {
	ConversationReview,
	ConversationReviewProblem,
	ConversationReviewSound,
	ConversationSession,
} from "@english.now/db";
import { describe, expect, it } from "vitest";
import {
	getResolvedReview,
	limitReviewForPreview,
	REVIEW_TIMEOUT_MS,
	toClientSession,
} from "./conversation-review";
import { criterionOf } from "./report-criteria";

const problem = (
	id: string,
	details: Partial<ConversationReviewProblem> = {},
): ConversationReviewProblem => ({
	id,
	type: "grammar",
	feedbackKind: "mistake",
	title: "Past tense",
	sourceText: "I go there yesterday.",
	suggestedText: "I went there yesterday.",
	explanation: "Yesterday is in the past.",
	severity: "medium",
	...details,
});
const sound = (
	phoneme: string,
	status: ConversationReviewSound["status"],
): ConversationReviewSound => ({
	phoneme,
	status,
	score: 50,
	count: 4,
	words: ["think"],
});

function review(problems: ConversationReviewProblem[]): ConversationReview {
	return {
		version: 2,
		availability: "ready",
		overallScore: 70,
		scores: { grammar: 70, vocabulary: 70, pronunciation: null },
		problems,
		sayMore: [{ messageId: "m", quote: "It was good.", question: "Why?" }],
		speech: {
			assessedReplies: 3,
			fluency: 80,
			completeness: 90,
			prosody: 70,
			clearWords: [],
			sounds: [sound("th", "weak"), sound("s", "solid")],
		},
		stats: { totalProblems: problems.length },
	};
}

describe("limitReviewForPreview", () => {
	const full = review([
		problem("one"),
		problem("two"),
		problem("three", { type: "vocabulary" }),
		problem("four", { type: "vocabulary", feedbackKind: "rephrase" }),
		problem("five", { type: "pronunciation", phoneme: "th" }),
	]);

	it("shows one mistake and one upgrade, and counts the rest by part", () => {
		const preview = limitReviewForPreview(full, 2);
		expect(preview.problems.map(({ id }) => id)).toEqual(["one", "four"]);
		expect(preview.stats).toEqual({
			totalProblems: 5,
			hidden: {
				grammarAccuracy: 1,
				vocabularyControl: 1,
				sounds: 1,
				development: 1,
			},
		});
		expect(preview.scores).toEqual(full.scores);
	});

	it("doesn't leak hidden corrections through the rest of the report", () => {
		const preview = limitReviewForPreview(full, 2);
		expect(preview.sayMore).toBeUndefined();
		expect(preview.speech?.sounds?.map(({ words }) => words)).toEqual([
			[],
			["think"],
		]);
		const open = limitReviewForPreview(full, 5);
		expect(open.speech?.sounds?.[0]?.words).toEqual(["think"]);
	});
});

describe("criterionOf", () => {
	it("places corrections from every report version", () => {
		expect(criterionOf(problem("a", { criterion: "cohesion" }))).toBe(
			"cohesion",
		);
		expect(criterionOf(problem("b"))).toBe("grammarAccuracy");
		expect(criterionOf(problem("c", { type: "pronunciation" }))).toBe("sounds");
		// Vocabulary advice was an optional upgrade before feedbackKind existed.
		expect(
			criterionOf(
				problem("d", { type: "vocabulary", feedbackKind: undefined }),
			),
		).toBe("vocabularyRange");
		expect(criterionOf(problem("e", { feedbackKind: undefined }))).toBe(
			"grammarAccuracy",
		);
	});
});

function session(details: Partial<ConversationSession> = {}) {
	const now = new Date();
	return {
		id: "session",
		userId: "user",
		scenario: "Travel",
		tutorId: "maya",
		voiceLimitSeconds: null,
		voiceStartedAt: null,
		durationSeconds: 90,
		mode: "general-conversation",
		level: "beginner",
		context: null,
		status: "completed",
		reviewStatus: "processing",
		reviewGeneratedAt: null,
		review: null,
		createdAt: now,
		updatedAt: now,
		deletedAt: null,
		...details,
	} satisfies ConversationSession;
}

describe("getResolvedReview", () => {
	const status = (details: Partial<ConversationSession>) =>
		getResolvedReview({ session: session(details), legacyFeedback: null })
			.reviewStatus;

	it("offers a retry once every attempt at the report must be over", () => {
		const ago = (ms: number) => new Date(Date.now() - ms);
		expect(status({ updatedAt: ago(REVIEW_TIMEOUT_MS - 60_000) })).toBe(
			"processing",
		);
		expect(status({ updatedAt: ago(REVIEW_TIMEOUT_MS + 1) })).toBe("failed");
	});

	it("leaves unfinished sessions alone", () => {
		expect(status({ status: "active", reviewStatus: "pending" })).toBe(
			"pending",
		);
	});
});

describe("toClientSession", () => {
	it("never sends the tutor's instructions to the browser", () => {
		const client = toClientSession(
			session({
				context: {
					mode: "general-conversation",
					display: { title: "A trip to Rome", subtitle: "" },
					goals: [],
					participants: { aiRole: "Guide" },
					modeConfig: { kind: "general-conversation", topicId: "travel" },
					systemPrompt: "SECRET",
				},
			}),
		);
		expect(client.title).toBe("A trip to Rome");
		expect(client.tutorId).toBe("maya");
		expect(JSON.stringify(client)).not.toContain("SECRET");
	});
});
