import {
	and,
	db,
	eq,
	phrase,
	phraseTranslation,
	sql,
	userPhrase,
	userProfile,
	userWord,
	word,
	wordTranslation,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, rateLimitedProcedure, router } from "../index";
import {
	consumeVocabularyAdd,
	consumeVocabularyReview,
	getVocabularyAccessSummary,
} from "../services/feature-gating";
import { releaseFeatureUsage } from "../services/feature-usage";
import {
	applySm2Review,
	deriveVocabularyMastery,
	isVocabularyItemDue,
} from "../services/sm-2";
import {
	ensurePhraseTranslation,
	ensureWordTranslation,
	getOrCreatePhrase,
	getOrCreateWord,
	validateEnglishPhrase,
	validateEnglishWord,
} from "../services/vocabulary-catalog";

async function getUserLanguage(userId: string): Promise<string> {
	const [profile] = await db
		.select({ nativeLanguage: userProfile.nativeLanguage })
		.from(userProfile)
		.where(eq(userProfile.userId, userId))
		.limit(1);
	return profile?.nativeLanguage ?? "uk";
}

async function reserveVocabularyAdd(
	userId: string,
	resourceId: string,
	metadata: Record<string, unknown>,
) {
	const { consumed, access } = await consumeVocabularyAdd(userId, {
		resourceId,
		metadata,
	});
	if (!consumed) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "FREE_VOCAB_ADD_LIMIT_REACHED",
			cause: access,
		});
	}
}

async function reserveVocabularyReview(userId: string, resourceId: string) {
	const { consumed, access } = await consumeVocabularyReview(userId, {
		resourceId,
	});
	if (!consumed) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "FREE_VOCAB_REVIEW_LIMIT_REACHED",
			cause: access,
		});
	}
}

export const vocabularyRouter = router({
	getReviewCounts: protectedProcedure.query(async ({ ctx }) => {
		const count = (table: typeof userWord | typeof userPhrase) =>
			db
				.select({
					fresh: sql<number>`count(*) filter (where ${table.mastery} = 'new')::int`,
					due: sql<number>`count(*) filter (where ${table.mastery} <> 'new' and (${table.nextReviewAt} <= ${new Date().toISOString()} or ${table.lastReviewedAt} is null))::int`,
				})
				.from(table)
				.where(eq(table.userId, ctx.session.user.id));
		const [[words], [phrases]] = await Promise.all([
			count(userWord),
			count(userPhrase),
		]);
		return {
			fresh: (words?.fresh ?? 0) + (phrases?.fresh ?? 0),
			due: (words?.due ?? 0) + (phrases?.due ?? 0),
		};
	}),

	getAccess: protectedProcedure.query(async ({ ctx }) => {
		return getVocabularyAccessSummary(ctx.session.user.id);
	}),

	getWords: protectedProcedure
		.input(
			z.object({
				level: z.string().optional(),
				mastery: z.string().optional(),
				search: z.string().optional(),
				limit: z.number().min(1).max(200).default(50),
				offset: z.number().min(0).default(0),
			}),
		)
		.query(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const language = await getUserLanguage(userId);

			const rows = await db
				.select({
					userWordId: userWord.id,
					mastery: userWord.mastery,
					source: userWord.source,
					notes: userWord.notes,
					repetition: userWord.repetition,
					intervalDays: userWord.intervalDays,
					easeFactor: userWord.easeFactor,
					lapses: userWord.lapses,
					lastReviewedAt: userWord.lastReviewedAt,
					nextReviewAt: userWord.nextReviewAt,
					addedAt: userWord.createdAt,
					wordId: word.id,
					lemma: word.lemma,
					ipa: word.ipa,
					audioUrl: word.audioUrl,
					partOfSpeech: sql<
						string | null
					>`coalesce(${userWord.customPartOfSpeech}, ${word.partOfSpeech})`.as(
						"part_of_speech",
					),
					definition:
						sql<string>`coalesce(${userWord.customDefinition}, ${word.definition})`.as(
							"definition",
						),
					exampleSentence: sql<
						string | null
					>`coalesce(${userWord.customExampleSentence}, ${word.exampleSentence})`.as(
						"example_sentence",
					),
					level: word.level,
					frequencyRank: word.frequencyRank,
					translation: sql<
						string | null
					>`coalesce(${userWord.customTranslation}, ${wordTranslation.translation})`.as(
						"translation",
					),
					customPartOfSpeech: userWord.customPartOfSpeech,
					customDefinition: userWord.customDefinition,
					customExampleSentence: userWord.customExampleSentence,
					customTranslation: userWord.customTranslation,
				})
				.from(userWord)
				.innerJoin(word, eq(userWord.wordId, word.id))
				.leftJoin(
					wordTranslation,
					and(
						eq(wordTranslation.wordId, word.id),
						eq(wordTranslation.language, language),
					),
				)
				.where(eq(userWord.userId, userId))
				.limit(input.limit)
				.offset(input.offset);

			let filtered = rows;
			if (input.level) {
				filtered = filtered.filter((r) => r.level === input.level);
			}
			if (input.mastery) {
				filtered = filtered.filter((r) => r.mastery === input.mastery);
			}
			if (input.search) {
				const s = input.search.toLowerCase();
				filtered = filtered.filter(
					(r) =>
						r.lemma.toLowerCase().includes(s) ||
						r.definition.toLowerCase().includes(s),
				);
			}

			return filtered.map((row) => ({
				...row,
				isDue: isVocabularyItemDue(row.nextReviewAt),
			}));
		}),

	getWordDetails: rateLimitedProcedure(30, 60_000)
		.input(
			z.object({
				word: z.string().trim().min(1).max(80),
			}),
		)
		.query(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const isEnglish = await validateEnglishWord(input.word);

			if (!isEnglish) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Please choose a valid English word.",
				});
			}

			const language = await getUserLanguage(userId);
			const wordId = await getOrCreateWord(input.word);
			await ensureWordTranslation(wordId, language);

			const [details] = await db
				.select({
					id: word.id,
					lemma: word.lemma,
					ipa: word.ipa,
					audioUrl: word.audioUrl,
					partOfSpeech: word.partOfSpeech,
					definition: word.definition,
					exampleSentence: word.exampleSentence,
					level: word.level,
					translation: wordTranslation.translation,
				})
				.from(word)
				.leftJoin(
					wordTranslation,
					and(
						eq(wordTranslation.wordId, word.id),
						eq(wordTranslation.language, language),
					),
				)
				.where(eq(word.id, wordId))
				.limit(1);

			if (!details) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Word details were not found.",
				});
			}

			return {
				...details,
				language,
			};
		}),

	addWord: protectedProcedure
		.input(
			z.object({
				word: z.string().min(1),
				source: z
					.enum(["manual", "lesson", "chat", "explore"])
					.default("manual"),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const access = await getVocabularyAccessSummary(userId);

			if (!access.isPro && !access.adds.hasAccess) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "FREE_VOCAB_ADD_LIMIT_REACHED",
					cause: access,
				});
			}

			const isEnglish = await validateEnglishWord(input.word);
			if (!isEnglish) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Please enter a valid English word.",
				});
			}

			const language = await getUserLanguage(userId);

			const wordId = await getOrCreateWord(input.word);
			await ensureWordTranslation(wordId, language);

			const resourceId = `word:${wordId}`;
			await reserveVocabularyAdd(userId, resourceId, {
				wordId,
				source: input.source,
			});

			const id = crypto.randomUUID();
			const inserted = await db
				.insert(userWord)
				.values({
					id,
					userId,
					wordId,
					mastery: "new",
					source: input.source,
				})
				.onConflictDoNothing()
				.returning({ id: userWord.id });

			if (!inserted[0]) {
				await releaseFeatureUsage({
					userId,
					feature: "vocabulary_add",
					resourceId,
				});
			}

			return { id, wordId };
		}),

	removeWord: protectedProcedure
		.input(z.object({ userWordId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			await db
				.delete(userWord)
				.where(
					and(
						eq(userWord.id, input.userWordId),
						eq(userWord.userId, ctx.session.user.id),
					),
				);
			return { success: true };
		}),

	updateWord: protectedProcedure
		.input(
			z.object({
				userWordId: z.string(),
				partOfSpeech: z.string().trim().min(1).max(40).nullable().optional(),
				definition: z.string().trim().min(1).max(500).nullable().optional(),
				exampleSentence: z
					.string()
					.trim()
					.min(1)
					.max(500)
					.nullable()
					.optional(),
				translation: z.string().trim().min(1).max(300).nullable().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const patch: Partial<{
				customPartOfSpeech: string | null;
				customDefinition: string | null;
				customExampleSentence: string | null;
				customTranslation: string | null;
			}> = {};
			if (input.partOfSpeech !== undefined) {
				patch.customPartOfSpeech = input.partOfSpeech;
			}
			if (input.definition !== undefined) {
				patch.customDefinition = input.definition;
			}
			if (input.exampleSentence !== undefined) {
				patch.customExampleSentence = input.exampleSentence;
			}
			if (input.translation !== undefined) {
				patch.customTranslation = input.translation;
			}

			if (Object.keys(patch).length === 0) {
				return { success: true };
			}

			const updated = await db
				.update(userWord)
				.set(patch)
				.where(
					and(
						eq(userWord.id, input.userWordId),
						eq(userWord.userId, ctx.session.user.id),
					),
				)
				.returning({ id: userWord.id });

			if (!updated[0]) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Vocabulary word not found.",
				});
			}

			return { success: true };
		}),

	reviewWord: protectedProcedure
		.input(
			z.object({
				userWordId: z.string(),
				quality: z.number().int().min(0).max(5),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const [existingWord] = await db
				.select({
					repetition: userWord.repetition,
					intervalDays: userWord.intervalDays,
					easeFactor: userWord.easeFactor,
					lapses: userWord.lapses,
				})
				.from(userWord)
				.where(
					and(
						eq(userWord.id, input.userWordId),
						eq(userWord.userId, ctx.session.user.id),
					),
				)
				.limit(1);

			if (!existingWord) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Vocabulary word not found.",
				});
			}

			await reserveVocabularyReview(
				ctx.session.user.id,
				`word:${input.userWordId}`,
			);

			const review = applySm2Review({
				repetition: existingWord.repetition,
				intervalDays: existingWord.intervalDays,
				easeFactor: existingWord.easeFactor,
				lapses: existingWord.lapses,
				quality: input.quality,
			});
			const mastery = deriveVocabularyMastery(review);

			await db
				.update(userWord)
				.set({
					mastery,
					repetition: review.repetition,
					intervalDays: review.intervalDays,
					easeFactor: review.easeFactor,
					lapses: review.lapses,
					lastReviewedAt: review.lastReviewedAt,
					nextReviewAt: review.nextReviewAt,
				})
				.where(
					and(
						eq(userWord.id, input.userWordId),
						eq(userWord.userId, ctx.session.user.id),
					),
				);
			return {
				success: true,
				mastery,
				repetition: review.repetition,
				intervalDays: review.intervalDays,
				easeFactor: review.easeFactor,
				lapses: review.lapses,
				lastReviewedAt: review.lastReviewedAt,
				nextReviewAt: review.nextReviewAt,
			};
		}),

	getPhrases: protectedProcedure
		.input(
			z.object({
				level: z.string().optional(),
				mastery: z.string().optional(),
				limit: z.number().min(1).max(100).default(50),
				offset: z.number().min(0).default(0),
			}),
		)
		.query(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const language = await getUserLanguage(userId);

			const rows = await db
				.select({
					userPhraseId: userPhrase.id,
					mastery: userPhrase.mastery,
					source: userPhrase.source,
					notes: userPhrase.notes,
					repetition: userPhrase.repetition,
					intervalDays: userPhrase.intervalDays,
					easeFactor: userPhrase.easeFactor,
					lapses: userPhrase.lapses,
					lastReviewedAt: userPhrase.lastReviewedAt,
					nextReviewAt: userPhrase.nextReviewAt,
					addedAt: userPhrase.createdAt,
					phraseId: phrase.id,
					text: phrase.text,
					ipa: phrase.ipa,
					audioUrl: phrase.audioUrl,
					level: phrase.level,
					meaning:
						sql<string>`coalesce(${userPhrase.customMeaning}, ${phrase.meaning})`.as(
							"meaning",
						),
					exampleUsage: sql<
						string | null
					>`coalesce(${userPhrase.customExampleUsage}, ${phrase.exampleUsage})`.as(
						"example_usage",
					),
					translation: sql<
						string | null
					>`coalesce(${userPhrase.customTranslation}, ${phraseTranslation.translation})`.as(
						"translation",
					),
					literalTranslation: sql<
						string | null
					>`coalesce(${userPhrase.customLiteralTranslation}, ${phraseTranslation.literalTranslation})`.as(
						"literal_translation",
					),
					customMeaning: userPhrase.customMeaning,
					customExampleUsage: userPhrase.customExampleUsage,
					customTranslation: userPhrase.customTranslation,
					customLiteralTranslation: userPhrase.customLiteralTranslation,
				})
				.from(userPhrase)
				.innerJoin(phrase, eq(userPhrase.phraseId, phrase.id))
				.leftJoin(
					phraseTranslation,
					and(
						eq(phraseTranslation.phraseId, phrase.id),
						eq(phraseTranslation.language, language),
					),
				)
				.where(eq(userPhrase.userId, userId))
				.limit(input.limit)
				.offset(input.offset);

			let filtered = rows;
			if (input.level) {
				filtered = filtered.filter((r) => r.level === input.level);
			}
			if (input.mastery) {
				filtered = filtered.filter((r) => r.mastery === input.mastery);
			}

			return filtered.map((row) => ({
				...row,
				isDue: isVocabularyItemDue(row.nextReviewAt),
			}));
		}),

	addPhrase: protectedProcedure
		.input(
			z.object({
				phrase: z.string().min(1),
				source: z
					.enum(["manual", "lesson", "chat", "explore"])
					.default("manual"),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const access = await getVocabularyAccessSummary(userId);

			if (!access.isPro && !access.adds.hasAccess) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "FREE_VOCAB_ADD_LIMIT_REACHED",
					cause: access,
				});
			}

			const isEnglish = await validateEnglishPhrase(input.phrase);
			if (!isEnglish) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Please enter a valid English phrase.",
				});
			}

			const language = await getUserLanguage(userId);

			const phraseId = await getOrCreatePhrase(input.phrase);
			await ensurePhraseTranslation(phraseId, language);

			const resourceId = `phrase:${phraseId}`;
			await reserveVocabularyAdd(userId, resourceId, {
				phraseId,
				source: input.source,
			});

			const id = crypto.randomUUID();
			const inserted = await db
				.insert(userPhrase)
				.values({
					id,
					userId,
					phraseId,
					mastery: "new",
					source: input.source,
				})
				.onConflictDoNothing()
				.returning({ id: userPhrase.id });

			if (!inserted[0]) {
				await releaseFeatureUsage({
					userId,
					feature: "vocabulary_add",
					resourceId,
				});
			}

			return { id, phraseId };
		}),

	removePhrase: protectedProcedure
		.input(z.object({ userPhraseId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			await db
				.delete(userPhrase)
				.where(
					and(
						eq(userPhrase.id, input.userPhraseId),
						eq(userPhrase.userId, ctx.session.user.id),
					),
				);
			return { success: true };
		}),

	updatePhrase: protectedProcedure
		.input(
			z.object({
				userPhraseId: z.string(),
				meaning: z.string().trim().min(1).max(500).nullable().optional(),
				exampleUsage: z.string().trim().min(1).max(500).nullable().optional(),
				translation: z.string().trim().min(1).max(300).nullable().optional(),
				literalTranslation: z
					.string()
					.trim()
					.min(1)
					.max(300)
					.nullable()
					.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const patch: Partial<{
				customMeaning: string | null;
				customExampleUsage: string | null;
				customTranslation: string | null;
				customLiteralTranslation: string | null;
			}> = {};
			if (input.meaning !== undefined) {
				patch.customMeaning = input.meaning;
			}
			if (input.exampleUsage !== undefined) {
				patch.customExampleUsage = input.exampleUsage;
			}
			if (input.translation !== undefined) {
				patch.customTranslation = input.translation;
			}
			if (input.literalTranslation !== undefined) {
				patch.customLiteralTranslation = input.literalTranslation;
			}

			if (Object.keys(patch).length === 0) {
				return { success: true };
			}

			const updated = await db
				.update(userPhrase)
				.set(patch)
				.where(
					and(
						eq(userPhrase.id, input.userPhraseId),
						eq(userPhrase.userId, ctx.session.user.id),
					),
				)
				.returning({ id: userPhrase.id });

			if (!updated[0]) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Vocabulary phrase not found.",
				});
			}

			return { success: true };
		}),

	reviewPhrase: protectedProcedure
		.input(
			z.object({
				userPhraseId: z.string(),
				quality: z.number().int().min(0).max(5),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const [existingPhrase] = await db
				.select({
					repetition: userPhrase.repetition,
					intervalDays: userPhrase.intervalDays,
					easeFactor: userPhrase.easeFactor,
					lapses: userPhrase.lapses,
				})
				.from(userPhrase)
				.where(
					and(
						eq(userPhrase.id, input.userPhraseId),
						eq(userPhrase.userId, ctx.session.user.id),
					),
				)
				.limit(1);

			if (!existingPhrase) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Vocabulary phrase not found.",
				});
			}

			await reserveVocabularyReview(
				ctx.session.user.id,
				`phrase:${input.userPhraseId}`,
			);

			const review = applySm2Review({
				repetition: existingPhrase.repetition,
				intervalDays: existingPhrase.intervalDays,
				easeFactor: existingPhrase.easeFactor,
				lapses: existingPhrase.lapses,
				quality: input.quality,
			});
			const mastery = deriveVocabularyMastery(review);

			await db
				.update(userPhrase)
				.set({
					mastery,
					repetition: review.repetition,
					intervalDays: review.intervalDays,
					easeFactor: review.easeFactor,
					lapses: review.lapses,
					lastReviewedAt: review.lastReviewedAt,
					nextReviewAt: review.nextReviewAt,
				})
				.where(
					and(
						eq(userPhrase.id, input.userPhraseId),
						eq(userPhrase.userId, ctx.session.user.id),
					),
				);
			return {
				success: true,
				mastery,
				repetition: review.repetition,
				intervalDays: review.intervalDays,
				easeFactor: review.easeFactor,
				lapses: review.lapses,
				lastReviewedAt: review.lastReviewedAt,
				nextReviewAt: review.nextReviewAt,
			};
		}),
});

export type VocabularyRouter = typeof vocabularyRouter;
