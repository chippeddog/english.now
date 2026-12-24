import type {
	ConversationReviewCriterion,
	ConversationReviewProblem,
	ConversationReviewSkill,
} from "@english.now/db";

/** The five skills in report order, with the parts that hold corrections. */
export const REPORT_SKILLS: ReadonlyArray<{
	skill: ConversationReviewSkill;
	criteria: readonly ConversationReviewCriterion[];
}> = [
	{ skill: "pronunciation", criteria: ["sounds"] },
	{ skill: "vocabulary", criteria: ["vocabularyRange", "vocabularyControl"] },
	{ skill: "grammar", criteria: ["grammarAccuracy", "grammarRange"] },
	{ skill: "fluency", criteria: [] },
	{ skill: "coherence", criteria: ["cohesion", "development"] },
];

/** An optional upgrade to a line that was already correct. */
export function isUpgrade({
	type,
	feedbackKind,
}: Pick<ConversationReviewProblem, "type" | "feedbackKind">) {
	return feedbackKind
		? feedbackKind === "rephrase"
		: // Before feedbackKind, vocabulary suggestions were optional upgrades.
			type === "vocabulary";
}

/** Older reports don't store a criterion, but their type implies one. */
export function criterionOf(
	problem: Pick<
		ConversationReviewProblem,
		"type" | "feedbackKind" | "criterion"
	>,
): ConversationReviewCriterion {
	if (problem.criterion) return problem.criterion;
	if (problem.type === "pronunciation") return "sounds";
	if (problem.type === "grammar")
		return isUpgrade(problem) ? "grammarRange" : "grammarAccuracy";
	return isUpgrade(problem) ? "vocabularyRange" : "vocabularyControl";
}
