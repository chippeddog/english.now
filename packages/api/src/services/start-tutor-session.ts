import {
	conversationMessage,
	conversationSession,
	conversationSuggestion,
	db,
	eq,
	userProfile,
} from "@english.now/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { buildConversationSessionFromPayload } from "../prompts/conversation";
import {
	CALL_TUTORS,
	DEFAULT_CALL_TUTOR_ID,
	getCallMaxSeconds,
	tutorInstructions,
} from "./call-tutors";
import { consumePracticeSession } from "./feature-gating";
import { releaseFeatureUsage } from "./feature-usage";
import { resolveTutorActivity } from "./tutor-activities";

export const startTutorSchema = z.object({
	tutorId: z.string().min(1).max(40).default(DEFAULT_CALL_TUTOR_ID),
	channel: z.enum(["messages", "live"]).default("messages"),
	scenario: z.string().trim().min(1).max(200),
	scenarioType: z.enum(["topic", "roleplay", "preset", "custom"]),
});

export async function startTutorSession(
	userId: string,
	input: z.infer<typeof startTutorSchema>,
) {
	const tutor = CALL_TUTORS.find((item) => item.id === input.tutorId);
	if (!tutor)
		throw new TRPCError({ code: "NOT_FOUND", message: "Tutor not found" });

	const [[profile], [suggestions]] = await Promise.all([
		db
			.select({ level: userProfile.level })
			.from(userProfile)
			.where(eq(userProfile.userId, userId))
			.limit(1),
		input.scenarioType === "topic" || input.scenarioType === "roleplay"
			? db
					.select()
					.from(conversationSuggestion)
					.where(eq(conversationSuggestion.userId, userId))
					.limit(1)
			: [],
	]);
	const activity = resolveTutorActivity(input, suggestions);
	if (!activity)
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "CONVERSATION_SCENARIO_NOT_FOUND",
		});

	const level = profile?.level ?? "beginner";
	const config = buildConversationSessionFromPayload(activity, level);
	const sessionId = crypto.randomUUID();
	const initialMessage =
		input.channel === "live"
			? null
			: {
					id: crypto.randomUUID(),
					role: "assistant" as const,
					content:
						input.scenarioType === "preset" && input.scenario === "free"
							? tutor.greetingExample
							: (activity.opening ?? config.greeting),
				};
	const { consumed, access } = await consumePracticeSession(
		userId,
		"conversation_session",
		{
			resourceId: sessionId,
			metadata: {
				scenario: activity.scenario,
				mode: config.mode,
				tutorId: tutor.id,
				channel: input.channel,
			},
		},
	);
	if (!consumed) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "FREE_WEEKLY_PRACTICE_LIMIT_REACHED",
			cause: access,
		});
	}
	const maxSeconds = getCallMaxSeconds(access.isPro);
	try {
		await db.transaction(async (tx) => {
			const now = new Date();
			await tx.insert(conversationSession).values({
				id: sessionId,
				userId,
				level,
				tutorId: tutor.id,
				voiceLimitSeconds: maxSeconds,
				createdAt: now,
				updatedAt: now,
				scenario: config.sessionLabel,
				mode: config.mode,
				context: {
					...config.context,
					systemPrompt: `${tutorInstructions(tutor, level)}\n\n${config.context.systemPrompt}`,
				},
			});
			if (initialMessage)
				await tx
					.insert(conversationMessage)
					.values({ sessionId, ...initialMessage, createdAt: now });
		});
	} catch (error) {
		await releaseFeatureUsage({
			userId,
			feature: "conversation_session",
			resourceId: sessionId,
		});
		throw error;
	}
	return {
		sessionId,
		scenario: config.scenario,
		level,
		initialMessage,
		maxSeconds,
	};
}
