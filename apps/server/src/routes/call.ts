import { createHash } from "node:crypto";
import { storage } from "@english.now/api/lib/storage";
import {
	buildVoiceInstructions,
	CALL_REALTIME_MODEL,
	CALL_TRANSCRIPTION_MODEL,
	getCallMaxSeconds,
	getTutorSessionSettings,
	remainingVoiceSeconds,
	tutorInstructions,
} from "@english.now/api/services/call-tutors";
import { withAdvisoryLock } from "@english.now/api/services/feature-usage";
import { startTutorSession } from "@english.now/api/services/start-tutor-session";
import { getSubscriptionSummaryForUser } from "@english.now/api/services/subscription";
import { auth } from "@english.now/auth";
import {
	and,
	conversationMessage,
	conversationSession,
	db,
	desc,
	eq,
	isNull,
	sql,
} from "@english.now/db";
import { env } from "@english.now/env/server";
import { TRPCError } from "@trpc/server";
import type { Context, Next } from "hono";
import { Hono } from "hono";
import { z } from "zod";
import { audioBodyLimit, jsonBodyLimit } from "@/middleware/body-limit";
import { rateLimit } from "@/middleware/rate-limit";

type Variables = {
	session: Awaited<ReturnType<typeof auth.api.getSession>>;
};

const call = new Hono<{ Variables: Variables }>();

const CLIENT_SECRET_TTL_SECONDS = 120;
const MIN_CONNECT_SECONDS = 5;
const MAX_TURNS_PER_CALL = 400;
const MAX_TURN_AUDIO_BYTES = 2 * 1024 * 1024;
const RESUME_CONTEXT_TURNS = 12;

const startCallSchema = z.object({
	tutorId: z.string().min(1).max(40),
	topic: z.string().trim().min(1).max(120).nullish(),
});

const connectCallSchema = z.object({
	sessionId: z.string().min(1),
	clientControlsReplies: z.boolean().default(false),
});

const turnSchema = z.object({
	sessionId: z.string().min(1),
	role: z.enum(["user", "assistant"]),
	content: z.string().trim().min(1).max(2000),
	itemId: z.string().min(1).max(128).optional(),
	voiceReplyId: z.string().min(1).max(128).optional(),
	startedAt: z.coerce.number().int().positive().optional(),
});

const clientSecretResponseSchema = z.object({
	value: z.string(),
	expires_at: z.number(),
});

const requireAuth = async (
	c: Context<{ Variables: Variables }>,
	next: Next,
) => {
	const session = await auth.api.getSession({
		headers: c.req.raw.headers,
	});

	if (!session) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	c.set("session", session);
	return next();
};

async function getOwnedSession(sessionId: string, userId: string) {
	const [session] = await db
		.select()
		.from(conversationSession)
		.where(
			and(
				eq(conversationSession.id, sessionId),
				eq(conversationSession.userId, userId),
				isNull(conversationSession.deletedAt),
			),
		)
		.limit(1);
	return session;
}

function isWavBuffer(buffer: Buffer) {
	return (
		buffer.length > 44 &&
		buffer.toString("ascii", 0, 4) === "RIFF" &&
		buffer.toString("ascii", 8, 12) === "WAVE"
	);
}

// Compatibility for existing clients. New practice starts through conversation.start.
call.post(
	"/session",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 10, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const parsed = startCallSchema.safeParse(await c.req.json());
		if (!parsed.success) {
			return c.json({ error: "Invalid request" }, 400);
		}

		try {
			const { tutorId, topic } = parsed.data;
			const { sessionId, maxSeconds } = await startTutorSession(
				session.user.id,
				{
					tutorId,
					channel: "live",
					scenarioType: topic ? "custom" : "preset",
					scenario: topic ?? "free",
				},
			);
			return c.json({ sessionId, maxSeconds });
		} catch (error) {
			if (error instanceof TRPCError && error.code === "FORBIDDEN")
				return c.json({ error: error.message }, 403);
			if (error instanceof TRPCError && error.code === "NOT_FOUND")
				return c.json({ error: error.message }, 404);
			throw error;
		}
	},
);

call.post(
	"/connect",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 10, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const parsed = connectCallSchema.safeParse(await c.req.json());
		if (!parsed.success) {
			return c.json({ error: "Invalid request" }, 400);
		}

		const sessionData = await getOwnedSession(
			parsed.data.sessionId,
			session.user.id,
		);
		if (!sessionData) return c.json({ error: "Session not found" }, 404);
		if (sessionData.status !== "active")
			return c.json({ error: "CALL_ENDED" }, 409);

		const settings = getTutorSessionSettings(sessionData);
		const { tutor } = settings;
		const maxSeconds =
			settings.maxSeconds ??
			getCallMaxSeconds(
				(await getSubscriptionSummaryForUser(session.user.id)).isPro,
			);
		if (
			remainingVoiceSeconds(maxSeconds, settings.startedAt, new Date()) <
			MIN_CONNECT_SECONDS
		) {
			return c.json({ error: "CALL_TIME_EXPIRED" }, 409);
		}

		const history = await db
			.select({
				role: conversationMessage.role,
				content: conversationMessage.content,
			})
			.from(conversationMessage)
			.where(eq(conversationMessage.sessionId, sessionData.id))
			.orderBy(desc(conversationMessage.createdAt))
			.limit(RESUME_CONTEXT_TURNS);
		const instructions = buildVoiceInstructions(
			sessionData.context?.systemPrompt ||
				tutorInstructions(tutor, sessionData.level),
			history.reverse(),
		);

		const response = await fetch(
			"https://api.openai.com/v1/realtime/client_secrets",
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${env.OPENAI_API_KEY}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					expires_after: {
						anchor: "created_at",
						seconds: CLIENT_SECRET_TTL_SECONDS,
					},
					session: {
						type: "realtime",
						model: CALL_REALTIME_MODEL,
						instructions,
						max_output_tokens: 400,
						audio: {
							input: {
								noise_reduction: { type: "near_field" },
								transcription: {
									model: CALL_TRANSCRIPTION_MODEL,
									language: "en",
								},
								turn_detection: {
									type: "semantic_vad",
									eagerness: "low",
									// The web room decides when a pause means "I'm done".
									// Keep provider-initiated replies for older clients.
									create_response: !parsed.data.clientControlsReplies,
									interrupt_response: true,
								},
							},
							output: {
								voice: tutor.voice,
								speed: tutor.speed,
							},
						},
					},
				}),
			},
		);

		if (!response.ok) {
			console.error(
				"[call] Failed to create realtime client secret:",
				response.status,
				await response.text(),
			);
			return c.json({ error: "REALTIME_UNAVAILABLE" }, 502);
		}

		const secret = clientSecretResponseSchema.safeParse(await response.json());
		if (!secret.success) {
			console.error("[call] Unexpected client secret response");
			return c.json({ error: "REALTIME_UNAVAILABLE" }, 502);
		}

		// Concurrent reconnects share the first deadline. A failed secret request consumes no voice time.
		const now = new Date();
		const [connected] = await db
			.update(conversationSession)
			.set({
				voiceStartedAt: sql`coalesce(${conversationSession.voiceStartedAt}, ${(settings.startedAt ?? now).toISOString()}::timestamptz)`,
				voiceLimitSeconds: maxSeconds,
				updatedAt: now,
			})
			.where(
				and(
					eq(conversationSession.id, sessionData.id),
					eq(conversationSession.status, "active"),
					isNull(conversationSession.deletedAt),
				),
			)
			.returning({ startedAt: conversationSession.voiceStartedAt });
		if (!connected) return c.json({ error: "CALL_ENDED" }, 409);
		const remainingSeconds = remainingVoiceSeconds(
			maxSeconds,
			connected.startedAt,
			now,
		);
		if (remainingSeconds < MIN_CONNECT_SECONDS)
			return c.json({ error: "CALL_TIME_EXPIRED" }, 409);

		return c.json({
			clientSecret: secret.data.value,
			expiresAt: secret.data.expires_at,
			model: CALL_REALTIME_MODEL,
			tutorId: tutor.id,
			maxSeconds,
			remainingSeconds,
			resumed: history.length > 0,
		});
	},
);

call.post(
	"/turn",
	audioBodyLimit,
	requireAuth,
	rateLimit({ max: 120, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const formData = await c.req.formData();
		const parsed = turnSchema.safeParse({
			sessionId: formData.get("sessionId"),
			role: formData.get("role"),
			itemId: formData.get("itemId") ?? undefined,
			voiceReplyId: formData.get("voiceReplyId") ?? undefined,
			content: formData.get("content"),
			startedAt: formData.get("startedAt") ?? undefined,
		});
		if (!parsed.success) {
			return c.json({ error: "Invalid request" }, 400);
		}

		const input = parsed.data;
		const owned = await getOwnedSession(input.sessionId, session.user.id);
		if (!owned) {
			return c.json({ error: "Session not found" }, 404);
		}

		if (owned.status !== "active") {
			return c.json({ error: "CALL_ENDED" }, 409);
		}

		const { startedAt, maxSeconds } = getTutorSessionSettings(owned);
		const now = new Date();
		// Allow the last transcript and audio upload to arrive just after the timer.
		if (
			!startedAt ||
			!maxSeconds ||
			now.getTime() > startedAt.getTime() + (maxSeconds + 30) * 1000
		) {
			return c.json({ error: "CALL_TIME_EXPIRED" }, 409);
		}
		const sessionStart = owned.createdAt.getTime();
		const createdAt = new Date(
			Math.min(
				now.getTime(),
				Math.max(sessionStart, input.startedAt ?? now.getTime()),
			),
		);

		// A retry of the same realtime item must use the same row and storage key.
		const messageId = input.itemId
			? createHash("sha256")
					.update(JSON.stringify([input.sessionId, input.itemId]))
					.digest("hex")
			: crypto.randomUUID();
		if (input.itemId) {
			const [existing] = await db
				.select({ id: conversationMessage.id })
				.from(conversationMessage)
				.where(
					and(
						eq(conversationMessage.sessionId, input.sessionId),
						eq(conversationMessage.realtimeItemId, input.itemId),
					),
				)
				.limit(1);
			if (existing) return c.json({ id: existing.id });
		}
		let audioUrl: string | undefined;
		const audioEntry = formData.get("audio");

		if (
			input.role === "user" &&
			audioEntry &&
			typeof audioEntry !== "string" &&
			audioEntry.size <= MAX_TURN_AUDIO_BYTES
		) {
			const audioBuffer = Buffer.from(await audioEntry.arrayBuffer());

			if (isWavBuffer(audioBuffer)) {
				try {
					const key = `${session.user.id}/${input.sessionId}/${messageId}.wav`;
					audioUrl = await storage.put("audio", key, audioBuffer, "audio/wav");
				} catch (error) {
					console.error("[call] audio upload error:", error);
				}
			}
		}

		const result = await withAdvisoryLock(
			`conversation-replies:${input.sessionId}`,
			async (tx) => {
				const [active] = await tx
					.select({ id: conversationSession.id })
					.from(conversationSession)
					.where(
						and(
							eq(conversationSession.id, input.sessionId),
							eq(conversationSession.status, "active"),
							isNull(conversationSession.deletedAt),
						),
					);
				if (!active) return "CALL_ENDED";
				const [turnCount] = await tx
					.select({ count: sql<number>`count(*)::int` })
					.from(conversationMessage)
					.where(
						and(
							eq(conversationMessage.sessionId, input.sessionId),
							eq(conversationMessage.channel, "live"),
						),
					);
				if ((turnCount?.count ?? 0) >= MAX_TURNS_PER_CALL)
					return "TURN_LIMIT_REACHED";

				await tx
					.insert(conversationMessage)
					.values({
						id: messageId,
						sessionId: input.sessionId,
						role: input.role,
						channel: "live",
						realtimeItemId: input.itemId,
						content: input.content,
						audioUrl,
						createdAt,
						metadata:
							input.role === "user"
								? { transcribedFrom: "voice", voiceReplyId: input.voiceReplyId }
								: null,
					})
					.onConflictDoNothing({
						target: [
							conversationMessage.sessionId,
							conversationMessage.realtimeItemId,
						],
					});
				await tx
					.update(conversationSession)
					.set({ updatedAt: now })
					.where(eq(conversationSession.id, input.sessionId));
				return null;
			},
		);
		if (result) return c.json({ error: result }, 409);
		return c.json({ id: messageId });
	},
);

export default call;
