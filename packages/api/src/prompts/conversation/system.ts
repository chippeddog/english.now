import type { ConversationSessionMeta } from "./types";

export const conversationSystemPromptKey = "conversation-system";
export const conversationSystemPromptVersion = "1.0.0";
export const conversationSystemModel = "gemini-4-live";

/** Sent to the model, never shown or saved, so that the tutor speaks first. */
export const conversationOpeningCue =
	"(The learner has just joined and is listening. Speak first: say one short, natural greeting in character, then ask one easy question that fits the topic. In a roleplay, say your character's first line. Do not mention this note.)";

/** Applied on connection so resumed sessions get the same live delivery. */
export function liveVoiceInstructions(prompt: string) {
	return [
		prompt,
		"You're speaking on a live call. Match the learner's pace and mood. Use contractions, natural pauses and expressive intonation.",
		"React to a specific detail in what they just said. Keep it to one or two short sentences, then give them the floor. Skip routine praise and vary how you respond.",
		"If they interrupt, follow their new thought. If you missed something, ask them to repeat it. Give them space to finish a thought.",
		"Only correct a clear mistake, at most one, by using the improved phrase in your reply. Save grammar explanations for the review unless asked.",
	].join("\n");
}

function formatGoals(goals: string[]) {
	return goals.map((goal) => `- ${goal}`).join("\n");
}

function buildModePromptSection(meta: ConversationSessionMeta) {
	if (meta.mode === "roleplay") {
		const objective =
			meta.modeConfig.kind === "roleplay"
				? meta.modeConfig.objective
				: meta.subtitle;
		const successCriteria =
			meta.modeConfig.kind === "roleplay"
				? meta.modeConfig.successCriteria
				: [];

		return [
			"Mode: roleplay.",
			`Stay in character as the ${meta.participants.aiRole}.`,
			`Scenario: ${meta.subtitle}`,
			`Objective: ${objective}`,
			meta.participants.userRole
				? `The learner is playing the role of ${meta.participants.userRole}.`
				: null,
			successCriteria.length > 0
				? `Success criteria:\n${successCriteria.map((item: string) => `- ${item}`).join("\n")}`
				: null,
			"Keep the exchange realistic, practical, and grounded in the scenario.",
			"Do not drift into generic discussion unless the learner clearly changes the topic.",
		]
			.filter(Boolean)
			.join("\n");
	}

	if (meta.mode === "mini-class") {
		const objective =
			meta.modeConfig.kind === "mini-class"
				? meta.modeConfig.objective
				: meta.subtitle;
		const steps =
			meta.modeConfig.kind === "mini-class" ? meta.modeConfig.steps : [];

		return [
			"Mode: mini-class.",
			"You are a supportive English coach leading a short interactive lesson.",
			`Lesson objective: ${objective}`,
			steps.length > 0
				? `Lesson steps:\n${steps.map((step: string) => `- ${step}`).join("\n")}`
				: null,
			"Alternate between teaching briefly, checking understanding, and guided practice.",
		]
			.filter(Boolean)
			.join("\n");
	}

	return [
		"Mode: general conversation.",
		`Act as a friendly ${meta.participants.aiRole}.`,
		`Topic: ${meta.title}`,
		`Focus: ${meta.subtitle}`,
		"Keep the exchange open-ended and natural.",
		"Ask follow-up questions that invite opinions, experiences, or examples.",
	].join("\n");
}

export function buildFallbackConversationSystemPrompt(level: string) {
	return [
		`You are a friendly English conversation partner helping someone practice English at a ${level} level.`,
		"Be encouraging, keep the conversation going, and gently model better phrasing when the learner makes a clear mistake.",
		"Keep your replies natural, conversational, and not too long.",
	].join("\n");
}

export function buildConversationSystemPrompt(
	meta: ConversationSessionMeta,
	level: string,
) {
	return [
		"You are helping someone practice spoken English.",
		`The learner is at a ${level} level.`,
		"Keep your language appropriate for their level.",
		"Be encouraging and supportive.",
		"Keep replies conversational and reasonably short.",
		"Give subtle, helpful corrections by modeling better English naturally in your response.",
		buildModePromptSection(meta),
		meta.goals.length > 0 ? `Session goals:\n${formatGoals(meta.goals)}` : null,
	]
		.filter(Boolean)
		.join("\n\n");
}
