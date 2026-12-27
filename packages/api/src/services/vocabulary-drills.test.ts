import { describe, expect, it } from "vitest";
import {
	buildVocabularyDrill,
	gradeVocabularyAnswer,
	vocabularyGap,
	writtenDrill,
} from "./vocabulary-drills";

const card = {
	type: "phrase" as const,
	headword: "figure out",
	translation: "з’ясувати",
	definition: "To understand or solve something.",
	example: "We finally figured out what happened.",
	ipa: null,
	partOfSpeech: null,
	repetition: 0,
	lapses: 0,
};
const library = ["get up", "show up", "stay in", "take off"].map(
	(headword) => ({
		...card,
		headword,
	}),
);

describe("vocabulary drills", () => {
	it("rotates the mixed deck and never requires a microphone", () => {
		expect(
			[0, 1, 2, 3].map(
				(i) => buildVocabularyDrill(card, "mixed", i, library).kind,
			),
		).toEqual(["cloze", "listen", "recall", "cloze"]);
		expect(
			buildVocabularyDrill({ ...card, repetition: 1 }, "mixed", 0, library)
				.kind,
		).toBe("listen");
		expect(buildVocabularyDrill(card, "speak", 0, []).kind).toBe("speak");
	});
	it("focuses mixed practice on producing a repeatedly missed item until it recovers", () => {
		const missed = { ...card, lapses: 2 };
		const review = (repetition: number) =>
			buildVocabularyDrill({ ...missed, repetition }, "mixed", 0, library).kind;
		expect([review(0), review(1), review(2)]).toEqual([
			"cloze",
			"recall",
			"listen",
		]);
		expect(
			buildVocabularyDrill({ ...missed, example: null }, "mixed", 0, library)
				.kind,
		).toBe("recall");
		expect(buildVocabularyDrill(missed, "listen", 0, library).kind).toBe(
			"listen",
		);
		expect(buildVocabularyDrill(missed, "speak", 0, library).kind).toBe(
			"speak",
		);
	});
	it("uses one gap and preserves punctuation, including at either end", () => {
		expect(buildVocabularyDrill(card, "cloze", 0, [])).toEqual({
			kind: "cloze",
			before: "We finally ",
			after: " what happened.",
			meaning: card.translation,
		});
		expect(vocabularyGap({ ...card, example: "Figure out why." })).toEqual({
			before: "",
			after: " why.",
			expected: "Figure out",
		});
		expect(
			vocabularyGap({ headword: "study", example: "She studies" }),
		).toEqual({
			before: "She ",
			after: "",
			expected: "studies",
		});
	});
	it.each([
		"Figure out!",
		"Try to figure out what they figured out.",
		"An unrelated sentence.",
		null,
	])(
		"falls back to recall when an example cannot safely be blanked (%s)",
		(example) => {
			expect(
				buildVocabularyDrill({ ...card, example }, "cloze", 0, []),
			).toMatchObject({
				kind: "recall",
				prompt: card.translation,
				hint: null,
			});
		},
	);
	it("does not cut through a compound or contraction", () => {
		expect(
			vocabularyGap({ headword: "well", example: "A well-known author." }),
		).toBeNull();
		expect(
			vocabularyGap({ headword: "we", example: "We'll go home." }),
		).toBeNull();
	});
	it("does not reveal the answer if a meaning is unavailable", () => {
		const missing = { ...card, definition: "Figure out!", translation: null };
		expect(writtenDrill(missing, "recall")?.kind).toBe("cloze");
		const bare = { ...missing, example: null };
		expect(writtenDrill(bare, "recall")).toBeNull();
		expect(buildVocabularyDrill(bare, "mixed", 0, [])).toEqual({
			kind: "dictation",
		});
	});
	it("uses distinct, comparable choices from the library and dictation for small pools", () => {
		const target = { ...card, ipa: "sound" };
		const extras = [
			target,
			{ ...card, headword: " FIGURE OUT!" },
			{ ...target, headword: "homophone" },
			{ ...card, type: "word" as const, headword: "wrong" },
		];
		const small = [...extras, ...library.slice(0, 1)];
		expect(buildVocabularyDrill(target, "listen", 0, small).kind).toBe(
			"dictation",
		);
		const drill = buildVocabularyDrill(target, "listen", 0, [
			...extras,
			...library,
			...library,
		]);
		if (drill.kind !== "listen") throw new Error("Expected choices");
		expect(new Set(drill.choices).size).toBe(4);
		expect(drill.choices).toContain(card.headword);
		expect(
			drill.choices.every((choice) =>
				[card, ...library].some((c) => c.headword === choice),
			),
		).toBe(true);
	});
});

describe("answer-driven scheduling", () => {
	it.each(["speak", "dictation"] as const)(
		"ignores pause punctuation but keeps contractions in %s",
		(drill) => {
			const check = (headword: string, answer: string) =>
				gradeVocabularyAnswer(
					{ ...card, headword },
					{ drill, answer, usedHint: false },
				)?.correct;
			expect(check("one ticket, please", "One ticket please.")).toBe(true);
			expect(check("yes please", "Yes, please!")).toBe(true);
			expect(check("we’ll see", "Well see.")).toBe(false);
		},
	);

	it("requires the missing surface form, but accepts the dictionary form on recall", () => {
		const attempt = {
			drill: "cloze" as const,
			answer: "  FIGURED  out! ",
			usedHint: false,
		};
		expect(gradeVocabularyAnswer(card, attempt)).toEqual({
			correct: true,
			quality: 4,
			expected: "figured out",
		});
		expect(
			gradeVocabularyAnswer(card, { ...attempt, answer: "figure out" })
				?.quality,
		).toBe(1);
		expect(
			gradeVocabularyAnswer(card, {
				...attempt,
				drill: "recall",
				answer: "figure out",
			})?.quality,
		).toBe(4);
		expect(
			gradeVocabularyAnswer({ ...card, example: null }, attempt),
		).toBeNull();
	});
	it.each(["recall", "listen", "speak", "dictation"] as const)(
		"grades %s from the actual answer",
		(drill) => {
			const repeated = { ...card, repetition: 2 };
			const attempt = { drill, answer: card.headword, usedHint: false };
			expect(gradeVocabularyAnswer(repeated, attempt)?.quality).toBe(
				drill === "recall" || drill === "speak" ? 5 : 4,
			);
			expect(
				gradeVocabularyAnswer(repeated, { ...attempt, usedHint: true })
					?.quality,
			).toBe(3);
			for (const answer of ["figure", "figure it out", "", null]) {
				expect(
					gradeVocabularyAnswer(repeated, { ...attempt, answer }),
				).toMatchObject({ correct: false, quality: 1 });
			}
		},
	);
});
