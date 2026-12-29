import {
	and,
	type ConversationFeedback,
	type ConversationReview,
	type ConversationReviewProblem,
	type ConversationReviewProblemType,
	type ConversationReviewStatus,
	type ConversationSession,
	conversationFeedback,
	conversationMessage,
	conversationSession,
	db,
	desc,
	eq,
	isNull,
	lt,
	sql,
} from "@english.now/db";
import { FREE_CONVERSATION_PREVIEW_CORRECTIONS } from "@english.now/shared/feature-limit-config";
import { TRPCError } from "@trpc/server";
import { getSessionTutor } from "./call-tutors";
import { getConversationSessionMeta } from "./conversation-mode";
import { getReportAccessSummary } from "./feature-gating";
import { criterionOf } from "./report-criteria";

/**
 * By now every attempt at a report is over: three of up to five minutes each,
 * plus the waits between them. Nothing else would move the session on.
 */
export const REVIEW_TIMEOUT_MS = 20 * 60_000;

/** What the apps receive. `context` holds the tutor's private instructions. */
export function toClientSession(session: ConversationSession) {
	return {
		id: session.id,
		status: session.status,
		title: getConversationSessionMeta(session).title,
		tutorId: getSessionTutor(session).id,
		durationSeconds: session.durationSeconds,
		createdAt: session.createdAt,
	};
}

function toReviewStatus(
	status: string | null | undefined,
): ConversationReviewStatus {
	if (status === "completed") return "completed";
	if (status === "failed") return "failed";
	if (status === "generating") return "processing";
	return "pending";
}

export function buildLegacyConversationReview(
	feedback: ConversationFeedback,
): ConversationReview {
	const allowedTypes = new Set<ConversationReviewProblemType>([
		"grammar",
		"vocabulary",
		"pronunciation",
	]);

	const correctionProblems = (feedback.corrections ?? [])
		.filter(
			(
				item,
			): item is typeof item & {
				type: ConversationReviewProblemType;
			} => allowedTypes.has(item.type as ConversationReviewProblemType),
		)
		.map((item, index) => {
			const type = item.type;
			return {
				id: `legacy-problem-${index + 1}`,
				type,
				title:
					type === "grammar"
						? "Fix this sentence"
						: type === "vocabulary"
							? "Use a stronger phrase"
							: "Practice this pronunciation target",
				sourceText: item.original,
				suggestedText: item.corrected,
				explanation: item.explanation,
				severity: "medium" as const,
				vocabularyItems:
					type === "vocabulary"
						? (feedback.vocabularySuggestions ?? []).slice(0, 2)
						: undefined,
				pronunciationTargets:
					type === "pronunciation"
						? [
								{
									text: item.corrected,
									score: feedback.pronunciationScore ?? 0,
								},
							]
						: undefined,
			} satisfies ConversationReviewProblem;
		});

	const suggestionProblems = (feedback.vocabularySuggestions ?? [])
		.filter(
			(term) =>
				!correctionProblems.some(
					(problem) =>
						problem.type === "vocabulary" &&
						problem.vocabularyItems?.includes(term),
				),
		)
		.slice(0, 2)
		.map((term, index) => {
			const id = `legacy-suggestion-${index + 1}`;
			return {
				id,
				type: "vocabulary" as const,
				title: "Add this useful phrase",
				sourceText: term,
				suggestedText: term,
				explanation:
					"Save this word or phrase so you can reuse it in future sessions.",
				severity: "low" as const,
				vocabularyItems: [term],
			} satisfies ConversationReviewProblem;
		});

	const problems = [...correctionProblems, ...suggestionProblems];

	return {
		availability: "ready",
		overallScore: feedback.overallScore ?? null,
		scores: {
			grammar: feedback.grammarScore ?? null,
			vocabulary: feedback.vocabularyScore ?? null,
			pronunciation: feedback.pronunciationScore ?? null,
		},
		problems,
		stats: { totalProblems: problems.length },
	};
}

export function getResolvedReview(input: {
	session: ConversationSession;
	legacyFeedback: ConversationFeedback | null;
}) {
	const sessionReview = input.session.review as
		| ConversationReview
		| null
		| undefined;
	if (sessionReview) {
		return {
			review: sessionReview,
			reviewStatus: input.session.reviewStatus,
		};
	}

	if (
		input.legacyFeedback &&
		input.session.reviewStatus !== "processing" &&
		input.session.reviewStatus !== "failed"
	) {
		return {
			review: buildLegacyConversationReview(input.legacyFeedback),
			reviewStatus: toReviewStatus(input.legacyFeedback.status),
		};
	}

	// A finished session with neither a stored report nor a running job can
	// be retried. Polling it forever would hide the recovery action.
	const running =
		input.session.reviewStatus === "processing" &&
		Date.now() - input.session.updatedAt.getTime() < REVIEW_TIMEOUT_MS;
	const missing = input.session.status === "completed" && !running;
	return {
		review: null,
		reviewStatus: missing ? ("failed" as const) : input.session.reviewStatus,
	};
}

/** Include an upgrade alongside the highest priority mistake when possible. */
export function previewProblems(
	all: ConversationReviewProblem[],
	maxProblems = FREE_CONVERSATION_PREVIEW_CORRECTIONS,
) {
	const problems = all.slice(0, maxProblems);
	if (
		problems.length > 1 &&
		problems.every((p) => p.feedbackKind === "mistake")
	) {
		const rephrase = all.find((p) => p.feedbackKind === "rephrase");
		if (rephrase) problems[problems.length - 1] = rephrase;
	}
	return problems;
}

/** Scores and measurements stay open. The preview limits the corrections. */
export function limitReviewForPreview(
	review: ConversationReview,
	maxProblems: number,
): ConversationReview {
	const problems = previewProblems(review.problems, maxProblems);
	const shown = new Set(problems.map((problem) => problem.id));
	const sounds = new Set(problems.map((problem) => problem.phoneme));
	const hidden: ConversationReview["stats"]["hidden"] = {};
	for (const problem of review.problems) {
		if (shown.has(problem.id)) continue;
		const criterion = criterionOf(problem);
		hidden[criterion] = (hidden[criterion] ?? 0) + 1;
	}
	if (review.sayMore?.length) hidden.development = review.sayMore.length;

	return {
		...review,
		problems,
		sayMore: undefined,
		speech: review.speech && {
			...review.speech,
			// The example words would give away the sounds in hidden corrections.
			sounds: review.speech.sounds?.map((sound) =>
				sound.status === "solid" || sounds.has(sound.phoneme)
					? sound
					: { ...sound, words: [] },
			),
		},
		stats: { ...review.stats, hidden },
	};
}

/** The report before this one, so the learner can see what moved. */
async function getPreviousScores(session: ConversationSession) {
	// Older reports scored other things, so their numbers don't compare.
	if (session.review?.version !== 2) return null;
	const [previous] = await db
		.select({
			date: conversationSession.createdAt,
			scores: sql<
				ConversationReview["scores"]
			>`${conversationSession.review}->'scores'`,
		})
		.from(conversationSession)
		.where(
			and(
				eq(conversationSession.userId, session.userId),
				eq(conversationSession.reviewStatus, "completed"),
				isNull(conversationSession.deletedAt),
				lt(conversationSession.createdAt, session.createdAt),
				sql`${conversationSession.review}->>'version' = '2'`,
			),
		)
		.orderBy(desc(conversationSession.createdAt))
		.limit(1);
	return previous ?? null;
}

export async function getConversationReviewData(input: {
	sessionId: string;
	userId: string;
}) {
	const [session] = await db
		.select()
		.from(conversationSession)
		.where(eq(conversationSession.id, input.sessionId))
		.limit(1);

	if (!session || session.deletedAt) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Session not found",
		});
	}

	if (session.userId !== input.userId) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Unauthorized",
		});
	}

	const [messages, reportAccess, legacyFeedbackRows, previous] =
		await Promise.all([
			db
				.select()
				.from(conversationMessage)
				.where(eq(conversationMessage.sessionId, input.sessionId))
				.orderBy(conversationMessage.createdAt),
			getReportAccessSummary(input.userId),
			db
				.select()
				.from(conversationFeedback)
				.where(eq(conversationFeedback.sessionId, input.sessionId))
				.limit(1),
			getPreviousScores(session),
		]);

	const { review: fullReview, reviewStatus } = getResolvedReview({
		session,
		legacyFeedback: legacyFeedbackRows[0] ?? null,
	});
	const review =
		fullReview && reportAccess.locked
			? limitReviewForPreview(fullReview, FREE_CONVERSATION_PREVIEW_CORRECTIONS)
			: fullReview;

	return {
		session: toClientSession(session),
		messages,
		review,
		reviewStatus,
		previous,
		reportAccess,
	};
}
