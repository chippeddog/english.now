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
	scenarioType: "preset" | "custom";
	scenario: string;
};

export function resolveTutorActivity(
	input: TutorActivityInput,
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

	const activity = TUTOR_ACTIVITIES.find((item) => item.id === scenario);
	if (!activity) return null;

	return {
		scenario: activity.id,
		scenarioName: activity.name,
		scenarioDescription: activity.description,
		scenarioType: activity.aiRole ? "roleplay" : "topic",
		aiRole: activity.aiRole,
	};
}
