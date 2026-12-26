import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	lookUpTerm,
	parseVocabularyText,
	vocabularyText,
} from "./vocabulary-catalog";

const generate = vi.hoisted(() => vi.fn());
vi.mock("ai", async (load) => ({
	...(await load<typeof import("ai")>()),
	generateText: generate,
}));

function parse(raw: string) {
	const term = parseVocabularyText(raw);
	return term && `${term.kind}: ${term.text}`;
}

describe("vocabulary text", () => {
	it("treats a term with a space as a phrase", () => {
		expect(parse("resilient")).toBe("word: resilient");
		expect(parse("well-known")).toBe("word: well-known");
		expect(parse("ice cream")).toBe("phrase: ice cream");
		expect(parse(" resilient ")).toBe("word: resilient");
	});

	it("gives variants of one term the same catalog entry", () => {
		for (const variant of [
			"break a leg",
			"Break a leg.",
			"break  a\u00a0leg!",
			"“Break a leg”",
			"'break a leg'",
			'"break a leg",',
		]) {
			expect(parse(variant)).toBe("phrase: break a leg");
		}
	});

	it("keeps the punctuation that belongs to a term", () => {
		expect(parse("don’t")).toBe("word: don't");
		expect(parse("o'clock")).toBe("word: o'clock");
		expect(parse("'cause")).toBe("word: 'cause");
		expect(parse("How are you?")).toBe("phrase: how are you?");
		expect(parse("one ticket, please")).toBe("phrase: one ticket, please");
		expect(parse("and/or")).toBe("word: and/or");
		expect(parse("a.m.")).toBe("word: a.m.");
		expect(parse("a.m")).toBe("word: a.m.");
	});

	it("accepts other scripts, which the dictionary can translate", () => {
		expect(parse("Собака")).toBe("word: собака");
		expect(parse("犬")).toBe("word: 犬");
	});

	it("rejects text without letters and bounds the input", () => {
		for (const raw of ["", "  ", "!!!", "123", "?"]) {
			expect(parse(raw)).toBeNull();
		}
		expect(vocabularyText.safeParse("  ").success).toBe(false);
		expect(vocabularyText.safeParse("a".repeat(300)).success).toBe(true);
		expect(vocabularyText.safeParse("a".repeat(301)).success).toBe(false);
	});
});

describe("dictionary lookup", () => {
	const entry = {
		definition: "Able to recover quickly",
		example: "Children are resilient.",
		partOfSpeech: "adjective",
		ipa: "/rɪˈzɪliənt/",
		level: "C1",
		translation: "стійкий",
		literalTranslation: null,
	};

	function lookUp(raw: string, output: object) {
		generate.mockResolvedValue({ output });
		const term = parseVocabularyText(raw);
		if (!term) throw new Error("Nothing to look up");
		return lookUpTerm(term, "uk");
	}

	beforeEach(() => generate.mockReset());

	it("describes and translates a term in one request", async () => {
		const result = await lookUp("I'm in", {
			isEnglish: true,
			suggestion: null,
			entry,
		});
		expect(result).toEqual({ status: "found", entry });
		expect(generate).toHaveBeenCalledTimes(1);
		const { prompt, system } = generate.mock.calls[0]?.[0] ?? {};
		expect(prompt).toBe("I'm in");
		expect(system).toContain("Ukrainian");
		expect(system).not.toContain("I'm in");
	});

	it("offers the term the learner probably meant", async () => {
		expect(
			await lookUp("recieve", {
				isEnglish: false,
				suggestion: "“receive”.",
				entry: null,
			}),
		).toEqual({ status: "rejected", suggestion: "receive" });
	});

	it("never suggests the text that was just rejected", async () => {
		for (const suggestion of ["Asdfgh", "", null]) {
			expect(
				await lookUp("asdfgh", { isEnglish: false, suggestion, entry: null }),
			).toEqual({ status: "rejected", suggestion: null });
		}
	});
});
