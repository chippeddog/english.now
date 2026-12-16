import {
	conversationMessage,
	conversationReviewAttempt,
	conversationSession,
	conversationSuggestion,
	db,
	userProfile,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { generateText, Output } from "ai";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { openai } from "../ai/providers";
import { buildAiTelemetry } from "../ai/telemetry";
import { protectedProcedure, rateLimitedProcedure, router } from "../index";
import { getDayKey } from "../lib/timezone";
import {
	buildConversationHintSystemPrompt,
	buildConversationTranslationSystemPrompt,
	conversationHintModel,
	conversationHintPromptKey,
	conversationHintPromptVersion,
	conversationHintSchema,
	conversationHintTemperature,
	conversationTranslationModel,
	conversationTranslationPromptKey,
	conversationTranslationPromptVersion,
	conversationTranslationTemperature,
} from "../prompts/conversation";
import {
	buildTutorQuestionPrompt,
	tutorAnswerSchema,
	tutorQuestionSchema,
} from "../prompts/conversation/ask";
import { getTutorSessionSettings } from "../services/call-tutors";
import { getConversationSessionMeta } from "../services/conversation-mode";
import { getConversationReviewData } from "../services/conversation-review";
import {
	countExpectedAssistantReplies,
	getConversationReplyAccessSummary,
} from "../services/feature-gating";
import { generateSuggestions } from "../services/generate-suggestions";
import {
	startTutorSchema,
	startTutorSession,
} from "../services/start-tutor-session";

const LANGUAGE_NAMES: Record<string, string> = {
	uk: "Ukrainian",
	en: "English",
	fr: "French",
	es: "Spanish",
	de: "German",
	pt: "Portuguese",
	it: "Italian",
	pl: "Polish",
	ja: "Japanese",
	ko: "Korean",
	zh: "Chinese",
	ar: "Arabic",
	hi: "Hindi",
	tr: "Turkish",
};

function getLanguageName(language: string | null | undefined): string {
	if (!language) return "Spanish";
	return LANGUAGE_NAMES[language.toLowerCase()] ?? language;
}

export const conversationRouter = router({
	getSuggestions: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;

		const profile = await db
			.select()
			.from(userProfile)
			.where(eq(userProfile.userId, userId))
			.limit(1);

		const userTz = profile[0]?.timezone || "UTC";

		// Check for existing suggestions
		const existing = await db
			.select()
			.from(conversationSuggestion)
			.where(eq(conversationSuggestion.userId, userId))
			.limit(1);

		if (existing[0]) {
			// Check if suggestions are still fresh (generated today in user's timezone)
			const todayInUserTz = getDayKey(new Date(), userTz);
			const generatedDateInUserTz = getDayKey(existing[0].generatedAt, userTz);

			if (todayInUserTz === generatedDateInUserTz) {
				return {
					topics: existing[0].topics,
					roleplays: existing[0].roleplays,
					generatedAt: existing[0].generatedAt,
					isStale: false,
				};
			}
		}

		// Suggestions are stale or don't exist — return stale data + flag to regenerate
		return {
			topics: existing[0]?.topics ?? null,
			roleplays: existing[0]?.roleplays ?? null,
			generatedAt: existing[0]?.generatedAt ?? null,
			isStale: true,
		};
	}),

	// Regenerate personalized suggestions (called when stale)
	regenerateSuggestions: rateLimitedProcedure(3, 60_000).mutation(
		async ({ ctx }) => {
			const userId = ctx.session.user.id;

			const profile = await db
				.select()
				.from(userProfile)
				.where(eq(userProfile.userId, userId))
				.limit(1);

			const suggestions = await generateSuggestions({
				level: profile[0]?.level ?? null,
				interests: profile[0]?.interests ?? null,
				focusAreas: profile[0]?.focusAreas ?? null,
				goal: profile[0]?.goal ?? null,
				nativeLanguage: profile[0]?.nativeLanguage ?? null,
			});

			// Upsert: delete existing then insert new
			const existing = await db
				.select()
				.from(conversationSuggestion)
				.where(eq(conversationSuggestion.userId, userId))
				.limit(1);

			if (existing[0]) {
				await db
					.update(conversationSuggestion)
					.set({
						topics: suggestions.topics,
						roleplays: suggestions.roleplays,
						generatedAt: new Date(),
					})
					.where(eq(conversationSuggestion.userId, userId));
			} else {
				await db.insert(conversationSuggestion).values({
					id: crypto.randomUUID(),
					userId,
					topics: suggestions.topics,
					roleplays: suggestions.roleplays,
					generatedAt: new Date(),
				});
			}

			return {
				topics: suggestions.topics,
				roleplays: suggestions.roleplays,
				generatedAt: new Date(),
				isStale: false,
			};
		},
	),

	start: protectedProcedure
		.input(startTutorSchema)
		.mutation(({ ctx, input }) =>
			startTutorSession(ctx.session.user.id, input),
		),

	// Get session details with messages
	getSession: protectedProcedure
		.input(z.object({ sessionId: z.string() }))
		.query(async ({ ctx, input }) => {
			const session = await db
				.select()
				.from(conversationSession)
				.where(eq(conversationSession.id, input.sessionId))
				.limit(1);

			if (
				!session[0] ||
				session[0].deletedAt ||
				session[0].userId !== ctx.session.user.id
			) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Session not found",
				});
			}

			const messages = await db
				.select()
				.from(conversationMessage)
				.where(eq(conversationMessage.sessionId, input.sessionId))
				.orderBy(conversationMessage.createdAt);
			const assistantReplies = countExpectedAssistantReplies(
				messages
					.filter((message) => message.channel === "messages")
					.map((message) => message.role),
			);
			const replyAccess = await getConversationReplyAccessSummary(
				ctx.session.user.id,
				assistantReplies,
			);

			return {
				session: {
					...session[0],
					tutorId: getTutorSessionSettings(session[0]).tutor.id,
					review: null, // Review access and previews are handled by getReview.
				},
				messages,
				replyAccess,
			};
		}),

	getReview: protectedProcedure
		.input(z.object({ sessionId: z.string() }))
		.query(async ({ ctx, input }) => {
			return getConversationReviewData({
				sessionId: input.sessionId,
				userId: ctx.session.user.id,
			});
		}),

	saveReviewTaskResult: protectedProcedure
		.input(
			z.object({
				sessionId: z.string(),
				taskId: z.string(),
				problemId: z.string(),
				type: z.enum(["grammar", "vocabulary", "pronunciation"]),
				status: z.enum(["practiced", "completed", "skipped"]),
				result: z.record(z.string(), z.unknown()).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const reviewData = await getConversationReviewData({
				sessionId: input.sessionId,
				userId: ctx.session.user.id,
			});

			const task = reviewData.review?.tasks.find(
				(item) =>
					item.id === input.taskId &&
					item.problemId === input.problemId &&
					item.type === input.type,
			);

			if (!task) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Review task not found",
				});
			}

			const now = new Date();
			await db
				.insert(conversationReviewAttempt)
				.values({
					id: crypto.randomUUID(),
					sessionId: input.sessionId,
					userId: ctx.session.user.id,
					taskId: input.taskId,
					problemId: input.problemId,
					type: input.type,
					status: input.status,
					result: input.result ?? null,
					createdAt: now,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: [
						conversationReviewAttempt.sessionId,
						conversationReviewAttempt.userId,
						conversationReviewAttempt.taskId,
					],
					set: {
						problemId: input.problemId,
						type: input.type,
						status: input.status,
						result: input.result ?? null,
						updatedAt: now,
					},
				});

			return getConversationReviewData({
				sessionId: input.sessionId,
				userId: ctx.session.user.id,
			});
		}),

	translate: rateLimitedProcedure(5, 60_000)
		.input(z.object({ text: z.string().min(1).max(5000) }))
		.mutation(async ({ ctx, input }) => {
			const profile = await db
				.select()
				.from(userProfile)
				.where(eq(userProfile.userId, ctx.session.user.id))
				.limit(1);

			const nativeLanguage = getLanguageName(profile[0]?.nativeLanguage);

			const { output } = await generateText({
				model: openai(conversationTranslationModel),
				output: Output.text(),
				system: buildConversationTranslationSystemPrompt(nativeLanguage),
				prompt: input.text,
				temperature: conversationTranslationTemperature,
				experimental_telemetry: buildAiTelemetry({
					functionId: conversationTranslationPromptKey,
					metadata: {
						feature: "conversation",
						userAction: "translate_message",
						promptKey: conversationTranslationPromptKey,
						promptVersion: conversationTranslationPromptVersion,
						model: conversationTranslationModel,
						userId: ctx.session.user.id,
						targetLanguage: nativeLanguage,
						textLength: input.text.length,
					},
				}),
			});

			if (!output) {
				throw new Error("Failed to generate translation");
			}

			return { translation: output };
		}),

	// Coaching is read-only. A question is never a practice turn or a review input.
	ask: rateLimitedProcedure(10, 60_000)
		.input(tutorQuestionSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			const [owned] = await db
				.select({
					session: conversationSession,
					language: userProfile.nativeLanguage,
				})
				.from(conversationSession)
				.leftJoin(
					userProfile,
					eq(userProfile.userId, conversationSession.userId),
				)
				.where(
					and(
						eq(conversationSession.id, input.sessionId),
						eq(conversationSession.userId, userId),
						isNull(conversationSession.deletedAt),
					),
				);
			if (!owned) throw new TRPCError({ code: "NOT_FOUND" });
			if (owned.session.status !== "active")
				throw new TRPCError({ code: "CONFLICT", message: "SESSION_ENDED" });

			const recent = await db
				.select({
					role: conversationMessage.role,
					content: conversationMessage.content,
				})
				.from(conversationMessage)
				.where(eq(conversationMessage.sessionId, input.sessionId))
				.orderBy(desc(conversationMessage.createdAt))
				.limit(8);
			const { output } = await generateText({
				model: openai(conversationHintModel),
				output: Output.object({ schema: tutorAnswerSchema }),
				...buildTutorQuestionPrompt({
					question: input.question,
					nativeLanguage: LANGUAGE_NAMES[owned.language?.toLowerCase() ?? ""],
					level: owned.session.level,
					meta: getConversationSessionMeta(owned.session),
					history: recent.reverse(),
				}),
				maxOutputTokens: 420,
				temperature: 0.3,
				abortSignal: AbortSignal.timeout(20_000),
				experimental_telemetry: {
					...buildAiTelemetry({ functionId: "conversation-ask" }),
					recordInputs: false,
					recordOutputs: false,
				},
			});
			return output;
		}),

	hint: rateLimitedProcedure(10, 60_000)
		.input(z.object({ sessionId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			const session = await db
				.select()
				.from(conversationSession)
				.where(eq(conversationSession.id, input.sessionId))
				.limit(1);

			if (
				!session[0] ||
				session[0].deletedAt ||
				session[0].userId !== ctx.session.user.id
			) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Session not found",
				});
			}

			const profile = await db
				.select()
				.from(userProfile)
				.where(eq(userProfile.userId, ctx.session.user.id))
				.limit(1);

			const nativeLanguage = getLanguageName(profile[0]?.nativeLanguage);
			const level = session[0].level ?? "beginner";
			const sessionMeta = getConversationSessionMeta(session[0]);

			const history = await db
				.select()
				.from(conversationMessage)
				.where(eq(conversationMessage.sessionId, input.sessionId))
				.orderBy(conversationMessage.createdAt);

			const conversationHistory = history
				.map(
					(message) =>
						`${message.role === "user" ? "User" : "Assistant"}: ${message.content}`,
				)
				.join("\n");

			const systemPrompt = buildConversationHintSystemPrompt({
				meta: sessionMeta,
				level,
				nativeLanguage,
			});

			const { output } = await generateText({
				model: openai(conversationHintModel),
				output: Output.object({ schema: conversationHintSchema }),
				system: systemPrompt,
				prompt: conversationHistory,
				temperature: conversationHintTemperature,
				experimental_telemetry: buildAiTelemetry({
					functionId: conversationHintPromptKey,
					metadata: {
						feature: "conversation",
						userAction: "generate_hint",
						promptKey: conversationHintPromptKey,
						promptVersion: conversationHintPromptVersion,
						model: conversationHintModel,
						userId: ctx.session.user.id,
						sessionId: input.sessionId,
						level,
						nativeLanguage,
						mode: sessionMeta.mode,
						messageCount: history.length,
					},
				}),
			});

			if (!output) {
				throw new Error("Failed to generate hint");
			}

			return {
				suggestion: output,
			};
		}),
});
