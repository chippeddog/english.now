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
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../index";
import { previewProblems } from "../services/conversation-review";
import { getReportAccessSummary } from "../services/feature-gating";
import { getUserDayContext, getWeekDayKeys } from "../services/feature-usage";
import { answerBankItem, buildMistakeBank } from "../services/mistake-bank";

async function loadBank(
	userId: string,
	source?: { sessionId: string; key: string },
) {
	const [reports, progress, access, day] = await Promise.all([
		db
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
			.orderBy(
				desc(conversationSession.createdAt),
				desc(conversationSession.id),
			),
		db
			.select()
			.from(bankProgress)
			.where(
				and(
					eq(bankProgress.userId, userId),
					source ? eq(bankProgress.itemKey, source.key) : undefined,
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

function changed() {
	return new TRPCError({
		code: "CONFLICT",
		message: "Review changed. Refresh your mistake bank.",
	});
}

export const mistakeBankRouter = router({
	summary: protectedProcedure.query(async ({ ctx }) => {
		const { bank, processing } = await loadBank(ctx.session.user.id);
		return {
			processing,
			focus: bank.focus,
			example: bank.patterns[0] ?? null,
			patternsDue: bank.patterns.filter((p) => p.due).length,
			phrasesDue: bank.phrases.filter((p) => p.due).length,
		};
	}),
	get: protectedProcedure.query(async ({ ctx }) => {
		const { bank, processing } = await loadBank(ctx.session.user.id);
		return { ...bank, processing };
	}),
	answer: protectedProcedure
		.input(
			z.object({
				key: z.string().length(64),
				sourceId: z.string().length(64),
				sessionId: z.string().min(1).max(256),
				revision: z.number().int().nonnegative(),
				answer: z.union([
					z.object({
						task: z.enum(["choose", "fill"]),
						text: z.string().trim().min(1).max(5000),
					}),
					z.object({
						task: z.enum(["speak", "recall"]),
						remembered: z.boolean(),
					}),
				]),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			// Only starting a pattern needs the whole history to rank the weekly
			// focus and verify recurrence. Subsequent steps are bound to the
			// source saved by the first answer. Phrases have independent keys.
			const starting = input.answer.task === "choose";
			const { bank, progress, week } = await loadBank(
				userId,
				starting ? undefined : input,
			);
			const item = [...bank.patterns, ...bank.phrases].find(
				(entry) => entry.key === input.key,
			);
			if (
				!item ||
				item.sessionId !== input.sessionId ||
				item.sourceId !== input.sourceId ||
				input.revision !== item.revision
			)
				throw changed();
			const previous = progress.find((row) => row.itemKey === item.key);
			const result = answerBankItem(item, previous, input.answer, new Date());
			if (!result) throw changed();
			const state = {
				...result.state,
				focusWeek: starting
					? bank.focus.includes(item)
						? week
						: null
					: (previous?.focusWeek ?? null),
			};
			// Compare-and-swap keeps a double click, retry or second tab from grading twice.
			const [saved] = await db
				.insert(bankProgress)
				.values({ ...state, userId })
				.onConflictDoUpdate({
					target: [bankProgress.userId, bankProgress.itemKey],
					set: state,
					setWhere: eq(bankProgress.revision, input.revision),
				})
				.returning({ revision: bankProgress.revision });
			if (!saved) throw changed();
			return {
				correct: result.correct,
				finished: result.finished,
				nextReviewAt: state.nextReviewAt,
			};
		}),
});
