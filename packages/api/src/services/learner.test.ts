import { describe, expect, it } from "vitest";
import { buildConversationHintSystemPrompt } from "../prompts/conversation/hint";
import { buildConversationTranslationSystemPrompt } from "../prompts/conversation/translation";
import { getCallTutor, tutorInstructions } from "./call-tutors";
import { LEARNER_AGES, learnerAgeNote, learnerGenderNote } from "./learner";

const meta = {
	mode: "general",
	title: "Weekend plans",
	subtitle: "Talk about the weekend",
	goals: [],
	participants: { aiRole: "friend" },
	modeConfig: { kind: "general" },
} as unknown as Parameters<typeof buildConversationHintSystemPrompt>[0]["meta"];

describe("what the learner said about themselves", () => {
	it("tells translations which word forms fit the learner", () => {
		const hint = (gender: string | null) =>
			buildConversationHintSystemPrompt({
				meta,
				level: "beginner",
				nativeLanguage: "Ukrainian",
				gender,
			});
		expect(hint("female")).toContain("feminine");
		expect(hint("male")).toContain("masculine");
		expect(
			buildConversationTranslationSystemPrompt("Ukrainian", "female"),
		).toContain("feminine");
	});

	it("changes nothing when the learner would rather not say", () => {
		expect(learnerGenderNote(null)).toBeNull();
		expect(learnerAgeNote(null)).toBeNull();
		expect(learnerAgeNote("anything else")).toBeNull();
		expect(buildConversationTranslationSystemPrompt("Ukrainian", null)).toBe(
			buildConversationTranslationSystemPrompt("Ukrainian"),
		);
		const tutor = getCallTutor("leo");
		expect(tutorInstructions(tutor, "beginner", null)).toBe(
			tutorInstructions(tutor, "beginner"),
		);
	});

	it("keeps calls with teenagers suitable for school age", () => {
		const tutor = getCallTutor("maya");
		expect(tutorInstructions(tutor, "beginner", "under-18")).toContain(
			"school age",
		);
		for (const age of LEARNER_AGES.slice(1))
			expect(tutorInstructions(tutor, "beginner", age)).not.toContain(
				"school age",
			);
	});
});
