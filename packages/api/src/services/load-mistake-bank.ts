import {
	and,
	bankProgress,
	type ConversationReviewProblem,
	conversationSession,
	db,
	desc,
	eq,
	isNull,
	or,
	sql,
} from "@english.now/db";
import { previewProblems } from "./conversation-review";
import { getReportAccessSummary } from "./feature-gating";
import { getUserDayContext, getWeekDayKeys } from "./feature-usage";
import { buildMistakeBank } from "./mistake-bank";

export async function loadBank(
	userId: string,
	source?: { sessionId: string; key?: string },
	limit?: number,
) {
	const query = db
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
		})
		.from(conversationSession)
		.where(
			and(
				eq(conversationSession.userId, userId),
				eq(conversationSession.status, "completed"),
				source ? eq(conversationSession.id, source.sessionId) : undefined,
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
	const [reports, progress, access, day] = await Promise.all([
		limit ? query.limit(limit) : query,
		db
			.select()
			.from(bankProgress)
			.where(
				and(
					eq(bankProgress.userId, userId),
					source?.key ? eq(bankProgress.itemKey, source.key) : undefined,
				),
			),
		getReportAccessSummary(userId),
		getUserDayContext(userId),
	]);
	const week = getWeekDayKeys(day.dayKey)[0] ?? day.dayKey;
	const visible = reports.flatMap(
		({ problems, status, availability, ...report }) => {
			if (
				status !== "completed" ||
				availability === "not_enough_messages" ||
				!Array.isArray(problems)
			)
				return [];
			const shown = access.locked ? previewProblems(problems) : problems;
			return [
				{ ...report, problems: shown, partial: shown.length < problems.length },
			];
		},
	);
	return {
		bank: buildMistakeBank(visible, progress, week, new Date()),
		processing: reports.some((report) => report.status === "processing"),
		progress,
		week,
	};
}
