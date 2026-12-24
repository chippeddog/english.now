import { bankProgress, db, eq } from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../index";
import { loadBank, withRecordings } from "../services/load-mistake-bank";
import { answerBankItem, bankItemsInReport } from "../services/mistake-bank";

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
			soundsDue: bank.sounds.filter((p) => p.due).length,
		};
	}),
	get: protectedProcedure.query(async ({ ctx }) => {
		const { bank, processing } = await loadBank(ctx.session.user.id);
		return { ...bank, sounds: await withRecordings(bank.sounds), processing };
	}),
	/** What one conversation added to the bank, with its history elsewhere. */
	session: protectedProcedure
		.input(z.object({ sessionId: z.string().min(1).max(256) }))
		.query(async ({ ctx, input }) => {
			const { bank, reports, processing } = await loadBank(ctx.session.user.id);
			const items = bankItemsInReport(
				reports.find(
					(report) =>
						report.sourceType === "conversation" &&
						report.sessionId === input.sessionId,
				) ?? { ...input, date: new Date(), problems: [] },
				bank,
			);
			return {
				...items,
				sounds: await withRecordings(items.sounds),
				processing,
			};
		}),
	answer: protectedProcedure
		.input(
			z.object({
				key: z.string().length(64),
				sourceId: z.string().length(64),
				sourceType: z
					.enum([
						"conversation",
						"grammar",
						"journey",
						"lesson",
						"pronunciation",
					])
					.optional(),
				sessionId: z.string().min(1).max(256),
				revision: z.number().int().nonnegative(),
				answer: z.union([
					z.object({
						task: z.enum(["choose", "fill"]),
						text: z.string().trim().min(1).max(5000),
					}),
					z.object({
						task: z.enum(["speak", "recall", "say"]),
						remembered: z.boolean(),
					}),
				]),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			// Only starting a pattern needs the whole history to rank the weekly
			// focus and verify recurrence. Subsequent steps are bound to the
			// source saved by the first answer. Phrases and sounds have independent keys.
			const starting = input.answer.task === "choose";
			const { bank, progress, week } = await loadBank(
				userId,
				starting ? undefined : input,
			);
			const item = [...bank.patterns, ...bank.phrases, ...bank.sounds].find(
				(entry) => entry.key === input.key,
			);
			if (
				!item ||
				item.sourceType !== (input.sourceType ?? "conversation") ||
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
					? bank.focus.some(({ key }) => key === item.key)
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
