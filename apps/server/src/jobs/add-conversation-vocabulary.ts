import { addVocabularyItem } from "@english.now/api/services/vocabulary-catalog";
import type { PgBoss } from "pg-boss";
import {
	processTracedJob,
	sendTracedJob,
	type TracedQueuePayload,
} from "../utils/sentry-queue";

const QUEUE_NAME = "add-conversation-vocabulary";

export interface AddConversationVocabularyJobData {
	sessionId: string;
	userId: string;
	text: string;
}

function getSingletonKey(data: AddConversationVocabularyJobData) {
	const normalizedText = data.text.toLowerCase().trim().replace(/\s+/g, " ");
	return `${data.userId}:${normalizedText}`;
}

export async function registerAddConversationVocabularyWorker(boss: PgBoss) {
	await boss.createQueue(QUEUE_NAME, {
		retryLimit: 2,
		retryDelay: 10,
		retryBackoff: true,
		expireInSeconds: 10 * 60,
	});

	boss.work<TracedQueuePayload<AddConversationVocabularyJobData>>(
		QUEUE_NAME,
		{ includeMetadata: true, localConcurrency: 4 },
		async (jobs) => {
			for (const job of jobs) {
				await processTracedJob(QUEUE_NAME, job, async (job) => {
					console.log(
						`[${QUEUE_NAME}] processing job ${job.id} for user ${job.data.userId}`,
					);

					const result = await addVocabularyItem({
						userId: job.data.userId,
						text: job.data.text,
						source: "chat",
					});

					console.log(
						`[${QUEUE_NAME}] ${result.status} "${job.data.text}" for user ${job.data.userId}`,
					);
				});
			}
		},
	);
}

export async function enqueueAddConversationVocabulary(
	boss: PgBoss,
	data: AddConversationVocabularyJobData,
) {
	const jobId = await sendTracedJob(boss, QUEUE_NAME, data, {
		singletonKey: getSingletonKey(data),
		retryLimit: 2,
		retryDelay: 10,
		expireInSeconds: 10 * 60,
	});

	console.log(
		`[${QUEUE_NAME}] enqueued job ${jobId} for user ${data.userId} (${data.text})`,
	);

	return jobId;
}
