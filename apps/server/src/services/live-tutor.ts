import type { IncomingMessage } from "node:http";
import { storage } from "@english.now/api/lib/storage";
import { buildFallbackConversationSystemPrompt } from "@english.now/api/prompts/conversation/system";
import { getSessionTutor } from "@english.now/api/services/call-tutors";
import {
	countExpectedAssistantReplies,
	getConversationReplyAccessSummary,
} from "@english.now/api/services/feature-gating";
import { withAdvisoryLock } from "@english.now/api/services/feature-usage";
import {
	TUTOR_INPUT_RATE,
	TUTOR_OUTPUT_RATE,
} from "@english.now/api/services/tutor-live";
import {
	and,
	conversationMessage,
	conversationSession,
	db,
	eq,
	isNull,
} from "@english.now/db";
import { env } from "@english.now/env/server";
import { desc } from "drizzle-orm";
import type { WebSocket } from "ws";
import { countRequest } from "../middleware/rate-limit";
import {
	connectGemini,
	type LiveContext,
	type LiveTurn,
	serveLiveTutor,
} from "./gemini-live";
import { getWebSocketUser } from "./websocket-session";

const active = new Map<string, WebSocket>();

function wav(chunks: Buffer[], rate: number) {
	const size = chunks.reduce((n, chunk) => n + chunk.length, 0);
	const header = Buffer.alloc(44);
	header.write("RIFF", 0);
	header.writeUInt32LE(size + 36, 4);
	header.write("WAVEfmt ", 8);
	header.writeUInt32LE(16, 16);
	header.writeUInt16LE(1, 20);
	header.writeUInt16LE(1, 22);
	header.writeUInt32LE(rate, 24);
	header.writeUInt32LE(rate * 2, 28);
	header.writeUInt16LE(2, 32);
	header.writeUInt16LE(16, 34);
	header.write("data", 36);
	header.writeUInt32LE(size, 40);
	return Buffer.concat([header, ...chunks]);
}

function activeSession(userId: string, sessionId: string) {
	return and(
		eq(conversationSession.id, sessionId),
		eq(conversationSession.userId, userId),
		eq(conversationSession.status, "active"),
		isNull(conversationSession.deletedAt),
	);
}

async function saveTurn(
	userId: string,
	sessionId: string,
	lastId: string | undefined,
	turn: LiveTurn,
) {
	const user = {
		id: crypto.randomUUID(),
		content: turn.input,
		role: "user" as const,
	};
	const reply = {
		id: crypto.randomUUID(),
		content: turn.output,
		role: "assistant" as const,
	};
	const keys: string[] = [];
	async function upload(id: string, chunks: Buffer[], rate: number) {
		if (!chunks.length) return;
		const key = `${userId}/${sessionId}/${id}.wav`;
		try {
			const url = await storage.put(
				"audio",
				key,
				wav(chunks, rate),
				"audio/wav",
			);
			keys.push(key);
			return url;
		} catch {
			// A storage outage should not lose a completed conversation.
			console.warn("[live-tutor] Audio storage unavailable");
		}
	}
	const [recording, speech] = await Promise.all([
		upload(user.id, turn.recording, TUTOR_INPUT_RATE),
		upload(reply.id, turn.speech, TUTOR_OUTPUT_RATE),
	]);
	const pair = {
		user: turn.input ? { ...user, audioUrl: recording } : undefined,
		reply: { ...reply, audioUrl: speech },
	};
	try {
		await withAdvisoryLock(`conversation-replies:${sessionId}`, async (tx) => {
			// Finish uses this same lock. A competing turn on another server must
			// not spend the final allowance twice or append to stale context.
			const [last] = await tx
				.select({
					id: conversationMessage.id,
					createdAt: conversationMessage.createdAt,
				})
				.from(conversationMessage)
				.where(eq(conversationMessage.sessionId, sessionId))
				.orderBy(desc(conversationMessage.createdAt))
				.limit(1);
			if (last?.id !== lastId) throw new Error("Conversation advanced");
			const now = new Date(
				Math.max(Date.now(), (last?.createdAt.getTime() ?? 0) + 2),
			);
			const [updated] = await tx
				.update(conversationSession)
				.set({ updatedAt: now })
				.where(activeSession(userId, sessionId))
				.returning({ id: conversationSession.id });
			if (!updated) throw new Error("Conversation ended");
			if (pair.user)
				await tx.insert(conversationMessage).values({
					...pair.user,
					sessionId,
					metadata: {
						transcribedFrom: turn.recording.length ? "voice" : "text",
						startedAt: turn.startedAt.toISOString(),
					},
					createdAt: new Date(now.getTime() - 1),
				});
			await tx.insert(conversationMessage).values({
				...pair.reply,
				sessionId,
				metadata: turn.repliedAt && {
					startedAt: turn.repliedAt.toISOString(),
				},
				createdAt: now,
			});
		});
		return pair;
	} catch (error) {
		await Promise.allSettled(keys.map((key) => storage.delete("audio", key)));
		throw error;
	}
}

export function handleLiveTutor(client: WebSocket, request: IncomingMessage) {
	const url = new URL(request.url ?? "/", "http://localhost");
	const sessionId = url.searchParams.get("sessionId");
	const key = env.GEMINI_API_KEY;
	if (!key || !sessionId || sessionId.length > 128) {
		client.on("error", () => client.terminate());
		client.close(4003, "Tutor unavailable");
		return;
	}
	serveLiveTutor(client, {
		handsFree: url.searchParams.get("handsFree") === "1",
		connect: () => connectGemini(key),
		claim() {
			const owner = active.get(sessionId);
			if (owner && owner !== client) return false;
			active.set(sessionId, client);
			return true;
		},
		release() {
			if (active.get(sessionId) === client) active.delete(sessionId);
		},
		async prepare(): Promise<LiveContext | "limit"> {
			const userId = await getWebSocketUser(request);
			if (!userId) throw new Error("Unauthorized");
			// One round trip: this runs again before every reply. Usage and the
			// cursor come from the same read, so saveTurn detects any commit
			// after it.
			const [{ count }, [session], messages] = await Promise.all([
				countRequest(`${userId}:/ws/tutor`, 60_000),
				db
					.select()
					.from(conversationSession)
					.where(activeSession(userId, sessionId))
					.limit(1),
				db
					.select({
						id: conversationMessage.id,
						role: conversationMessage.role,
						content: conversationMessage.content,
						channel: conversationMessage.channel,
					})
					.from(conversationMessage)
					.where(eq(conversationMessage.sessionId, sessionId))
					.orderBy(conversationMessage.createdAt),
			]);
			if (count > 20) throw new Error("Rate limited");
			if (!session) throw new Error("Session unavailable");

			// Legacy calls were metered separately. All new voice and text
			// turns share the same reply allowance as the session loader.
			const access = await getConversationReplyAccessSummary(
				userId,
				countExpectedAssistantReplies(
					messages
						.filter((message) => message.channel === "messages")
						.map((message) => message.role),
				),
			);
			if (access.reachedLimit) return "limit";
			const lastId = messages.at(-1)?.id;
			return {
				prompt:
					session.context?.systemPrompt ||
					buildFallbackConversationSystemPrompt(session.level),
				voice: getSessionTutor(session).voice,
				history: messages.slice(-24),
				save: (turn) => saveTurn(userId, sessionId, lastId, turn),
			};
		},
	});
}
