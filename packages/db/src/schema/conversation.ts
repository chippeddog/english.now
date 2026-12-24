import {
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	unique,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export type ConversationTopic = {
	id: string;
	name: string;
	icon: string;
	description: string;
};

export type ConversationRoleplay = {
	id: string;
	name: string;
	icon: string;
	description: string;
	aiRole: string;
};

export type ConversationScenarioType = "topic" | "roleplay";

export type ConversationPracticeMode =
	| "general-conversation"
	| "roleplay"
	| "mini-class"
	| "phone-call";

export type ConversationSessionDisplay = {
	title: string;
	subtitle: string;
};

export type ConversationSessionParticipants = {
	aiRole: string;
	userRole?: string | null;
};

export type ConversationGeneralConversationModeConfig = {
	kind: "general-conversation";
	topicId: string;
	suggestedSubtopics?: string[];
};

export type ConversationRoleplayModeConfig = {
	kind: "roleplay";
	scenarioId: string;
	objective: string;
	successCriteria: string[];
	suggestedIntents: string[];
};

export type ConversationMiniClassModeConfig = {
	kind: "mini-class";
	lessonId?: string;
	objective: string;
	steps: string[];
};

export type ConversationPhoneCallModeConfig = {
	kind: "phone-call";
	tutorId: string;
	topic?: string | null;
	maxSeconds: number;
	/** ISO timestamp of the first successful connection; caps reconnects. */
	connectedAt?: string | null;
};

export type ConversationSessionModeConfig =
	| ConversationGeneralConversationModeConfig
	| ConversationRoleplayModeConfig
	| ConversationMiniClassModeConfig
	| ConversationPhoneCallModeConfig;

export type ConversationSessionContext = {
	mode: ConversationPracticeMode;
	display: ConversationSessionDisplay;
	goals: string[];
	participants: ConversationSessionParticipants;
	modeConfig: ConversationSessionModeConfig;
	systemPrompt: string;
	// Legacy fields kept during rollout so older UI/API reads remain valid.
	scenarioDescription?: string;
	scenarioType?: ConversationScenarioType;
	aiRole?: string;
};

export function conversationScenarioTypeToMode(
	scenarioType?: ConversationScenarioType | null,
): ConversationPracticeMode {
	return scenarioType === "roleplay" ? "roleplay" : "general-conversation";
}

export function conversationModeToScenarioType(
	mode?: ConversationPracticeMode | null,
): ConversationScenarioType {
	return mode === "roleplay" ? "roleplay" : "topic";
}

export type ConversationReviewProblemType =
	| "grammar"
	| "vocabulary"
	| "pronunciation";

export type ConversationReviewStatus =
	| "pending"
	| "processing"
	| "completed"
	| "failed";

export type ConversationReviewSeverity = "low" | "medium" | "high";

export type ConversationReviewSkill =
	| "pronunciation"
	| "vocabulary"
	| "grammar"
	| "fluency"
	| "coherence";

/** The part of a skill that a correction belongs to. */
export type ConversationReviewCriterion =
	| "sounds"
	| "vocabularyRange"
	| "vocabularyControl"
	| "grammarAccuracy"
	| "grammarRange"
	| "cohesion"
	| "development";

/** Seconds into a message's own recording. */
export type ConversationReviewAudioSpan = { start: number; end: number };

/** UTF-16 code unit offsets into `conversation_message.content` for transcript highlighting. */
export type ConversationReviewTranscriptSpan = {
	messageId: string;
	start: number;
	end: number;
};

/** Extended pronunciation target (one weak word / sound). */
export type ConversationReviewPronunciationTarget = {
	text: string;
	score: number;
	errorType?: string;
	messageId?: string;
	/** Full learner utterance this word came from (voice assessment reference). */
	sentenceContext?: string;
	/** Human label e.g. "Sound /θ/" */
	soundLabel?: string;
	/** UTF-16 start index inside `text` for UI highlight (weak phoneme). */
	highlightIndex?: number;
	/** Inclusive UTF-16 end index; when set, weak sound may span multiple graphemes. */
	highlightEndIndex?: number;
	/** When bundled with other targets, anchor this word in the transcript. */
	transcriptSpan?: ConversationReviewTranscriptSpan;
	/** Where the word is spoken, so the learner can replay just that moment. */
	audio?: ConversationReviewAudioSpan;
};

export type ConversationReviewTaskStatus =
	| "practiced"
	| "completed"
	| "skipped";

export type ConversationReviewProblem = {
	id: string;
	type: ConversationReviewProblemType;
	/** Word choice can be an actual error or an optional stylistic upgrade. */
	feedbackKind?: "mistake" | "rephrase";
	title: string;
	sourceText: string;
	suggestedText: string;
	explanation: string;
	severity: ConversationReviewSeverity;
	messageId?: string;
	vocabularyItems?: string[];
	pronunciationTargets?: ConversationReviewPronunciationTarget[];
	/** e.g. Grammar → "Articles"; Vocabulary → "Word choice". */
	skillSubtype?: string;
	/** Older reports have no criterion. Their type and feedback kind imply it. */
	criterion?: ConversationReviewCriterion;
	/** CEFR level of a suggested upgrade. */
	level?: string;
	/** Precise highlight range in the transcript when available. */
	transcriptSpan?: ConversationReviewTranscriptSpan;
	/** The sound to practice, by its Azure (SAPI) name such as "th". */
	phoneme?: string;
	/** The sound Azure heard instead, when one stood out. */
	heardAs?: string;
};

/** How reliably the learner produced one sound across the session. */
export type ConversationReviewSound = {
	phoneme: string;
	/** Average accuracy, 0–100. */
	score: number;
	/** Times the sound was heard in words that carry it clearly. */
	count: number;
	status: "solid" | "inconsistent" | "weak" | "unclear";
	words: string[];
};

/** A moment where the learner's flow broke. Offsets point into the message. */
export type ConversationReviewHesitation = {
	kind: "pause" | "filler" | "repeat";
	messageId: string;
	start: number;
	end: number;
	/** Length of a pause. */
	seconds?: number;
};

export type ConversationReviewSpeech = {
	assessedReplies: number;
	fluency: number;
	completeness: number;
	prosody: number;
	clearWords: Array<{ text: string; score: number }>;
	/** Everything below was added with the five-skill report. */
	accuracy?: number;
	pace?: {
		wordsPerMinute: number;
		words: number;
		/** A comfortable range at the learner's level when they spoke. */
		low: number;
		high: number;
	};
	sounds?: ConversationReviewSound[];
	hesitations?: ConversationReviewHesitation[];
};

export type ConversationReview = {
	/** 2 = five skills with criteria. Earlier reports leave this out. */
	version?: 2;
	availability?: "ready" | "not_enough_messages";
	strength?: { messageId: string; quote: string; explanation: string };
	speech?: ConversationReviewSpeech;
	overallScore: number | null;
	scores: {
		grammar: number | null;
		vocabulary: number | null;
		pronunciation: number | null;
		fluency?: number | null;
		coherence?: number | null;
	};
	/** A short comment on each criterion the language model assessed. */
	notes?: Partial<Record<ConversationReviewCriterion, string>>;
	/** Learner lines that stopped short, with a question that would extend them. */
	sayMore?: Array<{ messageId: string; quote: string; question: string }>;
	problems: ConversationReviewProblem[];
	stats: {
		totalProblems: number;
		/** Corrections left out of a free preview. Never stored. */
		hidden?: Partial<Record<ConversationReviewCriterion, number>>;
	};
};

export const conversationSession = pgTable(
	"conversation_session",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		scenario: text("scenario").notNull(),
		// The activity (mode) stays the same when switching between voice and messages.
		tutorId: text("tutor_id"),
		voiceLimitSeconds: integer("voice_limit_seconds"),
		voiceStartedAt: timestamp("voice_started_at", { withTimezone: true }),
		durationSeconds: integer("duration_seconds"),
		mode: text("mode")
			.$type<ConversationPracticeMode>()
			.notNull()
			.default("general-conversation"),
		level: text("level").notNull(), // beginner, intermediate, advanced
		context: jsonb("context").$type<ConversationSessionContext>(),
		status: text("status").notNull().default("active"), // active, completed, abandoned
		reviewStatus: text("review_status")
			.$type<ConversationReviewStatus>()
			.notNull()
			.default("pending"),
		reviewGeneratedAt: timestamp("review_generated_at"),
		review: jsonb("review").$type<ConversationReview>(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
		deletedAt: timestamp("deleted_at"),
	},
	(table) => [
		index("conversation_session_user_created_idx").on(
			table.userId,
			table.createdAt,
		),
	],
);

export const conversationMessage = pgTable(
	"conversation_message",
	{
		id: text("id").primaryKey(),
		sessionId: text("session_id")
			.notNull()
			.references(() => conversationSession.id, { onDelete: "cascade" }),
		role: text("role").notNull(),
		channel: text("channel")
			.$type<"live" | "messages">()
			.notNull()
			.default("messages"),
		realtimeItemId: text("realtime_item_id"),
		content: text("content").notNull(),
		audioUrl: text("audio_url"), // URL to stored audio if voice message
		metadata: jsonb("metadata").$type<{
			transcribedFrom?: "voice" | "text";
			/** Several recorded segments can belong to one learner reply. */
			voiceReplyId?: string;
			/** ISO time the turn began. createdAt is when it was saved. */
			startedAt?: string;
			processingTime?: number;
		}>(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(table) => [
		index("conversation_message_session_created_idx").on(
			table.sessionId,
			table.createdAt,
		),
		unique("conversation_message_session_realtime_item").on(
			table.sessionId,
			table.realtimeItemId,
		),
	],
);

export const conversationSuggestion = pgTable("conversation_suggestion", {
	id: text("id").primaryKey(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	topics: jsonb("topics").$type<ConversationTopic[]>().notNull(),
	roleplays: jsonb("roleplays").$type<ConversationRoleplay[]>().notNull(),
	generatedAt: timestamp("generated_at").notNull().defaultNow(),
});

export const conversationFeedback = pgTable("conversation_feedback", {
	id: text("id").primaryKey(),
	sessionId: text("session_id")
		.notNull()
		.references(() => conversationSession.id, { onDelete: "cascade" }),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	overallScore: integer("overall_score"),
	grammarScore: integer("grammar_score"),
	vocabularyScore: integer("vocabulary_score"),
	fluencyScore: integer("fluency_score"),
	pronunciationScore: integer("pronunciation_score"),
	summary: text("summary"),
	strengths: jsonb("strengths").$type<string[]>(),
	improvements: jsonb("improvements").$type<string[]>(),
	corrections:
		jsonb("corrections").$type<
			Array<{
				original: string;
				corrected: string;
				explanation: string;
				type: "grammar" | "vocabulary" | "pronunciation" | "fluency";
			}>
		>(),
	vocabularySuggestions: jsonb("vocabulary_suggestions").$type<string[]>(),
	status: text("status").notNull().default("generating"),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	completedAt: timestamp("completed_at"),
});

export const conversationReviewAttempt = pgTable(
	"conversation_review_attempt",
	{
		id: text("id").primaryKey(),
		sessionId: text("session_id")
			.notNull()
			.references(() => conversationSession.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		taskId: text("task_id").notNull(),
		problemId: text("problem_id").notNull(),
		type: text("type").$type<ConversationReviewProblemType>().notNull(),
		status: text("status").$type<ConversationReviewTaskStatus>().notNull(),
		result: jsonb("result").$type<Record<string, unknown> | null>(),
		createdAt: timestamp("created_at").notNull().defaultNow(),
		updatedAt: timestamp("updated_at").notNull().defaultNow(),
	},
	(table) => [
		unique("conversation_review_attempt_session_user_task").on(
			table.sessionId,
			table.userId,
			table.taskId,
		),
	],
);

export type ConversationSuggestion = typeof conversationSuggestion.$inferSelect;
export type NewConversationSuggestion =
	typeof conversationSuggestion.$inferInsert;
export type ConversationSession = typeof conversationSession.$inferSelect;
export type NewConversationSession = typeof conversationSession.$inferInsert;
export type ConversationMessage = typeof conversationMessage.$inferSelect;
export type NewConversationMessage = typeof conversationMessage.$inferInsert;
export type ConversationFeedback = typeof conversationFeedback.$inferSelect;
export type NewConversationFeedback = typeof conversationFeedback.$inferInsert;
export type ConversationReviewAttempt =
	typeof conversationReviewAttempt.$inferSelect;
export type NewConversationReviewAttempt =
	typeof conversationReviewAttempt.$inferInsert;
