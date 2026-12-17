import {
	and,
	db,
	eq,
	type GrammarSessionItem,
	grammarMistake,
	isNull,
	sql,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import type { DbExecutor } from "./feature-usage";
import { applySm2Review, SM2_INITIAL_EASE_FACTOR } from "./sm-2";

export function saveGrammarMistake(
	userId: string,
	grammarTopicId: string,
	item: GrammarSessionItem,
	lastUserAnswer: string,
	executor: DbExecutor = db,
) {
	const answer = item.correctAnswer ?? item.answer ?? "";
	const fingerprint = JSON.stringify([
		item.ruleTitle,
		item.type,
		item.prompt,
		Array.isArray(answer) ? answer.join(" | ") : answer,
	]);
	const now = new Date();
	const state = {
		grammarTopicId,
		ruleTitle: item.ruleTitle,
		itemSnapshot: item,
		lastUserAnswer,
		timesRight: 0,
		easeFactor: SM2_INITIAL_EASE_FACTOR,
		intervalDays: 0,
		repetitions: 0,
		nextReviewAt: now,
		lastAttemptAt: now,
		retiredAt: null,
		updatedAt: now,
	};
	return executor
		.insert(grammarMistake)
		.values({ id: crypto.randomUUID(), userId, fingerprint, ...state })
		.onConflictDoUpdate({
			target: [grammarMistake.userId, grammarMistake.fingerprint],
			set: { ...state, timesWrong: sql`${grammarMistake.timesWrong} + 1` },
		});
}

// A lesson can stay open while a learner reviews the same card elsewhere.
// Credit a pinned exercise only while the card is still due.
export async function reviewGrammarMistake(
	userId: string,
	mistakeId: string,
	quality: number,
	executor: DbExecutor = db,
	onlyDue = false,
) {
	const [mistake] = await executor
		.select()
		.from(grammarMistake)
		.where(
			and(
				eq(grammarMistake.id, mistakeId),
				eq(grammarMistake.userId, userId),
				onlyDue
					? and(
							isNull(grammarMistake.retiredAt),
							sql`${grammarMistake.nextReviewAt} <= now()`,
						)
					: undefined,
			),
		)
		.limit(1)
		.for("update");

	if (!mistake) {
		if (onlyDue) return;
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Grammar mistake not found",
		});
	}

	const review = applySm2Review({
		repetition: mistake.repetitions,
		intervalDays: mistake.intervalDays,
		easeFactor: mistake.easeFactor,
		lapses: mistake.timesWrong,
		quality,
	});
	const nextTimesRight = quality >= 3 ? mistake.timesRight + 1 : 0;
	const shouldRetire = quality >= 4 && nextTimesRight >= 3;

	await executor
		.update(grammarMistake)
		.set({
			timesWrong: review.lapses,
			timesRight: nextTimesRight,
			easeFactor: review.easeFactor,
			intervalDays: review.intervalDays,
			repetitions: review.repetition,
			nextReviewAt: review.nextReviewAt,
			lastAttemptAt: review.lastReviewedAt,
			retiredAt: shouldRetire ? new Date() : null,
			updatedAt: new Date(),
		})
		.where(eq(grammarMistake.id, mistake.id));

	return {
		nextReviewAt: review.nextReviewAt,
		retired: shouldRetire,
	};
}
