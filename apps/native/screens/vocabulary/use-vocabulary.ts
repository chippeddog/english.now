import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { queryClient, trpc } from "@/lib/trpc";

export type VocabularyKind = "word" | "phrase";

export type VocabularyEntry = {
	id: string;
	kind: VocabularyKind;
	title: string;
	translation: string | null;
	definition: string | null;
	example: string | null;
	literalTranslation: string | null;
	ipa: string | null;
	partOfSpeech: string | null;
	level: string | null;
	mastery: string;
	nextReviewAt: Date | string | null;
	addedAt: Date | string | null;
	isDue: boolean;
};

export type VocabularyStats = {
	total: number;
	due: number;
	fresh: number;
	learning: number;
	mastered: number;
};

export const STUDY_SESSION_SIZE = 20;

export function invalidateVocabulary() {
	return queryClient.invalidateQueries({
		queryKey: trpc.vocabulary.pathKey(),
	});
}

function toTime(value: Date | string | null) {
	if (!value) return 0;
	const time = new Date(value).getTime();
	return Number.isNaN(time) ? 0 : time;
}

export function summarize(entries: VocabularyEntry[]): VocabularyStats {
	const stats = {
		total: entries.length,
		due: 0,
		fresh: 0,
		learning: 0,
		mastered: 0,
	};
	for (const entry of entries) {
		if (entry.isDue) stats.due += 1;
		if (entry.mastery === "new") stats.fresh += 1;
		else if (entry.mastery === "mastered") stats.mastered += 1;
		else stats.learning += 1;
	}
	return stats;
}

export function nextReviewAt(entries: VocabularyEntry[]): Date | null {
	let soonest: number | null = null;
	for (const entry of entries) {
		if (entry.isDue || !entry.nextReviewAt) continue;
		const time = toTime(entry.nextReviewAt);
		if (time && (soonest === null || time < soonest)) soonest = time;
	}
	return soonest === null ? null : new Date(soonest);
}

export function formatRelative(date: Date): string {
	const diffMs = date.getTime() - Date.now();
	if (diffMs <= 0) return "now";

	const minutes = Math.ceil(diffMs / 60_000);
	if (minutes < 60) return `in ${minutes} min`;

	const hours = Math.ceil(minutes / 60);
	if (hours < 24) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;

	const days = Math.ceil(hours / 24);
	if (days === 1) return "tomorrow";
	return `in ${days} days`;
}

export function reviewStatus(entry: VocabularyEntry): {
	text: string;
	due: boolean;
} | null {
	if (entry.isDue) return { text: "Due now", due: true };
	if (!entry.nextReviewAt) return null;
	const dueAt = new Date(entry.nextReviewAt);
	if (Number.isNaN(dueAt.getTime())) return null;
	const relative = formatRelative(dueAt);
	return {
		text: relative.charAt(0).toUpperCase() + relative.slice(1),
		due: false,
	};
}

/** Overdue reviews first, then brand-new items, oldest first within each group. */
export function buildStudyQueue(entries: VocabularyEntry[], limit: number) {
	return entries
		.filter((entry) => entry.isDue)
		.sort((a, b) => {
			const aNew = a.nextReviewAt == null;
			const bNew = b.nextReviewAt == null;
			if (aNew !== bNew) return aNew ? 1 : -1;
			if (!aNew) return toTime(a.nextReviewAt) - toTime(b.nextReviewAt);
			return toTime(a.addedAt) - toTime(b.addedAt);
		})
		.slice(0, limit);
}

export function useVocabulary() {
	const wordsQuery = useQuery(
		trpc.vocabulary.getWords.queryOptions({ limit: 200 }),
	);
	const phrasesQuery = useQuery(
		trpc.vocabulary.getPhrases.queryOptions({ limit: 100 }),
	);

	const words = useMemo<VocabularyEntry[]>(
		() =>
			(wordsQuery.data ?? []).map((word) => ({
				id: word.userWordId,
				kind: "word",
				title: word.lemma,
				translation: word.translation,
				definition: word.definition || null,
				example: word.exampleSentence,
				literalTranslation: null,
				ipa: word.ipa,
				partOfSpeech: word.partOfSpeech,
				level: word.level,
				mastery: word.mastery,
				nextReviewAt: word.nextReviewAt,
				addedAt: word.addedAt,
				isDue: word.isDue,
			})),
		[wordsQuery.data],
	);

	const phrases = useMemo<VocabularyEntry[]>(
		() =>
			(phrasesQuery.data ?? []).map((phrase) => ({
				id: phrase.userPhraseId,
				kind: "phrase",
				title: phrase.text,
				translation: phrase.translation,
				definition: phrase.meaning || null,
				example: phrase.exampleUsage,
				literalTranslation: phrase.literalTranslation,
				ipa: phrase.ipa,
				partOfSpeech: null,
				level: phrase.level,
				mastery: phrase.mastery,
				nextReviewAt: phrase.nextReviewAt,
				addedAt: phrase.addedAt,
				isDue: phrase.isDue,
			})),
		[phrasesQuery.data],
	);

	const all = useMemo(() => [...words, ...phrases], [words, phrases]);

	const recent = useMemo(
		() => [...all].sort((a, b) => toTime(b.addedAt) - toTime(a.addedAt)),
		[all],
	);

	return {
		words,
		phrases,
		all,
		recent,
		isLoading: wordsQuery.isLoading || phrasesQuery.isLoading,
		isError: wordsQuery.isError || phrasesQuery.isError,
		isRefreshing:
			(wordsQuery.isRefetching && !wordsQuery.isPending) ||
			(phrasesQuery.isRefetching && !phrasesQuery.isPending),
		refetch: () => {
			void wordsQuery.refetch();
			void phrasesQuery.refetch();
		},
	};
}
