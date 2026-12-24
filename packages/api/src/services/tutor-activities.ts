import type { ConversationSuggestion } from "@english.now/db";
import type { ConversationActivityPayload } from "./conversation-mode";

export const TUTOR_ACTIVITIES = [
	{
		id: "free",
		name: "Free talk",
		description: "Share something about your day and ask a question in return.",
	},
	{
		id: "weekend",
		name: "Weekend plans",
		description: "Talk about your plans and ask a follow-up question.",
	},
	{
		id: "travel",
		name: "Travel stories",
		description: "Describe a trip and explain what made it memorable.",
	},
	{
		id: "work",
		name: "At work",
		description: "Explain a project and describe a challenge you faced.",
	},
	{
		id: "cafe",
		name: "At a café",
		aiRole: "barista",
		description: "Order a drink, ask for a change and check the price.",
	},
	{
		id: "interview",
		name: "Job interview",
		aiRole: "hiring manager",
		description:
			"Introduce yourself and give an example of a problem you solved.",
	},
	{
		id: "hotel",
		name: "Hotel check-in",
		aiRole: "hotel receptionist",
		description: "Check in, ask about breakfast and request a late checkout.",
	},
];

export type TutorActivityInput = {
	scenarioType: "preset" | "topic" | "roleplay" | "custom";
	scenario: string;
};

export function resolveTutorActivity(
	input: TutorActivityInput,
	suggestions?: Pick<ConversationSuggestion, "topics" | "roleplays">,
): ConversationActivityPayload | null {
	const { scenario, scenarioType } = input;
	if (scenarioType === "custom") {
		return {
			scenario: "custom",
			scenarioName: scenario,
			scenarioDescription: "Share your opinion and give a specific example.",
			scenarioType: "topic",
		};
	}

	const activity =
		scenarioType === "preset"
			? TUTOR_ACTIVITIES.find((item) => item.id === scenario)
			: (scenarioType === "roleplay"
					? suggestions?.roleplays
					: suggestions?.topics
				)?.find((item) => item.id === scenario);
	if (!activity) return null;

	const aiRole = "aiRole" in activity ? activity.aiRole : undefined;
	return {
		scenario: activity.id,
		scenarioName: activity.name,
		scenarioDescription: activity.description,
		scenarioType: aiRole ? "roleplay" : "topic",
		aiRole,
	};
}
