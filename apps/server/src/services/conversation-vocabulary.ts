import {
	ensurePhraseTranslation,
	ensureWordTranslation,
	getOrCreatePhrase,
	getOrCreateWord,
	validateEnglishPhrase,
	validateEnglishWord,
} from "@english.now/api/services/vocabulary-catalog";
import { db, eq, userPhrase, userProfile, userWord } from "@english.now/db";

export type ConversationVocabularyMode = "word" | "phrase";

export type ConversationVocabularyResult =
	| { status: "added"; itemId: string }
	| { status: "already_exists"; itemId: string }
	| { status: "skipped_invalid"; itemId: null };

async function getUserLanguage(userId: string): Promise<string> {
	const [profile] = await db
		.select({ nativeLanguage: userProfile.nativeLanguage })
		.from(userProfile)
		.where(eq(userProfile.userId, userId))
		.limit(1);

	return profile?.nativeLanguage ?? "uk";
}

export async function addConversationVocabularyItem(input: {
	userId: string;
	mode: ConversationVocabularyMode;
	text: string;
}): Promise<ConversationVocabularyResult> {
	const language = await getUserLanguage(input.userId);

	if (input.mode === "word") {
		const normalizedWord = input.text.trim().toLowerCase();
		if (!(await validateEnglishWord(normalizedWord))) {
			return { status: "skipped_invalid", itemId: null };
		}

		const wordId = await getOrCreateWord(normalizedWord);
		await ensureWordTranslation(wordId, language);

		const inserted = await db
			.insert(userWord)
			.values({
				id: crypto.randomUUID(),
				userId: input.userId,
				wordId,
				mastery: "new",
				source: "chat",
			})
			.onConflictDoNothing()
			.returning({ id: userWord.id });

		return {
			status: inserted.length > 0 ? "added" : "already_exists",
			itemId: wordId,
		};
	}

	const normalizedPhrase = input.text.trim();
	if (!(await validateEnglishPhrase(normalizedPhrase))) {
		return { status: "skipped_invalid", itemId: null };
	}

	const phraseId = await getOrCreatePhrase(normalizedPhrase);
	await ensurePhraseTranslation(phraseId, language);

	const inserted = await db
		.insert(userPhrase)
		.values({
			id: crypto.randomUUID(),
			userId: input.userId,
			phraseId,
			mastery: "new",
			source: "chat",
		})
		.onConflictDoNothing()
		.returning({ id: userPhrase.id });

	return {
		status: inserted.length > 0 ? "added" : "already_exists",
		itemId: phraseId,
	};
}
