import {
	and,
	asc,
	db,
	desc,
	eq,
	grammarMistake,
	grammarTopic,
	isNull,
	type JourneyPlan,
	journeyProgress,
	or,
	phrase,
	sql,
	userPhrase,
	userProfile,
	userWord,
	word,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { lte } from "drizzle-orm";
import { z } from "zod";
import { protectedProcedure, router } from "../index";
import {
	reviewGrammarMistake,
	saveGrammarMistake,
} from "../services/grammar-bank";
import {
	type Lesson,
	type Material,
	planCourse,
	planLesson,
	sceneFor,
	type Term,
} from "../services/journey/planner";
import {
	buildLesson,
	gradeStep,
	presentLesson,
	usable,
} from "../services/journey/practice";
import { loadBank } from "../services/load-mistake-bank";
import { recordActivity } from "../services/record-activity";

async function loadTerms(userId: string, plan?: JourneyPlan): Promise<Term[]> {
	const ref = plan?.vocabulary;
	if (plan && !ref) return [];
	const now = new Date();
	const [words, phrases] = await Promise.all([
		ref?.kind === "phrase"
			? []
			: db
					.select({
						id: userWord.id,
						text: word.lemma,
						meaning: sql<string>`coalesce(${userWord.customDefinition}, ${word.definition})`,
						example: sql<
							string | null
						>`coalesce(${userWord.customExampleSentence}, ${word.exampleSentence})`,
						due: userWord.nextReviewAt,
					})
					.from(userWord)
					.innerJoin(word, eq(userWord.wordId, word.id))
					.where(
						and(
							eq(userWord.userId, userId),
							ref
								? eq(userWord.id, ref.id)
								: or(
										eq(userWord.mastery, "new"),
										lte(userWord.nextReviewAt, now),
									),
						),
					)
					.orderBy(asc(userWord.nextReviewAt), asc(userWord.id))
					.limit(12),
		ref?.kind === "word"
			? []
			: db
					.select({
						id: userPhrase.id,
						text: phrase.text,
						meaning: sql<string>`coalesce(${userPhrase.customMeaning}, ${phrase.meaning})`,
						example: sql<
							string | null
						>`coalesce(${userPhrase.customExampleUsage}, ${phrase.exampleUsage})`,
						due: userPhrase.nextReviewAt,
					})
					.from(userPhrase)
					.innerJoin(phrase, eq(userPhrase.phraseId, phrase.id))
					.where(
						and(
							eq(userPhrase.userId, userId),
							ref
								? eq(userPhrase.id, ref.id)
								: or(
										eq(userPhrase.mastery, "new"),
										lte(userPhrase.nextReviewAt, now),
									),
						),
					)
					.orderBy(asc(userPhrase.nextReviewAt), asc(userPhrase.id))
					.limit(12),
	]);
	return [
		...words.map((w) => ({ ...w, kind: "word" as const })),
		...phrases.map((p) => ({ ...p, kind: "phrase" as const })),
	]
		.filter((t) => usable(t.text) && t.meaning.trim())
		.sort((a, b) => a.due.getTime() - b.due.getTime());
}

async function loadMaterial(
	userId: string,
	plan?: JourneyPlan,
): Promise<Material> {
	const [terms, bank, items] = await Promise.all([
		loadTerms(userId, plan),
		plan && !plan.correction ? null : loadBank(userId, plan?.correction, 24),
		plan && !plan.reviewId
			? []
			: db
					.select({
						id: grammarMistake.id,
						grammarTopicId: grammarMistake.grammarTopicId,
						itemSnapshot: grammarMistake.itemSnapshot,
					})
					.from(grammarMistake)
					.where(
						and(
							eq(grammarMistake.userId, userId),
							plan?.reviewId
								? eq(grammarMistake.id, plan.reviewId)
								: and(
										isNull(grammarMistake.retiredAt),
										sql`${grammarMistake.nextReviewAt} <= now()`,
									),
						),
					)
					.orderBy(asc(grammarMistake.nextReviewAt))
					.limit(12),
	]);
	const patterns =
		bank?.bank.patterns.filter(
			(p) =>
				p.source.length <= 300 &&
				p.correction.length <= 300 &&
				usable(p.gap.answer),
		) ?? [];
	const reviews = items.filter(
		({ itemSnapshot: i }) =>
			i.type === "multiple_choice" &&
			typeof i.correctAnswer === "string" &&
			i.options?.includes(i.correctAnswer),
	);
	return { terms, patterns, reviews };
}

async function loadCourse(userId: string) {
	const [[profile], history] = await Promise.all([
		db
			.select({
				level: userProfile.level,
				goal: userProfile.goal,
				interests: userProfile.interests,
				focusAreas: userProfile.focusAreas,
				dailyGoal: userProfile.dailyGoal,
			})
			.from(userProfile)
			.where(eq(userProfile.userId, userId))
			.limit(1),
		db
			.select()
			.from(journeyProgress)
			.where(eq(journeyProgress.userId, userId))
			.orderBy(desc(journeyProgress.updatedAt)),
	]);
	if (!profile)
		throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found." });
	return { profile, history, ...planCourse(profile, history) };
}

async function resolve(userId: string, key: string) {
	const course = await loadCourse(userId);
	const lesson = course.sections
		.flatMap((s) => s.chapters.flatMap((c) => c.lessons))
		.find((l) => l.key === key);
	if (!lesson || lesson.status === "locked")
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Finish the previous lesson first.",
		});
	return {
		lesson,
		course,
		state: course.history.find((h) => h.lessonKey === key),
	};
}

function changed() {
	return new TRPCError({
		code: "CONFLICT",
		message: "Your progress has changed. Reopen this lesson.",
	});
}

const lessonInput = z.object({ key: z.string().min(1).max(80) });
function overview({
	key,
	kind,
	status,
	started,
	title,
	unit,
	scene,
	revisit,
}: Lesson) {
	return {
		key,
		kind,
		status,
		started,
		title,
		detail:
			kind === "checkpoint"
				? revisit
					? `Put all four ${unit.level} units to work in a final review.`
					: "Apply both skills in new sentences."
				: kind === "workshop"
					? `Practice a real-life exchange with ${sceneFor(scene).tutor}.`
					: unit[kind].production,
	};
}

export const journeyRouter = router({
	get: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;
		const [{ profile, history, level, sections, next }, material, [due]] =
			await Promise.all([
				loadCourse(userId),
				loadMaterial(userId),
				db
					.select({ count: sql<number>`count(*)::int` })
					.from(grammarMistake)
					.where(
						and(
							eq(grammarMistake.userId, userId),
							isNull(grammarMistake.retiredAt),
							sql`${grammarMistake.nextReviewAt} <= now()`,
						),
					),
			]);
		const row = history.find((h) => h.lessonKey === next?.key);
		const plan =
			row?.plan ?? (next ? planLesson(next, profile, history, material) : null);
		return {
			entry: level,
			level: next?.unit.level ?? "C2",
			current: next?.key ?? null,
			due: due?.count ?? 0,
			goal: profile.goal,
			minutes: profile.dailyGoal,
			personal: {
				grammar: material.reviews.find((r) => r.id === plan?.reviewId)
					?.itemSnapshot.ruleTitle,
				correction: material.patterns.find(
					(p) => p.sourceId === plan?.correction?.sourceId,
				)?.name,
				word: material.terms.find((t) => t.id === plan?.vocabulary?.id)?.text,
			},
			sections: sections.map((section) => ({
				code: section.code,
				name: section.name,
				units: section.chapters.map(({ unit, lessons }) => ({
					key: unit.key,
					title: unit.title,
					lessons: lessons.map(overview),
				})),
			})),
		};
	}),
	start: protectedProcedure
		.input(lessonInput)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const { lesson, course, state } = await resolve(userId, input.key);
			const material = await loadMaterial(userId, state?.plan);
			let saved = state;
			if (!saved) {
				const plan = planLesson(
					lesson,
					course.profile,
					course.history,
					material,
				);
				[saved] = await db
					.insert(journeyProgress)
					.values({ userId, lessonKey: lesson.key, plan })
					.onConflictDoNothing()
					.returning();
				if (!saved) throw changed();
			}
			return presentLesson(
				lesson,
				saved,
				buildLesson(lesson, saved.plan, material),
			);
		}),
	answer: protectedProcedure
		.input(
			lessonInput.extend({
				token: z.string().length(64),
				answer: z.union([
					z.object({ text: z.string().trim().min(1).max(500) }),
					z.object({ remembered: z.boolean() }),
					z.object({ reveal: z.literal(true) }),
				]),
				durationSeconds: z.number().int().min(0).max(300),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const { lesson, state } = await resolve(userId, input.key);
			if (!state || state.completedAt) throw changed();
			const content = buildLesson(
				lesson,
				state.plan,
				await loadMaterial(userId, state.plan),
			);
			if (presentLesson(lesson, state, content).task?.token !== input.token)
				throw changed();
			const result = gradeStep(state, content, input.answer);
			if (!result)
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Invalid answer for this exercise.",
				});
			await db.transaction(async (tx) => {
				const [saved] = await tx
					.update(journeyProgress)
					.set(result.update)
					.where(
						and(
							eq(journeyProgress.userId, userId),
							eq(journeyProgress.lessonKey, lesson.key),
							eq(journeyProgress.revision, state.revision),
						),
					)
					.returning({ revision: journeyProgress.revision });
				if (!saved) throw changed();
				if (result.reviewedId)
					await reviewGrammarMistake(userId, result.reviewedId, 4, tx, true);
				if (result.grammar) {
					const { item, topicId } = result.grammar;
					const level = lesson.unit.level;
					// The bank requires a topic even on an unseeded installation.
					// Course-owned topics are private to practice, never published in the library.
					const id =
						topicId ??
						`journey-${level}-${item.ruleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
					if (!topicId)
						await tx
							.insert(grammarTopic)
							.values({
								id,
								slug: id,
								title: item.ruleTitle,
								cefrLevel: level,
								category: "Journey",
								isPublished: false,
								summary: item.explanation,
								content: {
									description: item.explanation,
									objectives: [item.ruleTitle],
									rules: [
										{
											title: item.ruleTitle,
											explanation: item.explanation,
											examples: [],
										},
									],
									vocabulary: [],
								},
							})
							.onConflictDoNothing();
					await saveGrammarMistake(
						userId,
						id,
						item,
						"text" in input.answer ? input.answer.text : "",
						tx,
					);
				}
				if (result.feedback.advances)
					await recordActivity(userId, "journey", input.durationSeconds, tx);
			});
			return {
				lesson: presentLesson(lesson, { ...state, ...result.update }, content),
				feedback: result.feedback,
			};
		}),
});
