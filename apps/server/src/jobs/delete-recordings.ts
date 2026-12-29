import { getOwnedStorageKey, storage } from "@english.now/api/lib/storage";
import {
	and,
	conversationMessage,
	conversationSession,
	db,
	eq,
	inArray,
	pronunciationAttempt,
	pronunciationSession,
	user,
} from "@english.now/db";
import { gt, isNotNull } from "drizzle-orm";
import type { PgBoss } from "pg-boss";
import {
	processTracedJob,
	sendTracedJob,
	type TracedQueuePayload,
} from "../utils/sentry-queue";

const SESSIONS_JOB = "delete-session-recordings";
const ACCOUNT_JOB = "delete-account-recordings";
const BATCH_SIZE = 50;
// Wait between attempts, so that they can outlast a storage outage.
const QUEUE_OPTIONS = {
	retryLimit: 5,
	retryDelay: 60,
	retryBackoff: true,
	expireInSeconds: 60 * 60,
};

interface DeleteAccountRecordingsJobData {
	userId: string;
}

type RecordingTable = typeof conversationMessage | typeof pronunciationAttempt;
type SessionTable = typeof conversationSession | typeof pronunciationSession;

/** A deleted session keeps its rows, but its recordings are public files. */
async function deleteRecordings(table: RecordingTable, session: SessionTable) {
	let deleted = 0;
	let failed = 0;
	let lastId = "";
	while (true) {
		const rows = await db
			.select({
				id: table.id,
				audioUrl: table.audioUrl,
				userId: session.userId,
			})
			.from(table)
			.innerJoin(session, eq(session.id, table.sessionId))
			.where(
				and(
					isNotNull(session.deletedAt),
					isNotNull(table.audioUrl),
					gt(table.id, lastId),
				),
			)
			.orderBy(table.id)
			.limit(BATCH_SIZE);
		const last = rows.at(-1);
		if (!last) return { deleted, failed };
		lastId = last.id;

		const ids: string[] = [];
		await Promise.all(
			rows.map(async ({ id, audioUrl, userId }) => {
				// Leave files that aren't in this user's folder of our storage.
				const key = audioUrl && getOwnedStorageKey(userId, "audio", audioUrl);
				if (!key) return;
				try {
					await storage.delete("audio", key);
					ids.push(id);
				} catch (error) {
					failed++;
					console.error(`[${SESSIONS_JOB}] could not delete ${id}`, error);
				}
			}),
		);
		if (ids.length)
			await db
				.update(table)
				.set({ audioUrl: null })
				.where(inArray(table.id, ids));
		deleted += ids.length;
	}
}

export async function deleteSessionRecordings() {
	const results = [
		await deleteRecordings(conversationMessage, conversationSession),
		await deleteRecordings(pronunciationAttempt, pronunciationSession),
	];
	const deleted = results.reduce((sum, result) => sum + result.deleted, 0);
	const failed = results.reduce((sum, result) => sum + result.failed, 0);
	console.log(`[${SESSIONS_JOB}] deleted ${deleted} recordings`);
	// The links of failed files are kept, so the next attempt finds them again.
	if (failed) throw new Error(`Could not delete ${failed} recordings`);
}

export async function deleteAccountRecordings(userId: string) {
	const [existing] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);
	// The job is queued before the account goes, and the deletion can still fail.
	if (existing) return;
	await storage.deleteUserFiles("audio", userId);
}

export async function registerDeleteRecordingsWorkers(boss: PgBoss) {
	await boss.createQueue(SESSIONS_JOB, QUEUE_OPTIONS);
	await boss.schedule(SESSIONS_JOB, "0 1 * * *", {});
	boss.work<TracedQueuePayload<Record<string, never>>>(
		SESSIONS_JOB,
		{ includeMetadata: true },
		async (jobs) => {
			for (const job of jobs)
				await processTracedJob(SESSIONS_JOB, job, deleteSessionRecordings);
		},
	);

	await boss.createQueue(ACCOUNT_JOB, QUEUE_OPTIONS);
	boss.work<TracedQueuePayload<DeleteAccountRecordingsJobData>>(
		ACCOUNT_JOB,
		{ includeMetadata: true },
		async (jobs) => {
			for (const job of jobs)
				await processTracedJob(ACCOUNT_JOB, job, ({ data }) =>
					deleteAccountRecordings(data.userId),
				);
		},
	);
}

/** Queue this before deleting the account, so a crash can't lose the files. */
export async function enqueueDeleteAccountRecordings(
	boss: PgBoss,
	data: DeleteAccountRecordingsJobData,
) {
	const jobId = await sendTracedJob(boss, ACCOUNT_JOB, data, {
		// Give the deletion time to finish before checking that it did.
		startAfter: 60,
	});
	if (!jobId) throw new Error("The recordings job was not queued");
}
