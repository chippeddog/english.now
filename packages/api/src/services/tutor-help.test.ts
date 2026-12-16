import { describe, expect, it } from "vitest";
import {
	buildTutorQuestionPrompt,
	tutorAnswerSchema,
	tutorQuestionSchema,
} from "../prompts/conversation/ask";
import {
	advanceLearnerTurn,
	countLearnerReplies,
	shouldReply,
} from "./call-tutors";

describe("No rush", () => {
	it("holds multiple pauses until Done or a switch back to automatic replies", () => {
		const first = advanceLearnerTurn("speaking", "commit");
		expect(shouldReply(first, true)).toBe(false);
		const next = advanceLearnerTurn(first, "start");
		expect(shouldReply(next, false)).toBe(false);
		const second = advanceLearnerTurn(next, "commit");
		expect(shouldReply(second, true)).toBe(false);
		expect(shouldReply(second, false)).toBe(true);
		expect(shouldReply(advanceLearnerTurn(second, "done"), true)).toBe(true);
	});

	it("waits for the last audio commit when Done arrives mid-speech", () => {
		const finishing = advanceLearnerTurn("speaking", "done");
		expect(shouldReply(finishing, true)).toBe(false);
		expect(advanceLearnerTurn(finishing, "done")).toBe(finishing);
		expect(shouldReply(advanceLearnerTurn(finishing, "commit"), true)).toBe(
			true,
		);
		expect(advanceLearnerTurn("idle", "done")).toBe("idle");
	});

	it("counts a split voice reply once alongside older and typed replies", () => {
		const metadata = { voiceReplyId: "first" };
		expect(
			countLearnerReplies([
				{ id: "clip-b", metadata },
				{ id: "clip-a", metadata },
				{ id: "old-voice", metadata: null },
				{ id: "text" },
			]),
		).toBe(3);
	});
});

describe("asking in the learner's language", () => {
	it("accepts a short multilingual question but rejects empty and oversized input", () => {
		const parse = (question: string) =>
			tutorQuestionSchema.safeParse({ sessionId: "id", question });
		expect(parse("  Як сказати?  ").data?.question).toBe("Як сказати?");
		expect(parse(" \n ").success).toBe(false);
		expect(parse("a".repeat(501)).success).toBe(false);
	});

	it("keeps the question, scene and transcript out of the system instructions", () => {
		const question = "كيف أطلب القهوة؟";
		const meta = {
			title: "At a café",
			subtitle: "Choose a drink",
			participants: { aiRole: "barista" },
		};
		const { system, prompt } = buildTutorQuestionPrompt({
			question,
			meta,
			level: "beginner",
			nativeLanguage: "Ukrainian",
			history: [{ role: "assistant", content: "a".repeat(1200) }],
		});
		expect(system).not.toContain(question);
		expect(system).not.toContain(meta.title);
		expect(JSON.parse(prompt)).toMatchObject({
			question,
			preferredLanguage: "Ukrainian",
			roles: meta.participants,
			dialogue: [{ role: "assistant", content: "a".repeat(1000) }],
		});
	});

	it("requires both an English line and an explanation", () => {
		const answer = {
			english: "Can I get a latte?",
			explanation: "Так можна замовити лате.",
		};
		expect(tutorAnswerSchema.parse(answer)).toEqual(answer);
		expect(
			tutorAnswerSchema.safeParse({ ...answer, english: " " }).success,
		).toBe(false);
		expect(
			tutorAnswerSchema.safeParse({ ...answer, explanation: "" }).success,
		).toBe(false);
	});
});
