import type {
	BankProgress,
	ConversationReviewProblem,
	ConversationReviewSound,
	ExerciseItem,
	GrammarSessionItem,
} from "@english.now/db";
import { describe, expect, it } from "vitest";
import { previewProblems } from "./conversation-review";
import {
	answerBankItem,
	type BankAnswer,
	type BankReport,
	bankItemsInReport,
	buildMistakeBank,
} from "./mistake-bank";
import {
	buildExerciseSentencePair,
	countGrammarSessionMistakePatterns,
	grammarSessionToBankReport,
	lessonAttemptToBankReport,
} from "./mistake-bank-sources";

const now = new Date("2026-12-16T09:00Z");
const week = "2026-12-14";
const hour = 3600000;
const past: ConversationReviewProblem = {
	id: "past",
	type: "grammar",
	feedbackKind: "mistake",
	skillSubtype: "Past tense",
	title: "Past tense",
	severity: "medium",
	sourceText: "I go there yesterday.",
	suggestedText: "I went there yesterday.",
	explanation: "Yesterday is in the past.",
};
const article: ConversationReviewProblem = {
	...past,
	id: "article",
	skillSubtype: "Articles",
	sourceText: "She’s engineer.",
	suggestedText: "She’s an engineer.",
};
const word: ConversationReviewProblem = {
	...past,
	id: "word",
	type: "vocabulary",
	skillSubtype: "Collocations",
	sourceText: "I did a mistake.",
	suggestedText: "I made a mistake.",
};
const phrase: ConversationReviewProblem = {
	...word,
	id: "expression",
	feedbackKind: "rephrase",
	sourceText: "I need more time to decide.",
	suggestedText: "I need to think it over.",
	vocabularyItems: ["think it over"],
};
const report: BankReport = { sessionId: "a", date: now, problems: [past] };
const later = {
	...report,
	sessionId: "b",
	date: new Date(now.getTime() + hour),
};

function runRound(start: Date, previous?: BankProgress, miss = false) {
	let saved = previous;
	const answers: BankAnswer[] = [
		{ task: "choose", text: miss ? past.sourceText : past.suggestedText },
		{ task: "fill", text: " WENT. " },
		{ task: "speak", remembered: true },
	];
	for (const answer of answers) {
		const [item] = buildMistakeBank(
			[report],
			saved ? [saved] : [],
			week,
			start,
		).patterns;
		if (!item) throw new Error("Missing pattern");
		const result = answerBankItem(item, saved, answer, start);
		if (!result) throw new Error("Answer rejected");
		expect(result.correct).toBe(!miss || answer.task !== "choose");
		saved = { ...result.state, userId: "user", focusWeek: week };
	}
	if (!saved) throw new Error("Missing state");
	return saved;
}

describe("conversation mistake bank", () => {
	it("uses visible examples, counts once per talk, and keeps optional upgrades separate", () => {
		const problems = [past, article, word, phrase];
		const preview = buildMistakeBank(
			[{ ...report, problems: previewProblems(problems, 2) }],
			[],
			week,
			now,
		);
		expect(preview.patterns.map((p) => p.name)).toEqual(["Past tense"]);
		expect(preview.phrases.map((p) => p.name)).toEqual(["think it over"]);
		const bank = buildMistakeBank(
			[
				{ ...report, problems: [...problems, past] },
				{
					...later,
					problems: [{ ...past, skillSubtype: "Simple past" }, phrase],
				},
			],
			[],
			week,
			now,
		);
		expect(bank.patterns).toHaveLength(3);
		expect(bank.focus).toHaveLength(2);
		expect(bank.focus[0]).toMatchObject({
			count: 2,
			sessionId: "b",
			name: "Past tense",
		});
		expect(bank.phrases).toHaveLength(1);
		expect(bank.phrases[0]?.count).toBe(2);
	});
	it("never invents tasks or treats speech scores or cosmetic edits as language mistakes", () => {
		const problems: ConversationReviewProblem[] = [
			{ ...past, type: "pronunciation" },
			{ ...past, suggestedText: "I GO THERE YESTERDAY" },
			{ ...past, sourceText: "   " },
		];
		expect(buildMistakeBank([{ ...report, problems }], [], week, now)).toEqual({
			patterns: [],
			phrases: [],
			sounds: [],
			focus: [],
		});
	});
	it.each([
		[past, "went"],
		[article, "an"],
		[
			{ ...past, sourceText: "I am agree.", suggestedText: "I agree." },
			"agree",
		],
		[
			{
				...past,
				sourceText: "It costs too much money.",
				suggestedText: "It costs too much.",
			},
			"much",
		],
	])("turns $sourceText into a non-empty recall task", (problem, answer) => {
		const [item] = buildMistakeBank(
			[{ ...report, problems: [problem] }],
			[],
			week,
			now,
		).patterns;
		expect(item?.gap.answer).toBe(answer);
		expect([item?.gap.before, answer, item?.gap.after].join("")).toBe(
			problem.suggestedText,
		);
	});
	it("resumes after each answer, rejects out-of-order answers, and carries early misses into the schedule", () => {
		const [item] = buildMistakeBank([report], [], week, now).patterns;
		if (!item) throw new Error("Missing item");
		expect(
			answerBankItem(item, undefined, { task: "speak", remembered: true }, now),
		).toBeUndefined();
		const saved = runRound(now, undefined, true);
		expect(saved.nextReviewAt?.getTime()).toBe(now.getTime() + 4 * hour);
		expect(saved.lapses).toBe(1);
		expect(
			answerBankItem(
				item,
				saved,
				{ task: "choose", text: item.correction },
				now,
			),
		).toBeUndefined();
		const [done] = buildMistakeBank([report], [saved], week, now).focus;
		if (!done) throw new Error("Lost focus");
		expect(
			answerBankItem(
				done,
				saved,
				{ task: "choose", text: item.correction },
				now,
			),
		).toBeUndefined();
		expect(
			buildMistakeBank([report], [saved], "2026-12-21", now).focus,
		).toEqual([]);
	});
	it("spaces clean rounds, graduates the item and reopens it on recurrence", () => {
		let saved = runRound(now);
		expect(saved.intervalDays).toBe(1);
		for (const days of [6, 15, 38]) {
			if (!saved.nextReviewAt) throw new Error("Missing date");
			saved = runRound(saved.nextReviewAt, saved);
			expect(saved.intervalDays).toBe(days);
		}
		expect(saved.nextReviewAt).toBeNull();
		expect(
			buildMistakeBank([report], [saved], week, now).patterns[0],
		).toMatchObject({ mastered: true, due: false });
		expect(
			buildMistakeBank([report, later], [saved], week, now).patterns[0],
		).toMatchObject({ mastered: false, due: true, step: 0 });
		expect(buildMistakeBank([], [saved], week, now).focus).toEqual([]);
	});
	it("retires a pattern sooner after two clean rounds and three later complete reports without it", () => {
		const first = runRound(now);
		if (!first.nextReviewAt) throw new Error("Missing date");
		const saved = runRound(first.nextReviewAt, first);
		const clean = [1, 2, 3].map((i) => ({
			sessionId: String(i),
			date: new Date(now.getTime() + (24 + i) * hour),
			problems: [],
		}));
		const reviewDate = new Date(now.getTime() + 8 * 24 * hour);
		const bank = (talks: BankReport[]) =>
			buildMistakeBank([report, ...talks], [saved], "2026-12-21", reviewDate);
		expect(bank(clean).patterns[0]).toMatchObject({
			mastered: true,
			due: false,
			nextReviewAt: null,
		});
		expect(
			bank(clean.map((r, i) => ({ ...r, partial: i === 0 }))).patterns[0],
		).toMatchObject({ mastered: false, due: true });
		expect(
			bank([...clean, { ...later, date: reviewDate }]).focus[0],
		).toMatchObject({ mastered: false, due: true, step: 0 });
	});
	it("points a phrase card at the phrase, not at everything that changed", () => {
		const [card] = buildMistakeBank(
			[{ ...report, problems: [phrase] }],
			[],
			week,
			now,
		).phrases;
		expect(card?.gap).toEqual({
			before: "I need to ",
			answer: "think it over",
			after: ".",
		});
	});
	it("schedules a phrase independently and preserves progress when suggested again", () => {
		const first = { ...report, problems: [phrase] };
		const [card] = buildMistakeBank([first], [], week, now).phrases;
		if (!card) throw new Error("Missing phrase");
		const result = answerBankItem(
			card,
			undefined,
			{ task: "recall", remembered: true },
			now,
		);
		if (!result) throw new Error("Answer rejected");
		const saved = { ...result.state, userId: "user", focusWeek: null };
		const bank = buildMistakeBank(
			[first, { ...later, problems: [phrase] }],
			[saved],
			week,
			now,
		);
		expect(bank.phrases[0]).toMatchObject({ due: false, count: 2 });
		expect(bank.focus).toHaveLength(0);
	});
	const sound = (
		id: string,
		...words: string[]
	): ConversationReviewProblem => ({
		id,
		type: "pronunciation",
		title: "/θ/",
		phoneme: "th",
		heardAs: "t",
		sourceText: words.join(", "),
		suggestedText: words.join(", "),
		explanation: "Put your tongue between your teeth.",
		severity: "medium",
		pronunciationTargets: words.map((text) => ({
			text,
			score: 30,
			messageId: `${id}-${text}`,
		})),
	});
	const talk = (
		hours: number,
		status?: ConversationReviewSound["status"],
		problems: ConversationReviewProblem[] = [],
	): BankReport => ({
		sessionId: `talk-${hours}`,
		date: new Date(now.getTime() + hours * hour),
		problems,
		sounds: status && [
			{ phoneme: "th", status, score: 50, count: 4, words: [] },
		],
	});
	it("gathers one sound across talks, newest words first, apart from language patterns", () => {
		const bank = buildMistakeBank(
			[
				talk(2, "weak", [sound("b", "three", "Think")]),
				talk(1, "weak", [
					sound("a", "think", "health", "both", "thin", "path"),
				]),
				talk(0, "weak", [{ ...sound("old", "thick"), phoneme: undefined }]),
			],
			[],
			week,
			now,
		);
		expect(bank.patterns).toEqual([]);
		expect(bank.focus).toEqual([]);
		expect(bank.sounds).toHaveLength(1);
		expect(bank.sounds[0]).toMatchObject({
			kind: "sound",
			phoneme: "th",
			count: 2,
			due: true,
			sessionId: "talk-2",
		});
		expect(bank.sounds[0]?.words.map(({ text }) => text)).toEqual([
			"three",
			"Think",
			"health",
			"both",
			"thin",
		]);
	});
	it("reviews a sound in one spoken task and spaces it like the rest", () => {
		const first = talk(0, "weak", [sound("a", "think", "three")]);
		const [item] = buildMistakeBank([first], [], week, now).sounds;
		if (!item) throw new Error("Missing sound");
		expect(
			answerBankItem(item, undefined, { task: "choose", text: "think" }, now),
		).toBeUndefined();
		const result = answerBankItem(
			item,
			undefined,
			{ task: "say", remembered: true },
			now,
		);
		if (!result) throw new Error("Answer rejected");
		expect(result).toMatchObject({ correct: true, finished: true });
		const saved = { ...result.state, userId: "user", focusWeek: null };
		expect(buildMistakeBank([first], [saved], week, now).sounds[0]?.due).toBe(
			false,
		);
		// The sound slipped again in a later talk, so the review starts over.
		const again = talk(1, "weak", [sound("b", "health")]);
		expect(
			buildMistakeBank([first, again], [saved], week, now).sounds[0],
		).toMatchObject({ due: true, count: 2 });
	});
	it("retires a sound only when later talks measure it as clear", () => {
		const first = talk(0, "weak", [sound("a", "think", "three")]);
		const mastered = (...later: BankReport[]) =>
			buildMistakeBank([first, ...later], [], week, now).sounds[0]?.mastered;
		expect(mastered(talk(1, "solid"), talk(2, "solid"))).toBe(true);
		expect(mastered(talk(1, "solid"))).toBe(false);
		// Too little speech to judge says nothing either way.
		expect(mastered(talk(1, "solid"), talk(2, "unclear"), talk(3))).toBe(false);
		expect(
			mastered(talk(1, "solid"), talk(2, "inconsistent"), talk(3, "solid")),
		).toBe(false);
	});
	it("ties each correction in a report to its place in the bank", () => {
		const mine: BankReport = {
			...later,
			problems: [
				past,
				{ ...past, id: "past-2", sourceText: "I eat it yesterday." },
				phrase,
				sound("th", "think", "three"),
				{ ...past, id: "cosmetic", suggestedText: past.sourceText },
			],
		};
		const bank = buildMistakeBank(
			[report, mine, talk(5, "weak", [{ ...word, id: "elsewhere" }])],
			[],
			week,
			now,
		);
		expect(bank.patterns).toHaveLength(2);
		const items = bankItemsInReport(mine, bank);
		expect(items.patterns).toMatchObject([
			{ name: "Past tense", count: 2, problemIds: ["past", "past-2"] },
		]);
		expect(items.phrases).toMatchObject([{ problemIds: ["expression"] }]);
		expect(items.sounds).toMatchObject([{ problemIds: ["th"] }]);
	});
	it("connects grammar drill mistakes into the unified bank and merges shared patterns with conversations", () => {
		const grammarItem: GrammarSessionItem = {
			id: "item-1",
			phase: "controlled",
			type: "multiple_choice",
			difficulty: "easy",
			prompt: "Choose the correct word: Yesterday, we ___ to the museum.",
			options: ["go", "went", "gone", "going"],
			correctAnswer: "went",
			ruleTitle: "Use the past form for finished time",
			explanation: "Use the past simple form 'went' for finished actions.",
		};
		const multiBlankItem: GrammarSessionItem = {
			id: "item-2",
			phase: "semi",
			type: "multiple_choice",
			difficulty: "medium",
			prompt:
				"Choose the correct words: By the time we arrived, the movie ___ already ___.",
			options: [
				"had / started",
				"has / started",
				"was / starting",
				"did / start",
			],
			correctAnswer: "had / started",
			ruleTitle: "Past perfect",
			explanation: "Use past perfect for an earlier past event.",
		};
		const grammarInput = {
			sessionId: "gs-1",
			date: later.date,
			topicTitle: "Past Simple",
			topicSlug: "past-simple",
			items: [grammarItem, multiBlankItem],
			attempts: [
				{
					id: "att-1",
					itemIndex: 0,
					prompt: grammarItem.prompt,
					expectedAnswer: "went",
					userAnswer: "go",
					isCorrect: false,
					hintUsed: false,
					phase: "controlled",
					itemType: "multiple_choice",
					ruleTitle: grammarItem.ruleTitle,
				},
				{
					id: "att-2",
					itemIndex: 1,
					prompt: multiBlankItem.prompt,
					expectedAnswer: "had / started",
					userAnswer: "has / started",
					isCorrect: false,
					hintUsed: false,
					phase: "semi",
					itemType: "multiple_choice",
					ruleTitle: multiBlankItem.ruleTitle,
				},
			],
		};
		expect(countGrammarSessionMistakePatterns(grammarInput)).toBe(1);
		const grammarReport = grammarSessionToBankReport(grammarInput);
		expect(grammarReport).not.toBeNull();
		expect(grammarReport?.problems[0]).toMatchObject({
			sourceText: "Yesterday, we go to the museum.",
			suggestedText: "Yesterday, we went to the museum.",
		});
		expect(grammarReport?.problems[1]).toMatchObject({
			sourceText: "By the time we arrived, the movie has already started.",
			suggestedText: "By the time we arrived, the movie had already started.",
		});
		const bank = buildMistakeBank(
			[report, ...(grammarReport ? [grammarReport] : [])],
			[],
			week,
			later.date,
		);
		expect(bank.patterns).toHaveLength(1);
		expect(bank.patterns[0]).toMatchObject({
			name: "Past tense",
			count: 2,
			sourceType: "grammar",
			sessionId: "gs-1",
			source: "Yesterday, we go to the museum.",
			correction: "Yesterday, we went to the museum.",
			gap: {
				before: "Yesterday, we ",
				answer: "went",
				after: " to the museum.",
			},
		});
	});
	it("handles times with colons, zero-article options, and curriculum lesson exercises", () => {
		expect(
			buildExerciseSentencePair({
				prompt: "The train leaves at 5:30 and ___ at 7:00.",
				type: "multiple_choice",
				userAnswer: "arrive",
				correctAnswer: "arrives",
			}),
		).toEqual({
			source: "The train leaves at 5:30 and arrive at 7:00.",
			correction: "The train leaves at 5:30 and arrives at 7:00.",
		});
		expect(
			buildExerciseSentencePair({
				prompt: "Choose the article: I love ___ music.",
				type: "multiple_choice",
				userAnswer: "the",
				correctAnswer: "∅",
			}),
		).toEqual({
			source: "I love the music.",
			correction: "I love music.",
		});
		const exercises: ExerciseItem[] = [
			{
				id: "ex-1",
				type: "fill_in_the_blank",
				phase: "guided",
				prompt: "She ___ to work every day.",
				correctAnswer: "walks",
				userAnswer: "walk",
				isCorrect: false,
				explanation: "Add -s for he/she/it.",
				difficulty: "easy",
			},
			{
				id: "ex-2",
				type: "word_matching",
				phase: "guided",
				prompt: "Match the words",
				correctAnswer: "a-1",
				userAnswer: "a-2",
				isCorrect: false,
				explanation: "Match meanings.",
				difficulty: "easy",
			},
		];
		const lessonReport = lessonAttemptToBankReport({
			attemptId: "la-1",
			lessonId: "lesson-1",
			lessonTitle: "Present Simple",
			lessonType: "grammar",
			date: now,
			exercises,
		});
		expect(lessonReport?.problems).toHaveLength(1);
		expect(lessonReport?.sourceMeta).toEqual({
			label: "Present Simple",
			lessonId: "lesson-1",
		});
		const bank = buildMistakeBank(
			lessonReport ? [lessonReport] : [],
			[],
			week,
			now,
		);
		expect(bank.patterns[0]).toMatchObject({
			sourceType: "lesson",
			name: "Present simple",
			source: "She walk to work every day.",
			correction: "She walks to work every day.",
		});
	});
	it("does not retire a pattern early based on non-conversation activities alone", () => {
		const first = runRound(now);
		if (!first.nextReviewAt) throw new Error("Missing date");
		const saved = runRound(first.nextReviewAt, first);
		const grammarReports: BankReport[] = [1, 2, 3].map((i) => ({
			sourceType: "grammar",
			sessionId: `g-${i}`,
			date: new Date(now.getTime() + (24 + i) * hour),
			problems: [],
		}));
		const reviewDate = new Date(now.getTime() + 8 * 24 * hour);
		const bank = buildMistakeBank(
			[report, ...grammarReports],
			[saved],
			"2026-12-21",
			reviewDate,
		);
		expect(bank.patterns[0]).toMatchObject({
			mastered: false,
			due: true,
		});
	});
});
