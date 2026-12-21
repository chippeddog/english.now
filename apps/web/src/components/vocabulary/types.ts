import {
	compareReviewOrder,
	selectPracticeCards,
} from "@english.now/api/services/vocabulary-practice";
export type VocabMastery = "new" | "learning" | "reviewing" | "mastered";

export type VocabTab = "all" | "words" | "phrases" | "explore";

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

// New cards are ready to practice, but have no previous review to repeat.
export function isReviewDue(item: VocabItem) {
	return item.isDue && item.mastery !== "new";
}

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
	lastReviewedAt: string | null;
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

export function itemToFlashcard(item: VocabItem): FlashcardItem {
	const { isDue } = item;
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
			lastReviewedAt: item.lastReviewedAt,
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
		lastReviewedAt: item.lastReviewedAt,
		nextReviewAt: item.nextReviewAt,
		isDue,
	};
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
	return selectPracticeCards(eligible, scope, maxCards).map(itemToFlashcard);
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

		return compareReviewOrder(a, b);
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
