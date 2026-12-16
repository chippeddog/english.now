export type VocabMastery = "new" | "learning" | "reviewing" | "mastered";

export type VocabTab = "all" | "words" | "phrases";

export type VocabFilter = "all" | "due" | VocabMastery;

export type VocabSort = "due" | "recent" | "alpha" | "weakest";

export type PracticeDirection = "recall" | "recognize";

export type PracticeScope = "due" | "all";

export type VocabSource = "manual" | "lesson" | "chat" | "explore" | string;

export interface VocabWordItem {
	kind: "word";
	id: string;
	primaryText: string;
	translation: string | null;
	definition: string;
	exampleSentence: string | null;
	partOfSpeech: string | null;
	ipa: string | null;
	audioUrl: string | null;
	level: string | null;
	mastery: VocabMastery;
	source: VocabSource;
	repetition: number;
	intervalDays: number;
	easeFactor: number;
	lapses: number;
	lastReviewedAt: string | null;
	nextReviewAt: string | null;
	addedAt: string | null;
	isDue: boolean;
	customPartOfSpeech: string | null;
	customDefinition: string | null;
	customExampleSentence: string | null;
	customTranslation: string | null;
}

export interface VocabPhraseItem {
	kind: "phrase";
	id: string;
	primaryText: string;
	translation: string | null;
	meaning: string;
	literalTranslation: string | null;
	exampleUsage: string | null;
	ipa: string | null;
	audioUrl: string | null;
	level: string | null;
	mastery: VocabMastery;
	source: VocabSource;
	repetition: number;
	intervalDays: number;
	easeFactor: number;
	lapses: number;
	lastReviewedAt: string | null;
	nextReviewAt: string | null;
	addedAt: string | null;
	isDue: boolean;
	customMeaning: string | null;
	customExampleUsage: string | null;
	customTranslation: string | null;
	customLiteralTranslation: string | null;
}

export type VocabItem = VocabWordItem | VocabPhraseItem;

export interface FlashcardItem {
	id: string;
	type: "word" | "phrase";
	headword: string;
	translation: string | null;
	definition: string;
	literalTranslation: string | null;
	partOfSpeech: string | null;
	ipa: string | null;
	audioUrl: string | null;
	example: string | null;
	level: string | null;
	currentMastery: VocabMastery;
	repetition: number;
	intervalDays: number;
	easeFactor: number;
	lapses: number;
	nextReviewAt: string | null;
	isDue: boolean;
}

const MASTERY_PRIORITY: Record<VocabMastery, number> = {
	new: 0,
	learning: 1,
	reviewing: 2,
	mastered: 3,
};

const VALID_MASTERIES = new Set<string>([
	"new",
	"learning",
	"reviewing",
	"mastered",
]);

export function normalizeMastery(value: string): VocabMastery {
	return VALID_MASTERIES.has(value) ? (value as VocabMastery) : "new";
}

export function toIsoString(
	value: Date | string | null | undefined,
): string | null {
	if (!value) return null;
	const d = value instanceof Date ? value : new Date(value);
	return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isItemReadyForReview(
	item: Pick<VocabItem, "isDue" | "lastReviewedAt" | "mastery">,
): boolean {
	return item.isDue || !item.lastReviewedAt || item.mastery === "new";
}

/**
 * Pure mirror of packages/api/src/services/sm-2.ts so the flashcard rating
 * buttons display honest, exact next-interval previews.
 */
const SM2_MIN_EASE_FACTOR = 1.3;
const SM2_INITIAL_EASE_FACTOR = 2.5;
const FAILURE_RETRY_HOURS = 4;

export function previewSm2NextInterval(
	card: Pick<FlashcardItem, "repetition" | "intervalDays" | "easeFactor">,
	quality: number,
): { unit: "hours" | "days"; count: number } {
	const currentEase = card.easeFactor || SM2_INITIAL_EASE_FACTOR;
	const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
	const easeFactor = Math.max(
		SM2_MIN_EASE_FACTOR,
		Number((currentEase + delta).toFixed(2)),
	);

	if (quality < 3) {
		return { unit: "hours", count: FAILURE_RETRY_HOURS };
	}

	const repetition = card.repetition + 1;
	let intervalDays = 1;
	if (repetition === 2) {
		intervalDays = 6;
	} else if (repetition > 2) {
		const previousInterval = Math.max(card.intervalDays, 1);
		intervalDays = Math.max(1, Math.round(previousInterval * easeFactor));
	}

	return { unit: "days", count: intervalDays };
}

function escapeRegExp(str: string) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildTargetMatcher(target: string): RegExp | null {
	const trimmed = target.trim();
	if (!trimmed) return null;

	const escaped = escapeRegExp(trimmed);
	// For single words, allow common inflections (e.g., plural -s, -ed, -ing)
	if (!/\s/.test(trimmed) && trimmed.length >= 3) {
		const stem = trimmed.endsWith("e")
			? escapeRegExp(trimmed.slice(0, -1))
			: escaped;
		return new RegExp(
			`\\b(${escaped}\\w*|${stem}(?:ing|ed|es|er|est))\\b`,
			"gi",
		);
	}
	return new RegExp(`(${escaped})`, "gi");
}

/**
 * Masks the target word/phrase inside an example sentence so learners can use
 * context as a genuine recall hint without spoiling the answer.
 */
export function maskTargetInSentence(sentence: string, target: string): string {
	const regex = buildTargetMatcher(target);
	if (!regex) return sentence;
	const masked = sentence.replace(regex, "_____");
	return masked;
}

/**
 * Splits an example sentence into plain & highlighted segments so the target
 * word/phrase stands out cleanly in context.
 */
export function splitHighlightTarget(
	sentence: string,
	target: string,
): Array<{ text: string; highlight: boolean }> {
	const regex = buildTargetMatcher(target);
	if (!regex) return [{ text: sentence, highlight: false }];

	const parts: Array<{ text: string; highlight: boolean }> = [];
	let lastIndex = 0;
	let match = regex.exec(sentence);

	while (match !== null) {
		const start = match.index;
		if (start > lastIndex) {
			parts.push({
				text: sentence.slice(lastIndex, start),
				highlight: false,
			});
		}
		parts.push({
			text: match[0],
			highlight: true,
		});
		lastIndex = start + match[0].length;
		if (match[0].length === 0) {
			regex.lastIndex += 1;
		}
		match = regex.exec(sentence);
	}

	if (lastIndex < sentence.length) {
		parts.push({
			text: sentence.slice(lastIndex),
			highlight: false,
		});
	}

	return parts.length > 0 ? parts : [{ text: sentence, highlight: false }];
}

export function itemToFlashcard(item: VocabItem): FlashcardItem {
	const isDue = isItemReadyForReview(item);
	if (item.kind === "word") {
		return {
			id: item.id,
			type: "word",
			headword: item.primaryText,
			translation: item.translation,
			definition: item.definition,
			literalTranslation: null,
			partOfSpeech: item.partOfSpeech,
			ipa: item.ipa,
			audioUrl: item.audioUrl,
			example: item.exampleSentence,
			level: item.level,
			currentMastery: item.mastery,
			repetition: item.repetition,
			intervalDays: item.intervalDays,
			easeFactor: item.easeFactor,
			lapses: item.lapses,
			nextReviewAt: item.nextReviewAt,
			isDue,
		};
	}

	return {
		id: item.id,
		type: "phrase",
		headword: item.primaryText,
		translation: item.translation,
		definition: item.meaning,
		literalTranslation: item.literalTranslation,
		partOfSpeech: null,
		ipa: item.ipa,
		audioUrl: item.audioUrl,
		example: item.exampleUsage,
		level: item.level,
		currentMastery: item.mastery,
		repetition: item.repetition,
		intervalDays: item.intervalDays,
		easeFactor: item.easeFactor,
		lapses: item.lapses,
		nextReviewAt: item.nextReviewAt,
		isDue,
	};
}

function shuffle<T>(arr: T[]): T[] {
	const copy = [...arr];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const tmp = copy[i];
		copy[i] = copy[j] as T;
		copy[j] = tmp as T;
	}
	return copy;
}

export function buildPracticeDeck({
	items,
	includeKinds,
	scope,
	maxCards,
}: {
	items: VocabItem[];
	includeKinds: ReadonlyArray<"word" | "phrase">;
	scope: PracticeScope;
	maxCards: number;
}): FlashcardItem[] {
	const kindSet = new Set(includeKinds);
	const eligible = items.filter((item) => kindSet.has(item.kind));
	const scoped =
		scope === "due"
			? eligible.filter((item) => isItemReadyForReview(item))
			: eligible;

	const pool = scoped.length > 0 ? scoped : scope === "due" ? [] : eligible;

	const sorted = [...pool].sort((a, b) => {
		const aDue = isItemReadyForReview(a) ? 0 : 1;
		const bDue = isItemReadyForReview(b) ? 0 : 1;
		if (aDue !== bDue) return aDue - bDue;

		const masteryDiff =
			(MASTERY_PRIORITY[a.mastery] ?? 4) - (MASTERY_PRIORITY[b.mastery] ?? 4);
		if (masteryDiff !== 0) return masteryDiff;

		return (a.intervalDays ?? 0) - (b.intervalDays ?? 0);
	});

	return shuffle(sorted.slice(0, maxCards)).map(itemToFlashcard);
}

export function sortVocabItems(
	items: VocabItem[],
	sort: VocabSort,
): VocabItem[] {
	return [...items].sort((a, b) => {
		if (sort === "alpha") {
			return a.primaryText.localeCompare(b.primaryText, "en", {
				sensitivity: "base",
			});
		}

		if (sort === "recent") {
			const aTime = a.addedAt ? new Date(a.addedAt).getTime() : 0;
			const bTime = b.addedAt ? new Date(b.addedAt).getTime() : 0;
			return bTime - aTime;
		}

		if (sort === "weakest") {
			if (a.lapses !== b.lapses) return b.lapses - a.lapses;
			const masteryDiff =
				(MASTERY_PRIORITY[a.mastery] ?? 4) - (MASTERY_PRIORITY[b.mastery] ?? 4);
			if (masteryDiff !== 0) return masteryDiff;
			return a.easeFactor - b.easeFactor;
		}

		// Default: "due" — overdue/due items first, then new items, then soonest upcoming
		const aReady = isItemReadyForReview(a);
		const bReady = isItemReadyForReview(b);
		if (aReady !== bReady) return aReady ? -1 : 1;

		if (aReady && bReady) {
			// Due reviews before brand-new unreviewed items
			const aIsDueReview = a.mastery !== "new" && a.isDue;
			const bIsDueReview = b.mastery !== "new" && b.isDue;
			if (aIsDueReview !== bIsDueReview) return aIsDueReview ? -1 : 1;
		}

		const aNext = a.nextReviewAt
			? new Date(a.nextReviewAt).getTime()
			: Number.MAX_SAFE_INTEGER;
		const bNext = b.nextReviewAt
			? new Date(b.nextReviewAt).getTime()
			: Number.MAX_SAFE_INTEGER;
		if (aNext !== bNext) return aNext - bNext;

		const aAdded = a.addedAt ? new Date(a.addedAt).getTime() : 0;
		const bAdded = b.addedAt ? new Date(b.addedAt).getTime() : 0;
		return bAdded - aAdded;
	});
}

export function getNextUpcomingReviewAt(items: VocabItem[]): string | null {
	let earliest: number | null = null;
	const now = Date.now();
	for (const item of items) {
		if (!item.nextReviewAt) continue;
		const time = new Date(item.nextReviewAt).getTime();
		if (Number.isNaN(time) || time <= now) continue;
		if (earliest === null || time < earliest) {
			earliest = time;
		}
	}
	return earliest !== null ? new Date(earliest).toISOString() : null;
}
