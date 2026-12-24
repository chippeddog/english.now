import { sessionReview } from "@english.now/api/ai/providers";
import { profileLevelToCefr } from "@english.now/api/lib/cefr";
import { getOwnedStorageKey, storage } from "@english.now/api/lib/storage";
import { buildSessionReportPrompt } from "@english.now/api/prompts/conversation/review";
import { countLearnerReplies } from "@english.now/api/services/call-tutors";
import { getConversationSessionMeta } from "@english.now/api/services/conversation-mode";
import {
	assembleSessionReport,
	reportTranscript,
	sessionReportSchema,
	tooShortReport,
} from "@english.now/api/services/conversation-report";
import { loadBank } from "@english.now/api/services/load-mistake-bank";
import {
	buildSpeechReport,
	type SpeechSample,
} from "@english.now/api/services/speech-report";
import {
	and,
	type ConversationMessage,
	type ConversationReview,
	conversationMessage,
	conversationSession,
	db,
	eq,
	isNull,
} from "@english.now/db";
import { capabilities } from "@english.now/env/server";
import { generateText, Output } from "ai";
import { assessPronunciation } from "./pronunciation-assessment";

/** The report still works without the bank. It only helps to name repeats. */
async function getKnownPatterns(userId: string) {
	try {
		const { bank } = await loadBank(userId);
		return bank.patterns.slice(0, 20).map(({ name }) => name);
	} catch (error) {
		console.error("[feedback] Could not load the mistake bank", error);
		return [];
	}
}

async function assessVoiceMessages(
	userId: string,
	messages: ConversationMessage[],
) {
	const samples: SpeechSample[] = [];
	if (!capabilities.pronunciationAssessment) return samples;
	// Bound concurrent ffmpeg processes and leave time for the last clips to
	// finish inside the five-minute worker lease.
	const deadline = Date.now() + 150_000;
	for (
		let index = 0;
		index < messages.length && Date.now() < deadline;
		index += 3
	) {
		const batch = await Promise.all(
			messages.slice(index, index + 3).map(async (message) => {
				if (!message.audioUrl) return;
				const key = getOwnedStorageKey(userId, "audio", message.audioUrl);
				if (!key) return;
				try {
					const audio = await storage.get("audio", key);
					if (!audio?.length) return;
					const result = await assessPronunciation(audio, message.content, {
						detailed: true,
					});
					return {
						messageId: message.id,
						referenceText: message.content,
						fluencyScore: result.spokenFluencyScore,
						completenessScore: result.completenessScore,
						prosodyScore: result.prosodyScore,
						words: result.words,
					};
				} catch (error) {
					// A missing clip must not prevent the learner from getting text feedback.
					console.error(
						"[feedback] Could not assess recording",
						message.id,
						error,
					);
				}
			}),
		);
		for (const sample of batch) if (sample) samples.push(sample);
	}
	return samples;
}

export async function generateConversationFeedback(
	sessionId: string,
	userId: string,
	finalAttempt = true,
): Promise<{ sessionId: string }> {
	const ownedSession = and(
		eq(conversationSession.id, sessionId),
		eq(conversationSession.userId, userId),
		eq(conversationSession.status, "completed"),
		isNull(conversationSession.deletedAt),
	);
	const processing = and(
		ownedSession,
		eq(conversationSession.reviewStatus, "processing"),
	);

	try {
		const [session] = await db
			.select()
			.from(conversationSession)
			.where(ownedSession)
			.limit(1);
		if (!session) throw new Error("Session not found or unauthorized");
		if (session.reviewStatus !== "processing") return { sessionId };

		const messages = await db
			.select()
			.from(conversationMessage)
			.where(eq(conversationMessage.sessionId, sessionId))
			.orderBy(conversationMessage.createdAt);
		const replies = messages.filter(
			(m) => m.role === "user" && m.content.trim(),
		);
		let review: ConversationReview;
		if (countLearnerReplies(replies) < 3) {
			review = tooShortReport();
		} else {
			const transcript = reportTranscript(messages);
			const knownPatterns = await getKnownPatterns(userId);
			const [analysis, samples] = await Promise.all([
				generateText({
					...sessionReview,
					output: Output.object({ schema: sessionReportSchema }),
					system: buildSessionReportPrompt(
						session.level,
						getConversationSessionMeta(session),
						knownPatterns,
					),
					prompt: JSON.stringify(
						transcript.map(({ turn, role, content, voice }) => ({
							turn,
							role,
							content,
							voice,
						})),
					),
				}),
				assessVoiceMessages(userId, replies),
			]);
			review = assembleSessionReport(
				transcript,
				analysis.output,
				buildSpeechReport(samples, profileLevelToCefr(session.level)),
			);
		}

		const now = new Date();
		await db
			.update(conversationSession)
			.set({
				reviewStatus: "completed",
				reviewGeneratedAt: now,
				updatedAt: now,
				review,
			})
			.where(processing);
		return { sessionId };
	} catch (error) {
		// pg-boss retries transient failures. Keep polling until the last attempt.
		if (finalAttempt) {
			await db
				.update(conversationSession)
				.set({ reviewStatus: "failed", updatedAt: new Date() })
				.where(processing);
		}
		throw error;
	}
}
