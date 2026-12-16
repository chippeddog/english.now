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
		opening: "Hi! What are you up to this weekend?",
		name: "Weekend plans",
		description: "Talk about your plans and ask a follow-up question.",
	},
	{
		id: "travel",
		opening: "Where did you go on your last trip?",
		name: "Travel stories",
		description: "Describe a trip and explain what made it memorable.",
	},
	{
		id: "work",
		opening: "What are you working on at the moment?",
		name: "At work",
		description: "Explain a project and describe a challenge you faced.",
	},
	{
		id: "cafe",
		opening: "Hi! What can I get you today?",
		name: "At a café",
		aiRole: "barista",
		description: "Order a drink, ask for a change and check the price.",
	},
	{
		id: "interview",
		opening:
			"Thanks for coming in today. Could you tell me a little about yourself?",
		name: "Job interview",
		aiRole: "hiring manager",
		description:
			"Introduce yourself and give an example of a problem you solved.",
	},
	{
		id: "hotel",
		opening: "Welcome! What name is your reservation under?",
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
): (ConversationActivityPayload & { opening?: string }) | null {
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
		opening: "opening" in activity ? activity.opening : undefined,
		scenarioName: activity.name,
		scenarioDescription: activity.description,
		scenarioType: aiRole ? "roleplay" : "topic",
		aiRole,
	};
}
