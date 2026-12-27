export const VOCABULARY_SESSION_SIZE = 10;

export const VOCABULARY_GRADES = [
	{ id: "again", quality: 1 },
	{ id: "hard", quality: 3 },
	{ id: "good", quality: 4 },
	{ id: "easy", quality: 5 },
] as const;

export type VocabularyGrade = (typeof VOCABULARY_GRADES)[number];

type ScheduledCard = {
	mastery: string;
	isDue: boolean;
	nextReviewAt: Date | string | null;
	addedAt: Date | string | null;
};

function time(date: Date | string | null) {
	return date ? new Date(date).getTime() : 0;
}

export function compareReviewOrder(a: ScheduledCard, b: ScheduledCard) {
	if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
	if ((a.mastery === "new") !== (b.mastery === "new")) {
		return a.mastery === "new" ? 1 : -1;
	}
	return (
		time(a.nextReviewAt) - time(b.nextReviewAt) ||
		time(a.addedAt) - time(b.addedAt)
	);
}

export function selectPracticeCards<T extends ScheduledCard>(
	cards: readonly T[],
) {
	const due = cards.filter((card) => card.isDue);
	if (due.length) {
		return due.sort(compareReviewOrder).slice(0, VOCABULARY_SESSION_SIZE);
	}

	// Only sample future cards for extra practice once this selection is caught up.
	const pool = [...cards];
	const count = Math.min(VOCABULARY_SESSION_SIZE, pool.length);
	for (let i = 0; i < count; i++) {
		const j = i + Math.floor(Math.random() * (pool.length - i));
		[pool[i], pool[j]] = [pool[j] as T, pool[i] as T];
	}
	return pool.slice(0, count);
}

// Local search and sorting need every page of saved items.
export async function loadVocabularyPages<T extends object>(
	fetchPage: (input: { limit: number; offset: number }) => Promise<T[]>,
	limit: number,
) {
	const entries: T[] = [];
	while (true) {
		const page = await fetchPage({ limit, offset: entries.length });
		entries.push(...page);
		if (page.length < limit) return entries;
	}
}

export function normalizeVocabularyAnswer(text: string) {
	return text
		.normalize("NFKC")
		.trim()
		.toLowerCase()
		.replace(/[‘’ʼ]/g, "'")
		.replace(/\s+/g, " ")
		.replace(/[.!?]+$/, "")
		.trim();
}

export function matchesVocabularyAnswer(answer: string, target: string) {
	const normalized = normalizeVocabularyAnswer(answer);
	return (
		normalized.length > 0 && normalized === normalizeVocabularyAnswer(target)
	);
}

// Match complete words, including common inflections of the first word in a
// phrasal verb. Unmatched examples are safe to show only after the reveal.
function targetPattern(target: string) {
	const [first, ...rest] = target.trim().split(/\s+/);
	if (!first) return null;

	function escapeTarget(text: string) {
		return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]");
	}
	const forms = [first];
	if (/^[a-z]{3,}$/i.test(first)) {
		forms.push(`${first}s`, `${first}ed`, `${first}ing`, `${first}es`);
		if (/e$/i.test(first)) forms.push(`${first}d`, `${first.slice(0, -1)}ing`);
		if (/[^aeiou]y$/i.test(first))
			forms.push(`${first.slice(0, -1)}ies`, `${first.slice(0, -1)}ied`);
		if (/[^aeiou][aeiou][^aeiouwxy]$/i.test(first)) {
			const doubled = first + first.slice(-1);
			forms.push(`${doubled}ing`, `${doubled}ed`);
		}
	}
	const pattern = [
		`(?:${forms.map(escapeTarget).join("|")})`,
		...rest.map(escapeTarget),
	].join("\\s+");
	return new RegExp(`(^|[^\\p{L}\\p{N}])(${pattern})(?![\\p{L}\\p{N}])`, "giu");
}

export function maskTargetInSentence(sentence: string, target: string) {
	const regex = targetPattern(target);
	if (!regex) return null;
	const masked = sentence.replace(regex, "$1_____");
	return masked === sentence ? null : masked;
}

// An untranslated entry may repeat the English term as its own translation.
// Prefer a useful definition, then let the caller choose a different drill.
export function getRecallPrompt(
	target: string,
	translation: string | null,
	definition: string | null,
) {
	for (const value of [translation, definition]) {
		const text = value?.trim();
		if (!text || matchesVocabularyAnswer(text, target)) continue;
		const prompt = maskTargetInSentence(text, target) ?? text;
		if (/[\p{L}\p{N}]/u.test(prompt)) return prompt;
	}
	return null;
}

export function splitHighlightTarget(sentence: string, target: string) {
	const pattern = targetPattern(target);
	const parts: { text: string; highlight: boolean }[] = [];
	let offset = 0;
	if (pattern) {
		for (const match of sentence.matchAll(pattern)) {
			const start = match.index + (match[1]?.length ?? 0);
			if (start > offset)
				parts.push({ text: sentence.slice(offset, start), highlight: false });
			parts.push({ text: match[2] as string, highlight: true });
			offset = match.index + match[0].length;
		}
	}
	if (offset < sentence.length)
		parts.push({ text: sentence.slice(offset), highlight: false });
	return parts;
}
