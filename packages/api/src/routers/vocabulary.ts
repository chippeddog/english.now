import {
	and,
	asc,
	db,
	desc,
	eq,
	phrase,
	phraseTranslation,
	sql,
	userPhrase,
	userWord,
	vocabularyList,
	word,
	wordTranslation,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, rateLimitedProcedure, router } from "../index";
import { getVocabularyAccessSummary } from "../services/feature-gating";
import {
	createVocabularyListInput,
	generateVocabularyList,
	vocabularyLevel,
} from "../services/generate-vocabulary-list";
import {
	applyVocabularyReview,
	deriveVocabularyMastery,
	isVocabularyItemDue,
} from "../services/sm-2";
import {
	addVocabularyItem,
	getUserLanguage,
	getWordDetails,
	vocabularyText,
} from "../services/vocabulary-catalog";
import {
	drillKinds,
	gradeVocabularyAnswer,
	MAX_VOCABULARY_ANSWER_LENGTH,
} from "../services/vocabulary-drills";

const addSource = z
	.enum(["manual", "lesson", "chat", "explore"])
	.default("manual");

// Every add can reach the dictionary, so all three endpoints are limited. An
// Explore set sends ten at a time.
const addProcedure = rateLimitedProcedure(60, 60_000);

// Installed apps from before `add` send the kind themselves and expect an
// error for text that is not English.
async function addForOlderClient(
	input: Parameters<typeof addVocabularyItem>[0],
) {
	const result = await addVocabularyItem(input);
	if (result.status === "rejected") {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Please enter a valid English word or phrase.",
		});
	}
	return { id: result.id };
}

type VocabularyTable = typeof userWord | typeof userPhrase;

// Older clients stored a failed review as "new" despite having a retry time.
function currentMastery(table: VocabularyTable) {
	return sql<string>`case when ${table.lastReviewedAt} is null then 'new' when ${table.mastery} = 'new' then 'learning' else ${table.mastery} end`;
}

const ratingInput = z.object({
	quality: z.number().int().min(0).max(5),
	// Optional for installed clients that predate review version checks.
	expectedLastReviewedAt: z.iso.datetime().nullish(),
});

const answerInput = z.strictObject({
	kind: z.enum(["word", "phrase"]),
	id: z.string().min(1).max(128),
	expectedLastReviewedAt: z.iso.datetime().nullable(),
	expectedExample: z.string().max(5000).optional(),
	drill: z.enum(drillKinds),
	// Only an explicit "I don't know" submits null. Empty input is invalid.
	answer: z.string().trim().min(1).max(MAX_VOCABULARY_ANSWER_LENGTH).nullable(),
	usedHint: z.boolean(),
});

const wordExample = sql<
	string | null
>`coalesce(${userWord.customExampleSentence}, ${word.exampleSentence})`;
const phraseExample = sql<
	string | null
>`coalesce(${userPhrase.customExampleUsage}, ${phrase.exampleUsage})`;

function reviewConflict() {
	return new TRPCError({
		code: "CONFLICT",
		message: "VOCABULARY_REVIEW_CHANGED",
	});
}

async function loadReview(
	userId: string,
	kind: "word" | "phrase",
	id: string,
	expectedLastReviewedAt?: string | null,
) {
	const table = kind === "word" ? userWord : userPhrase;
	const owned = and(eq(table.id, id), eq(table.userId, userId));
	const state = {
		repetition: table.repetition,
		intervalDays: table.intervalDays,
		easeFactor: table.easeFactor,
		lapses: table.lapses,
		lastReviewedAt: table.lastReviewedAt,
		nextReviewAt: table.nextReviewAt,
		// Keep the original microseconds for the concurrent update check.
		version: sql<string | null>`${table.lastReviewedAt}::text`,
	};
	const [current] =
		kind === "word"
			? await db
					.select({ ...state, headword: word.lemma, example: wordExample })
					.from(userWord)
					.innerJoin(word, eq(userWord.wordId, word.id))
					.where(owned)
					.limit(1)
			: await db
					.select({ ...state, headword: phrase.text, example: phraseExample })
					.from(userPhrase)
					.innerJoin(phrase, eq(userPhrase.phraseId, phrase.id))
					.where(owned)
					.limit(1);
	if (!current) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: `Vocabulary ${kind} not found.`,
		});
	}

	// Retrying after a lost response must not schedule the same card twice.
	if (
		expectedLastReviewedAt !== undefined &&
		expectedLastReviewedAt !== (current.lastReviewedAt?.toISOString() ?? null)
	) {
		throw reviewConflict();
	}
	return { table, owned, current };
}

async function saveReview(
	{ table, owned, current }: Awaited<ReturnType<typeof loadReview>>,
	quality: number,
) {
	const review = applyVocabularyReview({ ...current, quality });
	const mastery = deriveVocabularyMastery(review);
	const [saved] = await db
		.update(table)
		.set({ mastery, ...review })
		.where(
			and(
				owned,
				sql`${table.lastReviewedAt} is not distinct from ${current.version}::timestamp`,
			),
		)
		.returning({ id: table.id });
	if (!saved) throw reviewConflict();
	return { success: true, mastery, ...review };
}

const listFields = {
	id: vocabularyList.id,
	title: vocabularyList.title,
	level: vocabularyList.level,
	entries: vocabularyList.entries,
};

export const vocabularyRouter = router({
	getLists: protectedProcedure
		.input(z.object({ level: vocabularyLevel }))
		.query(({ ctx, input }) =>
			db
				.select(listFields)
				.from(vocabularyList)
				.where(
					and(
						eq(vocabularyList.userId, ctx.session.user.id),
						eq(vocabularyList.level, input.level),
					),
				)
				.orderBy(desc(vocabularyList.createdAt)),
		),

	createList: rateLimitedProcedure(5, 60_000)
		.input(createVocabularyListInput)
		.mutation(async ({ ctx, input }) => {
			const entries = await generateVocabularyList(input);
			const [list] = await db
				.insert(vocabularyList)
				.values({
					id: crypto.randomUUID(),
					userId: ctx.session.user.id,
					title: input.topic,
					level: input.level,
					entries,
				})
				.returning(listFields);
			if (!list) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
			return list;
		}),

	deleteList: protectedProcedure
		.input(z.object({ id: z.uuid() }))
		.mutation(async ({ ctx, input }) => {
			await db
				.delete(vocabularyList)
				.where(
					and(
						eq(vocabularyList.id, input.id),
						eq(vocabularyList.userId, ctx.session.user.id),
					),
				);
		}),

	getReviewCounts: protectedProcedure.query(async ({ ctx }) => {
		const count = (table: VocabularyTable) =>
			db
				.select({
					fresh: sql<number>`count(*) filter (where ${table.lastReviewedAt} is null)::int`,
					due: sql<number>`count(*) filter (where ${table.lastReviewedAt} is not null and ${table.nextReviewAt} <= ${new Date().toISOString()})::int`,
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

			const mastery = currentMastery(userWord);
			const rows = await db
				.select({
					userWordId: userWord.id,
					mastery: mastery.as("mastery"),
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
					exampleSentence: wordExample.as("example_sentence"),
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
				.where(
					and(
						eq(userWord.userId, userId),
						input.level ? eq(word.level, input.level) : undefined,
						input.mastery ? eq(mastery, input.mastery) : undefined,
						input.search
							? sql`(strpos(lower(${word.lemma}), lower(${input.search})) > 0 or strpos(lower(coalesce(${userWord.customDefinition}, ${word.definition})), lower(${input.search})) > 0)`
							: undefined,
					),
				)
				.orderBy(asc(userWord.createdAt), asc(userWord.id))
				.limit(input.limit)
				.offset(input.offset);

			return rows.map((row) => ({
				...row,
				isDue: !row.lastReviewedAt || isVocabularyItemDue(row.nextReviewAt),
			}));
		}),

	getWordDetails: rateLimitedProcedure(30, 60_000)
		.input(
			z.object({
				word: z.string().trim().min(1).max(80),
			}),
		)
		.query(async ({ ctx, input }) => {
			const language = await getUserLanguage(ctx.session.user.id);
			const details = await getWordDetails(input.word, language);
			if (!details) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Please choose a valid English word.",
				});
			}
			return { ...details, language };
		}),

	add: addProcedure
		.input(z.object({ text: vocabularyText, source: addSource }))
		.mutation(({ ctx, input }) =>
			addVocabularyItem({ userId: ctx.session.user.id, ...input }),
		),

	addWord: addProcedure
		.input(z.object({ word: vocabularyText, source: addSource }))
		.mutation(({ ctx, input }) =>
			addForOlderClient({
				userId: ctx.session.user.id,
				text: input.word,
				source: input.source,
			}),
		),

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

	submitAnswer: protectedProcedure
		.input(answerInput)
		.mutation(async ({ ctx, input }) => {
			const entry = await loadReview(
				ctx.session.user.id,
				input.kind,
				input.id,
				input.expectedLastReviewedAt,
			);
			// Early practice is graded locally. A stale client must not move a
			// future review forward or cancel a scheduled retry.
			if (
				entry.current.lastReviewedAt &&
				!isVocabularyItemDue(entry.current.nextReviewAt)
			) {
				throw reviewConflict();
			}
			// Don't grade a gap against a different form after an edit in another tab.
			if (
				input.drill === "cloze" &&
				input.expectedExample !== entry.current.example
			) {
				throw reviewConflict();
			}
			const feedback = gradeVocabularyAnswer(entry.current, input);
			if (!feedback) throw reviewConflict();
			const review = await saveReview(entry, feedback.quality);
			return { ...review, ...feedback };
		}),

	// Installed native clients still send ratings.
	reviewWord: protectedProcedure
		.input(ratingInput.extend({ userWordId: z.string() }))
		.mutation(async ({ ctx, input }) =>
			saveReview(
				await loadReview(
					ctx.session.user.id,
					"word",
					input.userWordId,
					input.expectedLastReviewedAt,
				),
				input.quality,
			),
		),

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

			const mastery = currentMastery(userPhrase);
			const rows = await db
				.select({
					userPhraseId: userPhrase.id,
					mastery: mastery.as("mastery"),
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
					exampleUsage: phraseExample.as("example_usage"),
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
				.where(
					and(
						eq(userPhrase.userId, userId),
						input.level ? eq(phrase.level, input.level) : undefined,
						input.mastery ? eq(mastery, input.mastery) : undefined,
					),
				)
				.orderBy(asc(userPhrase.createdAt), asc(userPhrase.id))
				.limit(input.limit)
				.offset(input.offset);

			return rows.map((row) => ({
				...row,
				isDue: !row.lastReviewedAt || isVocabularyItemDue(row.nextReviewAt),
			}));
		}),

	addPhrase: addProcedure
		.input(z.object({ phrase: vocabularyText, source: addSource }))
		.mutation(({ ctx, input }) =>
			addForOlderClient({
				userId: ctx.session.user.id,
				text: input.phrase,
				source: input.source,
			}),
		),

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
		.input(ratingInput.extend({ userPhraseId: z.string() }))
		.mutation(async ({ ctx, input }) =>
			saveReview(
				await loadReview(
					ctx.session.user.id,
					"phrase",
					input.userPhraseId,
					input.expectedLastReviewedAt,
				),
				input.quality,
			),
		),
});

export type VocabularyRouter = typeof vocabularyRouter;
