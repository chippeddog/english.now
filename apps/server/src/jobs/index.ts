import type { PgBoss } from "pg-boss";
import { registerAddConversationVocabularyWorker } from "./add-conversation-vocabulary";
import { registerCleanupRateLimitsJob } from "./cleanup-rate-limits";
import { registerGenerateConversationFeedbackWorker } from "./generate-conversation-feedback";
import { registerGeneratePronunciationFeedbackWorker } from "./generate-pronunciation-feedback";
import { registerProcessPronunciationSessionWorker } from "./process-pronunciation-session";

export { enqueueAddConversationVocabulary } from "./add-conversation-vocabulary";
export { enqueueGenerateConversationFeedback } from "./generate-conversation-feedback";
export { enqueueGeneratePronunciationFeedback } from "./generate-pronunciation-feedback";
export { enqueueProcessPronunciationSession } from "./process-pronunciation-session";

export async function registerAllWorkers(boss: PgBoss) {
	await registerAddConversationVocabularyWorker(boss);
	await registerGenerateConversationFeedbackWorker(boss);
	await registerGeneratePronunciationFeedbackWorker(boss);
	await registerProcessPronunciationSessionWorker(boss);
	await registerCleanupRateLimitsJob(boss);
}
