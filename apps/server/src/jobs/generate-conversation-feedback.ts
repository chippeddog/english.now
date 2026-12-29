import type { ConnectionOptions, PgBoss } from "pg-boss";
import { generateConversationFeedback } from "../services/generate-conversation-feedback";
import {
	processTracedJob,
	sendTracedJob,
	type TracedQueuePayload,
} from "../utils/sentry-queue";

const QUEUE_NAME = "generate-conversation-feedback";

export interface GenerateConversationFeedbackJobData {
	sessionId: string;
	userId: string;
}

export async function registerGenerateConversationFeedbackWorker(boss: PgBoss) {
	await boss.createQueue(QUEUE_NAME, {
		retryLimit: 2,
		retryDelay: 10,
		retryBackoff: true,
		expireInSeconds: 5 * 60,
	});

	boss.work<TracedQueuePayload<GenerateConversationFeedbackJobData>>(
		QUEUE_NAME,
		{ includeMetadata: true, localConcurrency: 2 },
		async (jobs) => {
			for (const job of jobs) {
				await processTracedJob(QUEUE_NAME, job, async (job) => {
					console.log(
						`[${QUEUE_NAME}] processing job ${job.id} for session ${job.data.sessionId}`,
					);

					const result = await generateConversationFeedback(
						job.data.sessionId,
						job.data.userId,
						job.retryCount >= job.retryLimit,
					);

					console.log(`[${QUEUE_NAME}] done — sessionId=${result.sessionId}`);
				});
			}
		},
	);
}

export async function enqueueGenerateConversationFeedback(
	boss: PgBoss,
	data: GenerateConversationFeedbackJobData,
	connection?: ConnectionOptions,
) {
	const jobId = await sendTracedJob(boss, QUEUE_NAME, data, {
		...connection,
		singletonKey: data.sessionId,
		retryLimit: 2,
		retryDelay: 10,
		expireInSeconds: 5 * 60,
	});

	console.log(
		`[${QUEUE_NAME}] enqueued job ${jobId} for session ${data.sessionId}`,
	);
	return jobId;
}
