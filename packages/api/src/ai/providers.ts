import {
	createOpenAI,
	type OpenAIResponsesProviderOptions,
} from "@ai-sdk/openai";
import { env } from "@english.now/env/server";

export const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY });

function responseSettings(modelId: string, reasoningEffort: "none" | "medium") {
	return {
		model: openai.responses(modelId),
		providerOptions: {
			openai: {
				// The installed SDK needs forceReasoning to forward GPT-6 effort settings.
				forceReasoning: true,
				reasoningEffort,
				store: false,
			} satisfies OpenAIResponsesProviderOptions,
		},
	};
}

export const languageHelp = responseSettings("gpt-6-luna", "none");
export const sessionReview = responseSettings("gpt-6.2-sol", "medium");
