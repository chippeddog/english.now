import {
	getRecallPrompt,
	matchesVocabularyAnswer,
	normalizeVocabularyAnswer,
	splitHighlightTarget,
	type VocabularyGrade,
} from "./vocabulary-practice";

export const MAX_VOCABULARY_ANSWER_LENGTH = 500;
export const drillKinds = [
	"cloze",
	"listen",
	"recall",
	"speak",
	"dictation",
] as const;
export type DrillKind = (typeof drillKinds)[number];
export type PracticeMode = "mixed" | Exclude<DrillKind, "dictation">;

type Target = { headword: string; example: string | null };
type Choice = {
	headword: string;
	type: "word" | "phrase";
	ipa: string | null;
	partOfSpeech: string | null;
};
type Card = Target &
	Choice & {
		translation: string | null;
		definition: string;
		repetition: number;
		lapses: number;
	};

// One input should correspond to one unambiguous hole. Keep the exact form
// the sentence needs ("figured out"), which can differ from the saved term.
export function vocabularyGap({ headword, example }: Target) {
	if (!example) return null;
	const parts = splitHighlightTarget(example, headword);
	const matches = parts.filter((part) => part.highlight);
	if (matches.length !== 1 || !matches[0]) return null;
	const before = parts[0]?.highlight ? "" : (parts[0]?.text ?? "");
	const after = parts.at(-1)?.highlight ? "" : (parts.at(-1)?.text ?? "");
	if (
		!/[\p{L}\p{N}]/u.test(before + after) ||
		/[\p{L}\p{N}]['’‑-]$/u.test(before) ||
		/^['’‑-][\p{L}\p{N}]/u.test(after)
	)
		return null;
	return { before, after, expected: matches[0].text };
}

function shuffle<T>(items: T[]) {
	for (let i = items.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[items[i], items[j]] = [items[j] as T, items[i] as T];
	}
	return items;
}

// Use real saved items, including ones outside this review. Avoid obvious
// giveaways (a single phrase among words) and known homophones.
function listeningChoices(card: Choice, library: readonly Choice[]) {
	const options = [card.headword];
	const seen = new Set([normalizeVocabularyAnswer(card.headword)]);
	const sounds = new Set([card.ipa]);
	const candidates = library.filter((item) => item.type === card.type);
	const rank = (item: Choice) =>
		(item.partOfSpeech === card.partOfSpeech ? 0 : 1) +
		Math.abs(item.headword.length - card.headword.length) /
			Math.max(4, card.headword.length);
	shuffle(candidates).sort((a, b) => rank(a) - rank(b));
	for (const item of candidates) {
		const key = normalizeVocabularyAnswer(item.headword);
		if (!key || seen.has(key) || (item.ipa && sounds.has(item.ipa))) continue;
		seen.add(key);
		sounds.add(item.ipa);
		options.push(item.headword);
		if (options.length === 4) break;
	}
	return options.length >= 3 ? shuffle(options) : null;
}

export type VocabularyDrill =
	| { kind: "cloze"; before: string; after: string; meaning: string | null }
	| { kind: "recall" | "speak"; prompt: string; hint: string | null }
	| { kind: "listen"; choices: string[] }
	| { kind: "dictation" };

export function writtenDrill(
	card: Target & Pick<Card, "translation" | "definition">,
	mode: PracticeMode,
): VocabularyDrill | null {
	const gap = vocabularyGap(card);
	const prompt = getRecallPrompt(
		card.headword,
		card.translation,
		card.definition,
	);
	if (gap && (mode === "cloze" || !prompt)) {
		return {
			kind: "cloze",
			before: gap.before,
			after: gap.after,
			meaning: prompt,
		};
	}
	if (!prompt) return null;
	return {
		kind: mode === "speak" ? "speak" : "recall",
		prompt,
		hint: gap ? `${gap.before}_____${gap.after}` : null,
	};
}

const rotation = ["cloze", "listen", "recall"] as const;
const relearning = ["cloze", "recall"] as const;

export function buildVocabularyDrill(
	card: Card,
	mode: PracticeMode,
	position: number,
	library: readonly Choice[],
): VocabularyDrill {
	// After repeated misses, ask the learner to produce the word for two
	// successful reviews before mixing listening back in.
	const exercises =
		card.lapses >= 2 && card.repetition < 2 ? relearning : rotation;
	const preferred =
		mode === "mixed"
			? exercises[(position + card.repetition + card.lapses) % exercises.length]
			: mode;
	if (preferred && preferred !== "listen") {
		const written = writtenDrill(card, preferred);
		if (written) return written;
	}
	const choices = listeningChoices(card, library);
	return choices ? { kind: "listen", choices } : { kind: "dictation" };
}

export type VocabularyAttempt = {
	drill: DrillKind;
	answer: string | null;
	usedHint: boolean;
};

// Dictation and speech recognition can add or omit pauses. Preserve internal
// apostrophes and hyphens, which distinguish terms such as "well" and "we'll".
function withoutPauses(text: string) {
	return text.replace(/[,;:!?.…]+(?=\s|$)/g, "");
}

export function gradeVocabularyAnswer(
	card: Target & { repetition: number },
	attempt: VocabularyAttempt,
) {
	const expected =
		attempt.drill === "cloze" ? vocabularyGap(card)?.expected : card.headword;
	// An example can be edited between drawing the question and submitting.
	if (!expected) return null;
	const answer = attempt.answer ?? "";
	const correct =
		attempt.drill === "speak" || attempt.drill === "dictation"
			? matchesVocabularyAnswer(withoutPauses(answer), withoutPauses(expected))
			: matchesVocabularyAnswer(answer, expected);
	const recall = attempt.drill === "recall" || attempt.drill === "speak";
	// Reserve the longest interval for repeated, unassisted production.
	// Typing speed and the time a microphone takes to start are irrelevant.
	const quality: VocabularyGrade["quality"] = !correct
		? 1
		: attempt.usedHint
			? 3
			: recall && card.repetition > 0
				? 5
				: 4;
	return { correct, expected, quality };
}
