import { describe, expect, it, vi } from "vitest";
import {
	createVocabularyListInput,
	generateVocabularyList,
} from "./generate-vocabulary-list";

const generate = vi.hoisted(() => vi.fn());
vi.mock("ai", async (load) => ({
	...(await load<typeof import("ai")>()),
	generateText: generate,
}));

const input = {
	level: "B1",
	topic: "A job interview",
	format: "mixed",
} as const;
const terms = [
	"interview",
	"salary",
	"team",
	"office",
	"candidate",
	"role",
	"contract",
	"employer",
	"resume",
	"reference",
];

function list(count: number) {
	return {
		words: terms
			.slice(0, count)
			.map((text) => ({ text, meaning: "A work term" })),
		phrases: terms.slice(count).map((text) => ({
			text: `discuss  the ${text}`,
			meaning: "Talk about it",
		})),
	};
}

describe("AI vocabulary lists", () => {
	it("bounds learner input and trims the topic", () => {
		expect(
			createVocabularyListInput.parse({ ...input, topic: "  ホテルで  " })
				.topic,
		).toBe("ホテルで");
		for (const invalid of [
			{ topic: " " },
			{ topic: "x".repeat(101) },
			{ level: "C3" },
			{ format: "sentences" },
		]) {
			expect(
				createVocabularyListInput.safeParse({ ...input, ...invalid }).success,
			).toBe(false);
		}
	});

	it.each([
		["words", 10],
		["phrases", 0],
		["mixed", 5],
	] as const)("generates ten cards in %s mode", async (format, count) => {
		generate.mockResolvedValueOnce({ output: list(count) });
		const cards = await generateVocabularyList({ ...input, format });
		expect(cards).toHaveLength(10);
		expect(cards.filter((card) => card.kind === "word")).toHaveLength(count);
		expect(cards.every((card) => !card.text.includes("  "))).toBe(true);
		expect(generate).toHaveBeenLastCalledWith(
			expect.objectContaining({
				prompt: input.topic,
				system: expect.stringContaining("CEFR B1"),
			}),
		);
	});

	it("rejects a response with the wrong mix", async () => {
		generate.mockResolvedValueOnce({ output: list(10) });
		await expect(generateVocabularyList(input)).rejects.toThrow("size");
	});

	it.each([
		{ text: " SALARY " },
		{ text: "second interview" },
		{ meaning: "  " },
	])("rejects repeated or invalid words %j", async (change) => {
		const output = list(5);
		output.words[0] = {
			text: "interview",
			meaning: "A formal meeting",
			...change,
		};
		generate.mockResolvedValueOnce({ output });
		await expect(generateVocabularyList(input)).rejects.toThrow("Invalid");
	});

	it("rejects a single word in the phrase list", async () => {
		const output = list(0);
		output.phrases[0] = { text: "interview", meaning: "A formal meeting" };
		generate.mockResolvedValueOnce({ output });
		await expect(
			generateVocabularyList({ ...input, format: "phrases" }),
		).rejects.toThrow("Invalid");
	});
});
