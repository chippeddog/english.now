import {
	synthesizeTutorSpeech,
	transcribeAudio,
} from "@english.now/api/lib/speech";
import {
	countLearnerReplies,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { tooShortReport } from "@english.now/api/services/conversation-report";
import { REVIEW_TIMEOUT_MS } from "@english.now/api/services/conversation-review";
import {
	type DbExecutor,
	withAdvisoryLock,
} from "@english.now/api/services/feature-usage";
import { recordActivity } from "@english.now/api/services/record-activity";
import { vocabularyText } from "@english.now/api/services/vocabulary-catalog";
import { auth } from "@english.now/auth";
import {
	and,
	type ConversationReviewStatus,
	conversationFeedback,
	conversationMessage,
	conversationSession,
	db,
	eq,
	inArray,
	isNull,
	lt,
	or,
	sql,
} from "@english.now/db";
import { ne, notExists } from "drizzle-orm";
import type { Context, Next } from "hono";
import { Hono } from "hono";
import { z } from "zod";
import { audioBodyLimit, jsonBodyLimit } from "@/middleware/body-limit";
import { rateLimit } from "@/middleware/rate-limit";
import {
	enqueueAddConversationVocabulary,
	enqueueGenerateConversationFeedback,
} from "../jobs";
import { getQueue, queueWith } from "../utils/queue";

type Variables = {
	session: Awaited<ReturnType<typeof auth.api.getSession>>;
};

const conversation = new Hono<{ Variables: Variables }>();

// Schema for TTS request
const speakSchema = z.object({
	text: z.string().min(1).max(5000),
	tutorId: z.string().max(64).optional(),
});

const enqueueConversationVocabularySchema = z.object({
	sessionId: z.string(),
	text: vocabularyText,
});

function normalizeAudioMimeType(mimeType?: string) {
	const normalized = mimeType?.split(";")[0]?.trim().toLowerCase();

	switch (normalized) {
		case "audio/mp4":
		case "audio/m4a":
		case "audio/x-m4a":
		case "video/mp4":
			return "audio/mp4";
		case "audio/webm":
		case "video/webm":
			return "audio/webm";
		case "audio/ogg":
			return "audio/ogg";
		case "audio/wav":
		case "audio/wave":
		case "audio/x-wav":
			return "audio/wav";
		case "audio/mpeg":
		case "audio/mp3":
			return "audio/mpeg";
		case "audio/aac":
			return "audio/aac";
		default:
			return undefined;
	}
}

function inferAudioMimeType(audioBuffer: Buffer, mimeType?: string) {
	const normalizedMimeType = normalizeAudioMimeType(mimeType);
	if (normalizedMimeType) return normalizedMimeType;

	if (
		audioBuffer.length >= 12 &&
		audioBuffer.toString("ascii", 4, 8) === "ftyp"
	) {
		return "audio/mp4";
	}

	if (
		audioBuffer.length >= 4 &&
		audioBuffer[0] === 0x1a &&
		audioBuffer[1] === 0x45 &&
		audioBuffer[2] === 0xdf &&
		audioBuffer[3] === 0xa3
	) {
		return "audio/webm";
	}

	if (
		audioBuffer.length >= 12 &&
		audioBuffer.toString("ascii", 0, 4) === "RIFF" &&
		audioBuffer.toString("ascii", 8, 12) === "WAVE"
	) {
		return "audio/wav";
	}

	if (
		audioBuffer.length >= 4 &&
		audioBuffer.toString("ascii", 0, 4) === "OggS"
	) {
		return "audio/ogg";
	}

	if (
		audioBuffer.length >= 3 &&
		audioBuffer.toString("ascii", 0, 3) === "ID3"
	) {
		return "audio/mpeg";
	}

	return "audio/webm";
}

async function parseTranscribeRequest(c: Context<{ Variables: Variables }>) {
	const formData = await c.req.formData();
	const sessionId = z.string().min(1).parse(formData.get("sessionId"));
	const audioEntry = formData.get("audio");

	if (!audioEntry || typeof audioEntry === "string") {
		throw new Error("Missing audio file");
	}

	const requestedMimeType = formData.get("mimeType");
	const audioBuffer = Buffer.from(await audioEntry.arrayBuffer());
	const mimeType = inferAudioMimeType(
		audioBuffer,
		typeof requestedMimeType === "string" && requestedMimeType
			? requestedMimeType
			: audioEntry.type,
	);

	return { audioBuffer, sessionId, mimeType };
}

// Middleware to check auth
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

// Replay for messages without saved audio, such as those in older sessions.
// Live turns replay their saved audio directly.
conversation.post(
	"/speak",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 20, windowMs: 60_000 }),
	async (c) => {
		const parsed = speakSchema.safeParse(await c.req.json().catch(() => null));
		if (!parsed.success) return c.json({ error: "Invalid request" }, 400);
		const { text, tutorId } = parsed.data;

		try {
			const audio = await synthesizeTutorSpeech(
				text,
				getCallTutor(tutorId).voice,
			);

			if (!audio) {
				return c.json({ error: "Failed to generate speech" }, 500);
			}

			if (c.req.header("accept") === "audio/mpeg") {
				return c.body(new Uint8Array(audio), 200, {
					"Content-Type": "audio/mpeg",
				});
			}
			return c.json({
				audio: audio.toString("base64"),
				contentType: "audio/mp3",
			});
		} catch (error) {
			console.error("TTS error:", error);
			return c.json({ error: "Failed to generate speech" }, 500);
		}
	},
);

// A private spoken question never enters Gemini or the practice transcript.
conversation.post(
	"/transcribe",
	audioBodyLimit,
	requireAuth,
	rateLimit({ max: 30, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		try {
			const { audioBuffer, sessionId, mimeType } =
				await parseTranscribeRequest(c);

			const [ownedSession] = await db
				.select({
					userId: conversationSession.userId,
					status: conversationSession.status,
					deletedAt: conversationSession.deletedAt,
				})
				.from(conversationSession)
				.where(eq(conversationSession.id, sessionId))
				.limit(1);

			if (
				!ownedSession ||
				ownedSession.deletedAt ||
				ownedSession.userId !== session.user.id
			) {
				return c.json({ error: "Session not found" }, 404);
			}

			if (ownedSession.status !== "active")
				return c.json({ error: "SESSION_ENDED" }, 409);
			const transcript = await transcribeAudio(audioBuffer, mimeType);
			return c.json({ transcript });
		} catch (error) {
			console.error("Transcription error:", error);
			return c.json({ error: "Failed to transcribe audio" }, 500);
		}
	},
);

conversation.post(
	"/vocabulary",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 20, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const body = await c.req.json();
		const input = enqueueConversationVocabularySchema.parse(body);

		const [sessionData] = await db
			.select({
				id: conversationSession.id,
				userId: conversationSession.userId,
				deletedAt: conversationSession.deletedAt,
			})
			.from(conversationSession)
			.where(eq(conversationSession.id, input.sessionId))
			.limit(1);

		if (
			!sessionData ||
			sessionData.deletedAt ||
			sessionData.userId !== session.user.id
		) {
			return c.json({ error: "Session not found" }, 404);
		}

		const boss = getQueue();
		const jobId = await enqueueAddConversationVocabulary(boss, {
			sessionId: input.sessionId,
			userId: session.user.id,
			text: input.text,
		});

		return c.json(
			{
				status: "queued",
				jobId,
			},
			202,
		);
	},
);

// Keep active practice time across a pause or reload without counting the time away.
const progressSchema = z.object({
	sessionId: z.string().min(1),
	durationSeconds: z.number().int().min(0).max(14400),
});

conversation.post(
	"/progress",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 30, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) return c.json({ error: "Unauthorized" }, 401);
		const input = progressSchema.safeParse(
			await c.req.json().catch(() => null),
		);
		if (!input.success) return c.json({ error: "Invalid request" }, 400);
		const { sessionId, durationSeconds } = input.data;
		const [updated] = await db
			.update(conversationSession)
			.set({
				durationSeconds: sql`greatest(${conversationSession.durationSeconds}, ${durationSeconds})`,
			})
			.where(
				and(
					eq(conversationSession.userId, session.user.id),
					eq(conversationSession.id, sessionId),
					eq(conversationSession.status, "active"),
					isNull(conversationSession.deletedAt),
				),
			)
			.returning({ id: conversationSession.id });
		return updated
			? c.body(null, 204)
			: c.json({ error: "Active session not found" }, 404);
	},
);

/** Commit the job with the session, so a report never waits for a lost job. */
async function queueReview(tx: DbExecutor, sessionId: string, userId: string) {
	const jobId = await enqueueGenerateConversationFeedback(
		getQueue(),
		{ sessionId, userId },
		queueWith(tx),
	);
	if (!jobId) throw new Error("The report job was not queued");
}

conversation.post(
	"/review/retry",
	jsonBodyLimit,
	requireAuth,
	rateLimit({ max: 3, windowMs: 60_000 }),
	async (c) => {
		const session = c.get("session");
		if (!session) return c.json({ error: "Unauthorized" }, 401);
		const input = progressSchema
			.pick({ sessionId: true })
			.safeParse(await c.req.json().catch(() => null));
		if (!input.success) return c.json({ error: "Invalid request" }, 400);
		const { sessionId } = input.data;
		const userId = session.user.id;
		try {
			const claimed = await db.transaction(async (tx) => {
				const [session] = await tx
					.update(conversationSession)
					.set({ reviewStatus: "processing", updatedAt: new Date() })
					.where(
						and(
							eq(conversationSession.id, sessionId),
							eq(conversationSession.userId, userId),
							eq(conversationSession.status, "completed"),
							or(
								eq(conversationSession.reviewStatus, "failed"),
								and(
									eq(conversationSession.reviewStatus, "processing"),
									lt(
										conversationSession.updatedAt,
										new Date(Date.now() - REVIEW_TIMEOUT_MS),
									),
								),
								and(
									isNull(conversationSession.review),
									inArray(conversationSession.reviewStatus, [
										"pending",
										"completed",
									]),
									notExists(
										tx
											.select({ id: conversationFeedback.id })
											.from(conversationFeedback)
											.where(
												and(
													eq(conversationFeedback.sessionId, sessionId),
													ne(conversationFeedback.status, "failed"),
												),
											),
									),
								),
							),
							isNull(conversationSession.deletedAt),
						),
					)
					.returning({ id: conversationSession.id });
				if (session) await queueReview(tx, sessionId, userId);
				return session;
			});
			if (!claimed) return c.json({ error: "No failed report to retry" }, 409);
		} catch (error) {
			console.error("[conversation] Failed to queue review", error);
			return c.json({ error: "Report unavailable" }, 503);
		}
		return c.json({ status: "processing" });
	},
);

// Finish a conversation session and enqueue feedback generation
conversation.post("/finish", jsonBodyLimit, requireAuth, async (c) => {
	const session = c.get("session");
	if (!session) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const input = progressSchema
		.partial({ durationSeconds: true })
		.safeParse(await c.req.json().catch(() => null));
	if (!input.success) return c.json({ error: "Invalid request" }, 400);
	const { sessionId, durationSeconds } = input.data;
	const userId = session.user.id;

	const result = await withAdvisoryLock(
		`conversation-replies:${sessionId}`,
		async (tx) => {
			const [current] = await tx
				.select()
				.from(conversationSession)
				.where(
					and(
						eq(conversationSession.id, sessionId),
						eq(conversationSession.userId, userId),
						isNull(conversationSession.deletedAt),
					),
				);
			if (!current) return null;
			if (current.status !== "active") {
				return {
					finished: false,
					status: current.reviewStatus,
					canGenerateFeedback:
						current.review?.availability !== "not_enough_messages",
				};
			}
			const turns = await tx
				.select({
					id: conversationMessage.id,
					metadata: conversationMessage.metadata,
				})
				.from(conversationMessage)
				.where(
					and(
						eq(conversationMessage.sessionId, sessionId),
						eq(conversationMessage.role, "user"),
					),
				);
			const now = new Date();
			const elapsed = Math.max(
				current.durationSeconds ?? 0,
				durationSeconds ?? 0,
			);
			const userMessageCount = countLearnerReplies(turns);
			const canGenerateFeedback = userMessageCount >= 3;
			let status: ConversationReviewStatus = "completed";
			if (canGenerateFeedback) {
				try {
					// A savepoint, so a queue problem can't undo the finished session.
					await tx.transaction((savepoint) =>
						queueReview(savepoint, sessionId, userId),
					);
					status = "processing";
				} catch (error) {
					console.error("[conversation] Failed to queue review", error);
					status = "failed";
				}
			}
			await tx
				.update(conversationSession)
				.set({
					status: "completed",
					durationSeconds: elapsed,
					reviewStatus: status,
					updatedAt: now,
					reviewGeneratedAt: canGenerateFeedback ? null : now,
					review: canGenerateFeedback ? null : tooShortReport(),
				})
				.where(eq(conversationSession.id, sessionId));
			return {
				finished: true,
				status,
				canGenerateFeedback,
				userMessageCount,
				elapsed,
			};
		},
	);
	if (!result) return c.json({ error: "Session not found" }, 404);
	if (result.finished && result.userMessageCount)
		recordActivity(userId, "conversation", result.elapsed).catch(console.error);
	return c.json(result);
});

export default conversation;
