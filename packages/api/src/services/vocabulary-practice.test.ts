import { describe, expect, it, vi } from "vitest";
import {
	applyVocabularyReview,
	deriveVocabularyMastery,
	isVocabularyItemDue,
	previewVocabularyInterval,
} from "./sm-2";
import {
	getRecallPrompt,
	loadVocabularyPages,
	maskTargetInSentence,
	matchesVocabularyAnswer,
	selectPracticeCards,
	splitHighlightTarget,
	VOCABULARY_GRADES,
} from "./vocabulary-practice";

const fresh = { repetition: 0, intervalDays: 0, easeFactor: 2.5, lapses: 0 };
const reviewedAt = new Date("2026-03-01T12:00:00Z");

describe("vocabulary scheduling", () => {
	it("keeps missed cards in learning until their four-hour retry", () => {
		const review = applyVocabularyReview({ ...fresh, reviewedAt, quality: 1 });
		expect(deriveVocabularyMastery(review)).toBe("learning");
		expect(isVocabularyItemDue(review.nextReviewAt, reviewedAt)).toBe(false);
		expect(review.nextReviewAt.toISOString()).toBe("2026-03-01T16:00:00.000Z");
		expect(isVocabularyItemDue(review.nextReviewAt, review.nextReviewAt)).toBe(
			true,
		);
	});
	it.each([
		[1, 4, 4],
		[3, 12, 72],
		[4, 24, 144],
		[5, 72, 216],
	])(
		"gives rating %i distinct first and second intervals",
		(quality, firstHours, secondHours) => {
			const first = applyVocabularyReview({ ...fresh, reviewedAt, quality });
			const second = applyVocabularyReview({ ...first, reviewedAt, quality });
			expect(first.nextReviewAt.getTime() - reviewedAt.getTime()).toBe(
				firstHours * 3600000,
			);
			expect(second.nextReviewAt.getTime() - reviewedAt.getTime()).toBe(
				secondHours * 3600000,
			);
		},
	);
	it("shows the saved interval, even when restarting from a lapse", () => {
		let card = fresh;
		for (const grade of [...VOCABULARY_GRADES, ...VOCABULARY_GRADES]) {
			const next = applyVocabularyReview({
				...card,
				reviewedAt,
				quality: grade.quality,
			});
			const preview = previewVocabularyInterval(card, grade.quality);
			expect(preview.count * (preview.unit === "days" ? 24 : 1) * 3600000).toBe(
				next.nextReviewAt.getTime() - reviewedAt.getTime(),
			);
			card = next;
		}
	});
});

describe("practice selection", () => {
	const newCard = {
		isDue: true,
		mastery: "new",
		addedAt: null,
		nextReviewAt: "2026-01-01",
	};
	const late = { ...newCard, mastery: "learning", nextReviewAt: "2026-02-15" };
	const later = { ...late, nextReviewAt: "2026-02-20" };
	const future = { ...late, isDue: false, nextReviewAt: "2026-04-01" };
	it("prioritizes overdue reviews before new cards, and never fills from the future", () => {
		const items = [newCard, later, future, late];
		expect(selectPracticeCards(items)).toEqual([late, later, newCard]);
		expect(selectPracticeCards([])).toEqual([]);
	});
	it("takes ten due cards before adding anything new", () => {
		const reviews = Array.from({ length: 10 }, (_, id) => ({ ...late, id }));
		expect(selectPracticeCards([newCard, ...reviews, future])).toEqual(reviews);
	});
	it("samples up to ten different cards across a caught-up selection", () => {
		const random = vi.spyOn(Math, "random").mockReturnValue(0.99);
		try {
			const items = Array.from({ length: 15 }, (_, id) => ({ ...future, id }));
			const practice = selectPracticeCards(items);
			expect(practice[0]).toEqual(items[14]);
			expect(practice).toHaveLength(10);
			expect(new Set(practice).size).toBe(10);
			expect(items[0]?.id).toBe(0);
			expect(selectPracticeCards([future])).toEqual([future]);
		} finally {
			random.mockRestore();
		}
	});
	it("includes cards beyond the page limit, including exact multiples", async () => {
		const all = [newCard, late, later, future];
		expect(
			await loadVocabularyPages(
				async ({ offset, limit }) => all.slice(offset, offset + limit),
				2,
			),
		).toEqual(all);
	});
});

describe("recall", () => {
	it("avoids giving away the target in the translation or definition", () => {
		expect(getRecallPrompt("tour", "Tour", "A short trip.")).toBe(
			"A short trip.",
		);
		expect(getRecallPrompt("tour", null, "A guided tour of a site.")).toBe(
			"A guided _____ of a site.",
		);
		expect(getRecallPrompt("tour", "tour", "Tour!")).toBeNull();
		expect(getRecallPrompt("tour", "поїздка", "A trip.")).toBe("поїздка");
	});
	it.each([
		["It’s   all right!", "it's all right", true],
		["  FIGURE out ", "figure out", true],
		["well", "we'll", false],
		["cooperate", "co-operate", false],
		["", "", false],
	])("compares %s to the saved form %s", (answer, target, match) => {
		expect(matchesVocabularyAnswer(answer, target)).toBe(match);
	});
	it.each([
		["The cat sat on the catalog.", "cat", "The _____ sat on the catalog."],
		[
			"We figured out how to figure out prices.",
			"figure out",
			"We _____ how to _____ prices.",
		],
		["Running helps me run.", "run", "_____ helps me _____."],
		["If it’s late, it's late.", "it's", "If _____ late, _____ late."],
		["The class studies cases.", "study", "The class _____ cases."],
		["It was an accident.", "an", "It was _____ accident."],
		["It was interesting.", "in", null],
		["He went home.", "go", null],
		["I think so.", "", null],
		["Do you like C++?", "C++", "Do you like _____?"],
	])("masks only safe matching spans in %s", (sentence, target, expected) => {
		expect(maskTargetInSentence(sentence, target)).toBe(expected);
		const parts = splitHighlightTarget(sentence, target);
		expect(parts.map((p) => p.text).join("")).toBe(sentence);
		expect(parts.map((p) => (p.highlight ? "_____" : p.text)).join("")).toBe(
			expected ?? sentence,
		);
	});
});
