import type { ConversationActivityPayload } from "./conversation-mode";

export type TutorActivity = {
	id: string;
	name: string;
	description: string;
} & (
	| { mode: "general-conversation" }
	| { mode: "roleplay"; aiRole: string }
	| {
			mode: "mini-class";
			phrase: string;
			example: string;
			practice: string;
			challenge: string;
	  }
);

export const TUTOR_ACTIVITIES = [
	{
		id: "free",
		mode: "general-conversation",
		name: "Free talk",
		description:
			"Start with whatever is on your mind and see where the conversation goes.",
	},
	{
		id: "weekend",
		mode: "general-conversation",
		name: "Weekend plans",
		description: "What would your perfect Saturday look like?",
	},
	{
		id: "travel",
		mode: "general-conversation",
		name: "Travel stories",
		description: "Which trip do you still think about?",
	},
	{
		id: "work",
		mode: "general-conversation",
		name: "At work",
		description: "What are you working on right now?",
	},
	{
		id: "food",
		mode: "general-conversation",
		name: "Food & cooking",
		description: "Which dish reminds you of home, and who makes it best?",
	},
	{
		id: "music",
		mode: "general-conversation",
		name: "Music",
		description: "What song brings back a memory for you?",
	},
	{
		id: "movies",
		mode: "general-conversation",
		name: "Movies & TV",
		description: "What would you recommend watching, and why?",
	},
	{
		id: "about-me",
		mode: "general-conversation",
		name: "About me",
		description: "What’s something people are surprised to learn about you?",
	},
	{
		id: "goals",
		mode: "general-conversation",
		name: "Life goals",
		description: "What’s one thing you’d love to do this year?",
	},
	{
		id: "cafe",
		mode: "roleplay",
		name: "At a café",
		aiRole: "barista",
		description: "Order a drink, ask for a change and check the price.",
	},
	{
		id: "interview",
		mode: "roleplay",
		name: "Job interview",
		aiRole: "hiring manager",
		description:
			"Introduce yourself and give an example of a problem you solved.",
	},
	{
		id: "hotel",
		mode: "roleplay",
		name: "Hotel check-in",
		aiRole: "hotel receptionist",
		description: "Check in, ask about breakfast and request a late checkout.",
	},
	{
		id: "airport",
		mode: "roleplay",
		name: "At the airport",
		aiRole: "gate agent",
		description:
			"Your gate has changed. Find out where to go and how long you have before boarding.",
	},
	{
		id: "shopping",
		mode: "roleplay",
		name: "A new jacket",
		aiRole: "shop assistant",
		description:
			"Ask to try on a jacket, find a better size and check the return policy.",
	},
	{
		id: "restaurant",
		mode: "roleplay",
		name: "Dinner out",
		aiRole: "waiter",
		description:
			"Ask for a recommendation, order your meal and request the bill.",
	},
	{
		id: "favors",
		mode: "mini-class",
		name: "Ask for a favor",
		phrase: "Could you…?",
		example: "Could you give me a hand with this box?",
		description:
			"Use “Could you” with a verb to ask someone for help politely.",
		practice:
			"The learner is carrying boxes. Help them ask you to open the door.",
		challenge:
			"They need a neighbor to water their plants while they are away.",
	},
	{
		id: "suggestions",
		mode: "mini-class",
		name: "Make a suggestion",
		phrase: "How about…?",
		example: "How about going ice skating together?",
		description: "Use “How about” with an -ing verb to suggest an activity.",
		practice: "Help the learner suggest taking a walk after lunch.",
		challenge:
			"A friend wants to go out, but it is raining. The learner suggests an indoor activity.",
	},
	{
		id: "past-habits",
		mode: "mini-class",
		name: "Talk about past habits",
		phrase: "I used to…",
		example: "I used to play guitar after school.",
		description:
			"Use “I used to” with a verb for something you did regularly and no longer do.",
		practice:
			"Help the learner describe a daily bike ride they no longer take.",
		challenge: "Ask the learner about a childhood habit that has changed.",
	},
] as const satisfies readonly TutorActivity[];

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

	const base = {
		scenario: activity.id,
		scenarioName: activity.name,
		scenarioDescription: activity.description,
		mode: activity.mode,
	};

	switch (activity.mode) {
		case "roleplay":
			return { ...base, scenarioType: "roleplay", aiRole: activity.aiRole };
		case "mini-class":
			return {
				...base,
				scenarioType: "topic",
				modeConfig: {
					kind: "mini-class",
					lessonId: activity.id,
					objective: activity.description,
					steps: [
						`Model “${activity.example}” and briefly explain how to use “${activity.phrase}”. Ask the learner for a first attempt and wait.`,
						`Guide one more attempt. ${activity.practice} Offer a sentence starter only if needed, then wait for their reply.`,
						`Let them try independently. ${activity.challenge} Wait for their answer before giving one specific piece of feedback on the target phrase.`,
					],
				},
			};
		case "general-conversation":
			return { ...base, scenarioType: "topic" };
	}
}
