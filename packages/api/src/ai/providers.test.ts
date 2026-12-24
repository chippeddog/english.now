import { generateText, Output } from "ai";
import { afterEach, expect, it, vi } from "vitest";
import { conversationHintSchema } from "../prompts/conversation/hint";
import { sessionReportSchema } from "../services/conversation-report";
import { languageHelp, sessionReview } from "./providers";

afterEach(() => {
	vi.unstubAllGlobals();
});

function mockResponse(output: unknown) {
	const send = vi.fn<typeof fetch>().mockResolvedValueOnce(
		Response.json({
			created_at: 1_700_000_000,
			output: [
				{
					id: "msg_1",
					type: "message",
					role: "assistant",
					content: [
						{
							type: "output_text",
							text: JSON.stringify(output),
							annotations: [],
						},
					],
				},
			],
		}),
	);
	vi.stubGlobal("fetch", send);
	return () => JSON.parse(String(send.mock.calls[0]?.[1]?.body));
}

it("sends the Luna effort setting through the SDK and parses a structured hint", async () => {
	const hint = {
		text: "A coffee, please.",
		translation: "Un café, por favor.",
	};
	const requestBody = mockResponse(hint);

	const result = await generateText({
		...languageHelp,
		prompt: "What would you like?",
		output: Output.object({ schema: conversationHintSchema }),
	});

	const body = requestBody();
	expect(body).toMatchObject({
		model: "gpt-6-luna",
		reasoning: { effort: "none" },
		store: false,
		text: { format: { type: "json_schema" } },
	});
	expect(body).not.toHaveProperty("temperature");
	expect(result.output).toEqual(hint);
});

it("requests structured session reports from Sol with medium reasoning", async () => {
	const report = {
		mistakes: [],
		upgrades: [],
		sayMore: [],
		strength: null,
		notes: {
			vocabularyRange: "You used varied words.",
			vocabularyControl: "Your words were precise.",
			grammarAccuracy: "Your tenses were right.",
			grammarRange: "You used simple sentences.",
			cohesion: "Your ideas were easy to follow.",
			development: "You answered the question.",
		},
		scores: { vocabulary: 90, grammar: 80, coherence: 85 },
	};
	const requestBody = mockResponse(report);

	const result = await generateText({
		...sessionReview,
		prompt: "I visited the museum yesterday.",
		output: Output.object({ schema: sessionReportSchema }),
	});

	const body = requestBody();
	expect(body).toMatchObject({
		model: "gpt-6.2-sol",
		reasoning: { effort: "medium" },
		store: false,
		text: { format: { type: "json_schema" } },
	});
	expect(body).not.toHaveProperty("temperature");
	expect(result.output).toEqual(report);
});
