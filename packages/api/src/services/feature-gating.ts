import type { FeatureUsageType } from "@english.now/db";
import {
	FREE_CONVERSATION_MAX_AI_REPLIES,
	FREE_DAILY_NEW_LESSON_STARTS,
	FREE_DAILY_VOCAB_ADDS_LIMIT,
	FREE_DAILY_VOCAB_REVIEW_LIMIT,
	FREE_PRONUNCIATION_MAX_ATTEMPTS,
	FREE_WEEKLY_PRACTICE_SESSIONS,
	PRO_PRONUNCIATION_MAX_ATTEMPTS,
} from "@english.now/shared/feature-limit-config";
import {
	consumeFeatureUsage,
	type DbExecutor,
	type FeatureUsageLimit,
	getDailyFeatureUsageTotal,
	getLatestWeeklyFeatureUsage,
	getWeeklyFeatureUsageTotal,
} from "./feature-usage";
import { getSubscriptionSummaryForUser } from "./subscription";

type AccessReason = "pro" | "free_available" | "free_limit_reached";

const PRACTICE_SESSION_FEATURES = [
	"conversation_session",
	"pronunciation_session",
	"grammar_session",
] satisfies FeatureUsageType[];

export type DailyLimitAccessSummary = {
	isPro: boolean;
	limit: number | null;
	used: number;
	remaining: number | null;
	hasAccess: boolean;
	reason: AccessReason;
	latestResourceId: string | null;
};

export type ReportAccessSummary = {
	locked: boolean;
	preview: boolean;
	upgradeReason: "pro_required_for_full_report" | null;
};

export type PracticeAccessSummary = {
	isPro: boolean;
	conversation: DailyLimitAccessSummary;
	pronunciation: DailyLimitAccessSummary;
	grammar: DailyLimitAccessSummary;
};

export type LessonAccessSummary = {
	isPro: boolean;
	newLessonStarts: DailyLimitAccessSummary;
};

export type VocabularyAccessSummary = {
	isPro: boolean;
	adds: DailyLimitAccessSummary;
	reviews: DailyLimitAccessSummary;
};

export type SessionCapAccessSummary = {
	isPro: boolean;
	used: number;
	limit: number | null;
	remaining: number | null;
	reachedLimit: boolean;
};

export function buildDailyAccessSummary(input: {
	isPro: boolean;
	used: number;
	limit: number;
	latestResourceId?: string | null;
}): DailyLimitAccessSummary {
	if (input.isPro) {
		return {
			isPro: true,
			limit: null,
			used: input.used,
			remaining: null,
			hasAccess: true,
			reason: "pro",
			latestResourceId: input.latestResourceId ?? null,
		};
	}

	const remaining = Math.max(0, input.limit - input.used);

	return {
		isPro: false,
		limit: input.limit,
		used: input.used,
		remaining,
		hasAccess: remaining > 0,
		reason: remaining > 0 ? "free_available" : "free_limit_reached",
		latestResourceId: input.latestResourceId ?? null,
	};
}

export async function getPracticeAccessSummary(
	userId: string,
): Promise<PracticeAccessSummary> {
	const subscription = await getSubscriptionSummaryForUser(userId);
	const [practiceUsed, latestConversation, latestPronunciation, latestGrammar] =
		await Promise.all([
			getWeeklyFeatureUsageTotal(userId, PRACTICE_SESSION_FEATURES),
			getLatestWeeklyFeatureUsage(userId, "conversation_session"),
			getLatestWeeklyFeatureUsage(userId, "pronunciation_session"),
			getLatestWeeklyFeatureUsage(userId, "grammar_session"),
		]);

	return {
		isPro: subscription.isPro,
		conversation: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: practiceUsed,
			limit: FREE_WEEKLY_PRACTICE_SESSIONS,
			latestResourceId: latestConversation?.resourceId || null,
		}),
		pronunciation: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: practiceUsed,
			limit: FREE_WEEKLY_PRACTICE_SESSIONS,
			latestResourceId: latestPronunciation?.resourceId || null,
		}),
		grammar: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: practiceUsed,
			limit: FREE_WEEKLY_PRACTICE_SESSIONS,
			latestResourceId: latestGrammar?.resourceId || null,
		}),
	};
}

export async function getConversationAccessSummary(userId: string) {
	return (await getPracticeAccessSummary(userId)).conversation;
}

export async function getPronunciationAccessSummary(userId: string) {
	return (await getPracticeAccessSummary(userId)).pronunciation;
}

export async function getGrammarAccessSummary(userId: string) {
	return (await getPracticeAccessSummary(userId)).grammar;
}

export async function getLessonAccessSummary(
	userId: string,
): Promise<LessonAccessSummary> {
	const subscription = await getSubscriptionSummaryForUser(userId);
	const used = await getDailyFeatureUsageTotal(userId, "lesson_start");

	return {
		isPro: subscription.isPro,
		newLessonStarts: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used,
			limit: FREE_DAILY_NEW_LESSON_STARTS,
		}),
	};
}

export async function getVocabularyAccessSummary(
	userId: string,
): Promise<VocabularyAccessSummary> {
	const subscription = await getSubscriptionSummaryForUser(userId);
	const [addsUsed, reviewsUsed] = await Promise.all([
		getDailyFeatureUsageTotal(userId, "vocabulary_add"),
		getDailyFeatureUsageTotal(userId, "vocabulary_review"),
	]);

	return {
		isPro: subscription.isPro,
		adds: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: addsUsed,
			limit: FREE_DAILY_VOCAB_ADDS_LIMIT,
		}),
		reviews: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: reviewsUsed,
			limit: FREE_DAILY_VOCAB_REVIEW_LIMIT,
		}),
	};
}

export function buildSessionCapAccessSummary(input: {
	isPro: boolean;
	used: number;
	freeLimit: number;
	proLimit?: number | null;
}): SessionCapAccessSummary {
	const limit = input.isPro ? (input.proLimit ?? null) : input.freeLimit;

	if (limit == null) {
		return {
			isPro: input.isPro,
			used: input.used,
			limit: null,
			remaining: null,
			reachedLimit: false,
		};
	}

	const remaining = Math.max(0, limit - input.used);

	return {
		isPro: input.isPro,
		used: input.used,
		limit,
		remaining,
		reachedLimit: remaining <= 0,
	};
}

/**
 * Assistant replies a session has used or is about to use: every learner
 * message gets one reply, even while that reply is still streaming, plus an
 * opening greeting when the session started with one.
 */
export function countExpectedAssistantReplies(
	rolesInOrder: ReadonlyArray<string>,
) {
	const assistantMessages = rolesInOrder.filter(
		(role) => role === "assistant",
	).length;
	const userMessages = rolesInOrder.filter((role) => role === "user").length;
	const greeting = rolesInOrder[0] === "assistant" ? 1 : 0;
	return Math.max(assistantMessages, greeting + userMessages);
}

export async function getConversationReplyAccessSummary(
	userId: string,
	assistantReplies: number,
) {
	const subscription = await getSubscriptionSummaryForUser(userId);

	return buildSessionCapAccessSummary({
		isPro: subscription.isPro,
		used: assistantReplies,
		freeLimit: FREE_CONVERSATION_MAX_AI_REPLIES,
	});
}

export async function getPronunciationAttemptAccessSummary(
	userId: string,
	attemptsUsed: number,
) {
	const subscription = await getSubscriptionSummaryForUser(userId);

	return buildSessionCapAccessSummary({
		isPro: subscription.isPro,
		used: attemptsUsed,
		freeLimit: FREE_PRONUNCIATION_MAX_ATTEMPTS,
		proLimit: PRO_PRONUNCIATION_MAX_ATTEMPTS,
	});
}

type ConsumeOptions = {
	resourceId?: string | null;
	metadata?: Record<string, unknown> | null;
	count?: number;
};

export type ConsumedAccess = {
	consumed: boolean;
	recorded: boolean;
	access: DailyLimitAccessSummary;
};

async function consumeWithLimit(
	userId: string,
	feature: FeatureUsageType,
	freeLimit: FeatureUsageLimit,
	options: ConsumeOptions & { freeIfResourceUsedToday?: boolean } = {},
	onRecord?: (tx: DbExecutor) => Promise<void>,
): Promise<ConsumedAccess> {
	const subscription = await getSubscriptionSummaryForUser(userId);
	const result = await consumeFeatureUsage(
		{
			userId,
			feature,
			resourceId: options.resourceId,
			metadata: options.metadata,
			count: options.count,
			limit: subscription.isPro ? null : freeLimit,
			freeIfResourceUsedToday: options.freeIfResourceUsedToday,
		},
		onRecord,
	);

	return {
		consumed: result.consumed,
		recorded: result.recorded,
		access: buildDailyAccessSummary({
			isPro: subscription.isPro,
			used: result.used,
			limit: freeLimit.max,
			latestResourceId: options.resourceId ?? null,
		}),
	};
}

/** Atomically reserves one weekly practice session (conversation, pronunciation or grammar). */
export function consumePracticeSession(
	userId: string,
	feature: (typeof PRACTICE_SESSION_FEATURES)[number],
	options: ConsumeOptions = {},
) {
	return consumeWithLimit(
		userId,
		feature,
		{
			period: "week",
			max: FREE_WEEKLY_PRACTICE_SESSIONS,
			features: PRACTICE_SESSION_FEATURES,
		},
		options,
	);
}

/** Atomically reserves a daily new-lesson start; reopening a lesson started today is free. */
export function consumeLessonStart(
	userId: string,
	lessonId: string,
	metadata?: Record<string, unknown> | null,
) {
	return consumeWithLimit(
		userId,
		"lesson_start",
		{ period: "day", max: FREE_DAILY_NEW_LESSON_STARTS },
		{ resourceId: lessonId, metadata, freeIfResourceUsedToday: true },
	);
}

export function consumeVocabularyAdd(
	userId: string,
	options: ConsumeOptions = {},
) {
	return consumeWithLimit(
		userId,
		"vocabulary_add",
		{ period: "day", max: FREE_DAILY_VOCAB_ADDS_LIMIT },
		options,
	);
}

export function consumeVocabularyReview(
	userId: string,
	options: ConsumeOptions = {},
	onRecord?: (tx: DbExecutor) => Promise<void>,
) {
	return consumeWithLimit(
		userId,
		"vocabulary_review",
		{ period: "day", max: FREE_DAILY_VOCAB_REVIEW_LIMIT },
		options,
		onRecord,
	);
}

export async function getReportAccessSummary(
	userId: string,
): Promise<ReportAccessSummary> {
	const subscription = await getSubscriptionSummaryForUser(userId);

	if (subscription.isPro) {
		return {
			locked: false,
			preview: false,
			upgradeReason: null,
		};
	}

	return {
		locked: true,
		preview: true,
		upgradeReason: "pro_required_for_full_report",
	};
}
