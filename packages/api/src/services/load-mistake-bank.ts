import {
	and,
	asc,
	type BankSourceType,
	bankProgress,
	type ConversationReviewProblem,
	type ConversationReviewSound,
	conversationMessage,
	conversationSession,
	curriculumLesson,
	db,
	desc,
	type ExerciseItem,
	eq,
	type GrammarSessionItem,
	grammarAttempt,
	grammarSession,
	grammarTopic,
	inArray,
	isNull,
	journeyProgress,
	lessonAttempt,
	or,
	pronunciationAttempt,
	pronunciationSession,
	sql,
} from "@english.now/db";
import { previewProblems } from "./conversation-review";
import { getReportAccessSummary } from "./feature-gating";
import { getUserDayContext, getWeekDayKeys } from "./feature-usage";
import {
	type BankReport,
	type BankSound,
	buildMistakeBank,
} from "./mistake-bank";
import {
	grammarSessionToBankReport,
	journeyProgressToBankReports,
	lessonAttemptToBankReport,
} from "./mistake-bank-sources";

export type BankSourceRef = {
	sourceType?: BankSourceType;
	sessionId: string;
	key?: string;
};

export async function loadBank(
	userId: string,
	source?: BankSourceRef,
	limit?: number,
) {
	const targetType = source ? (source.sourceType ?? "conversation") : undefined;
	const includeConversation = !targetType || targetType === "conversation";
	const includeGrammar = !targetType || targetType === "grammar";
	const includeJourney = !targetType || targetType === "journey";
	const includeLesson = !targetType || targetType === "lesson";
	const includePronunciation = !targetType || targetType === "pronunciation";

	const conversationQuery = db
		.select({
			sessionId: conversationSession.id,
			date: conversationSession.createdAt,
			status: conversationSession.reviewStatus,
			availability: sql<
				string | null
			>`${conversationSession.review}->>'availability'`,
			problems: sql<
				ConversationReviewProblem[] | null
			>`${conversationSession.review}->'problems'`,
			sounds: sql<
				ConversationReviewSound[] | null
			>`${conversationSession.review}->'speech'->'sounds'`,
		})
		.from(conversationSession)
		.where(
			and(
				eq(conversationSession.userId, userId),
				eq(conversationSession.status, "completed"),
				source && targetType === "conversation"
					? eq(conversationSession.id, source.sessionId)
					: undefined,
				or(
					eq(conversationSession.reviewStatus, "completed"),
					and(
						eq(conversationSession.reviewStatus, "processing"),
						sql`${conversationSession.updatedAt} > now() - interval '5 minutes'`,
					),
				),
				isNull(conversationSession.deletedAt),
			),
		)
		.orderBy(desc(conversationSession.createdAt), desc(conversationSession.id));

	const grammarQuery = db
		.select({
			sessionId: grammarSession.id,
			date: grammarSession.completedAt,
			createdAt: grammarSession.createdAt,
			items: grammarSession.items,
			topicTitle: grammarTopic.title,
			topicSlug: grammarTopic.slug,
		})
		.from(grammarSession)
		.leftJoin(grammarTopic, eq(grammarSession.grammarTopicId, grammarTopic.id))
		.where(
			and(
				eq(grammarSession.userId, userId),
				eq(grammarSession.status, "completed"),
				source && targetType === "grammar"
					? eq(grammarSession.id, source.sessionId)
					: undefined,
				isNull(grammarSession.deletedAt),
			),
		)
		.orderBy(
			desc(grammarSession.completedAt),
			desc(grammarSession.createdAt),
			desc(grammarSession.id),
		);

	const lessonQuery = db
		.select({
			attemptId: lessonAttempt.id,
			lessonId: lessonAttempt.lessonId,
			date: lessonAttempt.completedAt,
			createdAt: lessonAttempt.createdAt,
			exercises: lessonAttempt.exercises,
			lessonTitle: curriculumLesson.title,
			lessonType: curriculumLesson.lessonType,
		})
		.from(lessonAttempt)
		.leftJoin(curriculumLesson, eq(lessonAttempt.lessonId, curriculumLesson.id))
		.where(
			and(
				eq(lessonAttempt.userId, userId),
				eq(lessonAttempt.status, "completed"),
				source && targetType === "lesson"
					? eq(lessonAttempt.id, source.sessionId)
					: undefined,
			),
		)
		.orderBy(
			desc(lessonAttempt.completedAt),
			desc(lessonAttempt.createdAt),
			desc(lessonAttempt.id),
		);

	const pronunciationQuery = db
		.select({
			sessionId: pronunciationSession.id,
			date: pronunciationSession.completedAt,
			createdAt: pronunciationSession.createdAt,
			problems: sql<
				ConversationReviewProblem[]
			>`${pronunciationSession.summary}->'soundProblems'`,
		})
		.from(pronunciationSession)
		.where(
			and(
				eq(pronunciationSession.userId, userId),
				eq(pronunciationSession.status, "completed"),
				source && targetType === "pronunciation"
					? eq(pronunciationSession.id, source.sessionId)
					: undefined,
				isNull(pronunciationSession.deletedAt),
				sql`${pronunciationSession.summary}->'soundProblems' is not null`,
			),
		)
		.orderBy(
			desc(pronunciationSession.completedAt),
			desc(pronunciationSession.id),
		);

	const [
		conversationRows,
		grammarRows,
		journeyRows,
		lessonRows,
		pronunciationRows,
		progress,
		access,
		day,
	] = await Promise.all([
		includeConversation
			? limit
				? conversationQuery.limit(limit)
				: conversationQuery
			: Promise.resolve([]),
		includeGrammar
			? limit
				? grammarQuery.limit(limit)
				: grammarQuery
			: Promise.resolve([]),
		includeJourney
			? db
					.select()
					.from(journeyProgress)
					.where(eq(journeyProgress.userId, userId))
			: Promise.resolve([]),
		includeLesson
			? limit
				? lessonQuery.limit(limit)
				: lessonQuery
			: Promise.resolve([]),
		includePronunciation
			? limit
				? pronunciationQuery.limit(limit)
				: pronunciationQuery
			: Promise.resolve([]),
		db
			.select()
			.from(bankProgress)
			.where(
				and(
					eq(bankProgress.userId, userId),
					source?.key ? eq(bankProgress.itemKey, source.key) : undefined,
				),
			),
		includeConversation || includePronunciation
			? getReportAccessSummary(userId)
			: Promise.resolve({ locked: false }),
		getUserDayContext(userId),
	]);

	const grammarSessionIds = grammarRows.map((row) => row.sessionId);
	const grammarAttempts =
		grammarSessionIds.length > 0
			? await db
					.select({
						id: grammarAttempt.id,
						sessionId: grammarAttempt.sessionId,
						itemIndex: grammarAttempt.itemIndex,
						prompt: grammarAttempt.prompt,
						expectedAnswer: grammarAttempt.expectedAnswer,
						userAnswer: grammarAttempt.userAnswer,
						isCorrect: grammarAttempt.isCorrect,
						hintUsed: grammarAttempt.hintUsed,
						phase: grammarAttempt.phase,
						itemType: grammarAttempt.itemType,
						ruleTitle: grammarAttempt.ruleTitle,
					})
					.from(grammarAttempt)
					.where(
						and(
							inArray(grammarAttempt.sessionId, grammarSessionIds),
							or(
								eq(grammarAttempt.isCorrect, false),
								eq(grammarAttempt.hintUsed, true),
							),
						),
					)
					.orderBy(asc(grammarAttempt.itemIndex))
			: [];

	const attemptsBySessionId = new Map<string, typeof grammarAttempts>();
	for (const attempt of grammarAttempts) {
		const list = attemptsBySessionId.get(attempt.sessionId) ?? [];
		list.push(attempt);
		attemptsBySessionId.set(attempt.sessionId, list);
	}

	const week = getWeekDayKeys(day.dayKey)[0] ?? day.dayKey;

	const conversationReports: BankReport[] = conversationRows.flatMap(
		({ problems, sounds, status, availability, ...report }) => {
			if (
				status !== "completed" ||
				availability === "not_enough_messages" ||
				!Array.isArray(problems)
			) {
				return [];
			}
			const shown = access.locked ? previewProblems(problems) : problems;
			return [
				{
					...report,
					sourceType: "conversation" as const,
					problems: shown,
					sounds: sounds ?? undefined,
					partial: shown.length < problems.length,
				},
			];
		},
	);

	const grammarReports: BankReport[] = grammarRows.flatMap((row) => {
		const report = grammarSessionToBankReport({
			sessionId: row.sessionId,
			date: row.date ?? row.createdAt,
			topicTitle: row.topicTitle,
			topicSlug: row.topicSlug,
			items: (row.items ?? []) as GrammarSessionItem[],
			attempts: attemptsBySessionId.get(row.sessionId) ?? [],
		});
		return report ? [report] : [];
	});

	const journeyReports = journeyProgressToBankReports(
		journeyRows,
		source && targetType === "journey" ? source.sessionId : undefined,
	);

	const lessonReports: BankReport[] = lessonRows.flatMap((row) => {
		const report = lessonAttemptToBankReport({
			attemptId: row.attemptId,
			lessonId: row.lessonId,
			lessonTitle: row.lessonTitle,
			lessonType: row.lessonType,
			date: row.date ?? row.createdAt,
			exercises: (row.exercises ?? []) as ExerciseItem[],
		});
		return report ? [report] : [];
	});

	// A free reading report shows its score only, so the bank stays quiet too.
	const pronunciationReports: BankReport[] = access.locked
		? []
		: pronunciationRows.map(({ sessionId, date, createdAt, problems }) => ({
				sourceType: "pronunciation" as const,
				sessionId,
				date: date ?? createdAt,
				problems,
			}));

	const allReports = [
		...conversationReports,
		...grammarReports,
		...journeyReports,
		...lessonReports,
		...pronunciationReports,
	].sort((a, b) => b.date.getTime() - a.date.getTime());

	return {
		bank: buildMistakeBank(allReports, progress, week, new Date()),
		reports: allReports,
		processing: conversationRows.some(
			(report) => report.status === "processing",
		),
		progress,
		week,
	};
}

/** Add the learner's own recording of each word, so they can hear the slip. */
export async function withRecordings<T extends BankSound>(sounds: T[]) {
	const ids = Array.from(
		new Set(
			sounds.flatMap(({ words }) => words.flatMap((w) => w.messageId ?? [])),
		),
	);
	// A word was said either in a talk or in a reading.
	const recordings = ids.length
		? await Promise.all(
				[conversationMessage, pronunciationAttempt].map((table) =>
					db
						.select({ id: table.id, audioUrl: table.audioUrl })
						.from(table)
						.where(inArray(table.id, ids)),
				),
			)
		: [];
	const urls = new Map(
		recordings.flat().map(({ id, audioUrl }) => [id, audioUrl]),
	);
	return sounds.map(({ words, ...sound }) => ({
		...sound,
		words: words.map((word) => ({
			...word,
			audioUrl: urls.get(word.messageId ?? "") ?? null,
		})),
	}));
}
