import type {
	ConversationReviewProblem,
	ExerciseItem,
	GrammarAttempt,
	GrammarSessionItem,
	JourneyPlan,
	JourneyProgress,
} from "@english.now/db";
import { lessonFromProgress } from "./journey/planner";
import { coreLesson } from "./journey/practice";
import {
	type BankReport,
	buildMistakeBank,
	normalizeBankText,
} from "./mistake-bank";

const SENTENCE_EXERCISE_TYPES = new Set([
	"sentence_correction",
	"error_correction",
	"sentence_transformation",
	"reorder_words",
	"sentence_building",
	"dictation",
	"dialogue_completion",
]);

function stripPromptPrefix(prompt: string) {
	const trimmed = prompt.trim();
	const match = trimmed.match(/^([A-Za-z][^:\d]{1,80}):\s+(.+)$/s);
	if (!match?.[1] || !match[2]) return trimmed;
	if (/_{3,}/.test(match[1])) return trimmed;
	return match[2].trim();
}

function primaryAnswer(value: string | string[] | null | undefined) {
	if (Array.isArray(value)) {
		return value.map((v) => v.trim()).find(Boolean) ?? "";
	}
	if (typeof value === "string") {
		return (
			value
				.split(" | ")
				.map((v) => v.trim())
				.find(Boolean) ?? ""
		);
	}
	return "";
}

function isZeroArticleToken(token: string) {
	return /^(\(?\s*(no article|none|nothing|zero article)\s*\)?|∅|-|–|—)$/i.test(
		token.trim(),
	);
}

function fillBlanks(template: string, rawValue: string, blankCount: number) {
	const parts =
		blankCount > 1
			? rawValue.split(/\s*\/\s*/).map((part) => part.trim())
			: [rawValue.trim()];
	if (parts.length !== blankCount) return null;
	let index = 0;
	const filled = template.replace(/_{3,}/g, () => {
		const part = parts[index++] ?? "";
		return isZeroArticleToken(part) ? "" : part;
	});
	const cleaned = filled
		.replace(/\s{2,}/g, " ")
		.replace(/\s+([.,!?;:])/g, "$1")
		.trim();
	return cleaned || null;
}

export function buildExerciseSentencePair(input: {
	prompt: string;
	type?: string | null;
	userAnswer?: string | null;
	correctAnswer: string | string[] | null | undefined;
	options?: string[];
}): { source: string; correction: string } | null {
	const sentence = stripPromptPrefix(input.prompt);
	const correct = primaryAnswer(input.correctAnswer);
	if (!sentence || !correct) return null;

	const user = (input.userAnswer ?? "").trim();
	const blankCount = (sentence.match(/_{3,}/g) ?? []).length;

	if (blankCount > 0) {
		const correction = fillBlanks(sentence, correct, blankCount);
		if (!correction) return null;

		let source: string | null = null;
		if (user && normalizeBankText(user) !== normalizeBankText(correct)) {
			source = fillBlanks(sentence, user, blankCount);
		}
		if (!source && Array.isArray(input.options)) {
			for (const option of input.options) {
				if (normalizeBankText(option) === normalizeBankText(correct)) continue;
				const candidate = fillBlanks(sentence, option, blankCount);
				if (
					candidate &&
					normalizeBankText(candidate) !== normalizeBankText(correction)
				) {
					source = candidate;
					break;
				}
			}
		}
		if (
			!source ||
			normalizeBankText(source) === normalizeBankText(correction)
		) {
			return null;
		}
		return { source, correction };
	}

	if (!SENTENCE_EXERCISE_TYPES.has(input.type ?? "")) {
		return null;
	}
	if (!user || normalizeBankText(user) === normalizeBankText(correct)) {
		return null;
	}
	return { source: user, correction: correct };
}

export type GrammarSessionBankInput = {
	sessionId: string;
	date: Date;
	topicTitle?: string | null;
	topicSlug?: string | null;
	items: GrammarSessionItem[];
	attempts: Pick<
		GrammarAttempt,
		| "id"
		| "itemIndex"
		| "prompt"
		| "expectedAnswer"
		| "userAnswer"
		| "isCorrect"
		| "hintUsed"
		| "phase"
		| "itemType"
		| "ruleTitle"
	>[];
};

export function grammarSessionToBankReport(
	input: GrammarSessionBankInput,
): BankReport | null {
	const problems: ConversationReviewProblem[] = [];

	for (const attempt of input.attempts) {
		const item = input.items[attempt.itemIndex];
		const phase = item?.phase ?? attempt.phase;
		if (phase === "diagnose") continue;
		if (attempt.isCorrect && !attempt.hintUsed) continue;

		const pair = buildExerciseSentencePair({
			prompt: item?.prompt ?? attempt.prompt,
			type: item?.type ?? attempt.itemType,
			userAnswer: attempt.userAnswer,
			correctAnswer:
				item?.correctAnswer ?? item?.answer ?? attempt.expectedAnswer,
			options: item?.options,
		});
		if (!pair) continue;

		const patternName =
			input.topicTitle?.trim() ||
			item?.ruleTitle?.trim() ||
			attempt.ruleTitle?.trim() ||
			"Grammar";
		const explanation =
			item?.explanation?.trim() ||
			item?.ruleTitle?.trim() ||
			attempt.ruleTitle?.trim() ||
			"";

		problems.push({
			id: attempt.id,
			type: "grammar",
			feedbackKind: "mistake",
			skillSubtype: patternName,
			title: patternName,
			sourceText: pair.source,
			suggestedText: pair.correction,
			explanation,
			severity: "medium",
		});
	}

	if (problems.length === 0) return null;

	return {
		sourceType: "grammar",
		sessionId: input.sessionId,
		date: input.date,
		problems,
		sourceMeta: {
			label: input.topicTitle ?? undefined,
			topicSlug: input.topicSlug ?? undefined,
		},
	};
}

export function countGrammarSessionMistakePatterns(
	input: GrammarSessionBankInput,
) {
	const report = grammarSessionToBankReport(input);
	if (!report) return 0;
	return buildMistakeBank([report], [], "", input.date).patterns.length;
}

export function journeyProgressToBankReports(
	rows: JourneyProgress[],
	onlyLessonKey?: string,
): BankReport[] {
	const saved = new Map(rows.map((row) => [row.lessonKey, row]));
	const reports: BankReport[] = [];

	for (const row of rows) {
		if (onlyLessonKey && row.lessonKey !== onlyLessonKey) continue;
		if (!row.missed.length) continue;

		const lesson = lessonFromProgress(row, saved);
		if (!lesson) continue;

		const coreTasks = coreLesson(lesson, row.plan).tasks;
		const legacyPlan = row.plan as JourneyPlan & { reviewId?: string };
		const personalStart = row.plan.focus === "vocabulary" ? 0 : 2;
		const personalCount =
			Number(Boolean(row.plan.vocabulary)) +
			Number(Boolean(row.plan.correction)) +
			Number(Boolean(legacyPlan.reviewId));

		const problems: ConversationReviewProblem[] = [];
		// Iterate from latest miss first so a later miss on the same pattern in an
		// in-progress lesson supersedes an earlier practiced one.
		for (const stepIndex of [...row.missed].reverse()) {
			if (
				stepIndex >= personalStart &&
				stepIndex < personalStart + personalCount
			) {
				continue;
			}
			const coreIndex =
				stepIndex < personalStart ? stepIndex : stepIndex - personalCount;
			const task = coreTasks[coreIndex];
			if (!task?.mistake) continue;

			problems.push({
				id: `${row.lessonKey}:${coreIndex}`,
				type: "grammar",
				feedbackKind: "mistake",
				skillSubtype: task.mistake.name,
				title: task.mistake.name,
				sourceText: task.mistake.source,
				suggestedText: task.mistake.correction,
				explanation: task.mistake.explanation,
				severity: "medium",
			});
		}

		if (problems.length > 0) {
			reports.push({
				sourceType: "journey",
				sessionId: row.lessonKey,
				date: row.completedAt ?? row.updatedAt,
				problems,
				sourceMeta: {
					label: lesson.title,
				},
			});
		}
	}

	return reports;
}

export type LessonAttemptBankInput = {
	attemptId: string;
	lessonId: string;
	lessonTitle?: string | null;
	lessonType?: string | null;
	date: Date;
	exercises: ExerciseItem[];
};

export function lessonAttemptToBankReport(
	input: LessonAttemptBankInput,
): BankReport | null {
	const problems: ConversationReviewProblem[] = [];

	for (const exercise of input.exercises) {
		if (exercise.isCorrect !== false) continue;
		if (typeof exercise.userAnswer !== "string") continue;

		const pair = buildExerciseSentencePair({
			prompt: exercise.prompt,
			type: exercise.type,
			userAnswer: exercise.userAnswer,
			correctAnswer: exercise.correctAnswer,
			options: exercise.options,
		});
		if (!pair) continue;

		const patternName = input.lessonTitle?.trim() || "Lesson";
		problems.push({
			id: exercise.id,
			type: input.lessonType === "vocabulary" ? "vocabulary" : "grammar",
			feedbackKind: "mistake",
			skillSubtype: patternName,
			title: patternName,
			sourceText: pair.source,
			suggestedText: pair.correction,
			explanation: exercise.explanation ?? "",
			severity: "medium",
		});
	}

	if (problems.length === 0) return null;

	return {
		sourceType: "lesson",
		sessionId: input.attemptId,
		date: input.date,
		problems,
		sourceMeta: {
			label: input.lessonTitle ?? undefined,
			lessonId: input.lessonId,
		},
	};
}
