import type {
	ConversationMessage,
	ConversationReview,
	ConversationReviewCriterion,
	ConversationReviewProblem,
	ConversationReviewTranscriptSpan,
} from "@english.now/db";
import { z } from "zod";
import { wasSpoken } from "./report-view";
import type { SpeechReport } from "./speech-report";

const quote = z.object({ turn: z.number().int(), sourceText: z.string() });
const suggestion = quote.extend({
	suggestedText: z.string(),
	explanation: z.string(),
});
const score = z.number().min(0).max(100);

/** The evidence comes first, so the notes and scores after it can rest on it. */
export const sessionReportSchema = z.object({
	mistakes: z
		.array(
			suggestion.extend({
				type: z.enum(["grammar", "vocabulary"]),
				subtype: z.string(),
				severity: z.enum(["high", "medium", "low"]),
			}),
		)
		.max(6),
	upgrades: z
		.array(
			suggestion.extend({
				expression: z.string(),
				area: z.enum(["vocabulary", "grammar", "cohesion"]),
				level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
			}),
		)
		.max(6),
	sayMore: z.array(quote.extend({ question: z.string() })).max(2),
	strength: quote.extend({ explanation: z.string() }).nullable(),
	notes: z.object({
		vocabularyRange: z.string(),
		vocabularyControl: z.string(),
		grammarAccuracy: z.string(),
		grammarRange: z.string(),
		cohesion: z.string(),
		development: z.string(),
	}),
	scores: z.object({ vocabulary: score, grammar: score, coherence: score }),
});

export type SessionReportAnalysis = z.infer<typeof sessionReportSchema>;

type Turn = Pick<
	ConversationMessage,
	"id" | "role" | "content" | "audioUrl" | "metadata" | "channel"
>;

export function reportTranscript(messages: Turn[]) {
	return messages
		.filter(
			(m) => (m.role === "user" || m.role === "assistant") && m.content.trim(),
		)
		.map((m, index) => ({
			turn: index + 1,
			messageId: m.id,
			role: m.role,
			content: m.content,
			voice: wasSpoken(m),
		}));
}

type Transcript = ReturnType<typeof reportTranscript>;

function words(text: string) {
	return (
		text
			.toLowerCase()
			.normalize("NFKC")
			.replace(/[’']/g, "")
			.match(/[\p{L}\p{N}]+/gu) ?? []
	);
}

function meaningfulChange(source: string, suggestion: string, voice: boolean) {
	const comparable = (text: string) =>
		words(text)
			.filter((word) => !voice || !["a", "an", "the"].includes(word))
			.join(" ");
	const before = comparable(source);
	const after = comparable(suggestion);
	return Boolean(before && after && before !== after);
}

function locateQuote(transcript: Transcript, item: z.infer<typeof quote>) {
	const message = transcript[item.turn - 1];
	const text = item.sourceText.trim();
	if (message?.role !== "user" || !text) return;
	// Voice transcripts often differ only in casing, apostrophes or final punctuation.
	// Keep the original quote and UTF-16 offsets, even when the model tidies it up.
	const literal = (s: string) =>
		s.replaceAll("’", "'").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const content = message.content.replaceAll("’", "'");
	for (const candidate of new Set([text, text.replace(/[.!?]+$/, "")])) {
		if (!candidate) continue;
		const pattern = new RegExp(
			`(?<![\\p{L}\\p{N}])${literal(candidate)}(?![\\p{L}\\p{N}])`,
			"iu",
		);
		const match = pattern.exec(content);
		if (!match) continue;
		const start = match.index;
		const end = start + match[0].length;
		return {
			span: { messageId: message.messageId, start, end },
			quote: message.content.slice(start, end),
			voice: message.voice,
		};
	}
}

function overlaps(
	a: ConversationReviewTranscriptSpan | undefined,
	b: ConversationReviewTranscriptSpan,
) {
	return a?.messageId === b.messageId && a.start < b.end && a.end > b.start;
}

const severity = { high: 0, medium: 1, low: 2 };
const upgradeCriteria = {
	vocabulary: "vocabularyRange",
	grammar: "grammarRange",
	cohesion: "cohesion",
} as const;

export function buildLanguageReport(
	transcript: Transcript,
	analysis: SessionReportAnalysis,
) {
	const problems: ConversationReviewProblem[] = [];
	const sources = new Set<string>();
	const targets = new Set<string>();

	/** Keep an example only when the learner said it and the new line differs. */
	const accept = (item: z.infer<typeof suggestion>) => {
		const found = locateQuote(transcript, item);
		const suggestedText = item.suggestedText.trim();
		const explanation = item.explanation.trim();
		if (
			!found ||
			!explanation ||
			!meaningfulChange(found.quote, suggestedText, found.voice)
		)
			return;
		const source = words(found.quote).join(" ");
		const target = words(suggestedText).join(" ");
		if (sources.has(source) || targets.has(target)) return;
		return {
			example: {
				id: crypto.randomUUID(),
				sourceText: found.quote,
				suggestedText,
				explanation,
				messageId: found.span.messageId,
				transcriptSpan: found.span,
			},
			add(problem: ConversationReviewProblem) {
				sources.add(source);
				targets.add(target);
				problems.push(problem);
			},
		};
	};

	const mistakes = [...analysis.mistakes].sort(
		(a, b) => severity[a.severity] - severity[b.severity],
	);
	for (const item of mistakes) {
		const accepted = accept(item);
		const pattern = item.subtype.trim();
		accepted?.add({
			...accepted.example,
			type: item.type,
			feedbackKind: "mistake",
			criterion:
				item.type === "grammar" ? "grammarAccuracy" : "vocabularyControl",
			title: pattern,
			skillSubtype: pattern,
			severity: item.severity,
		});
	}

	for (const item of analysis.upgrades) {
		const accepted = accept(item);
		// Polishing a line that still needs correcting would blur both lessons.
		if (
			!accepted ||
			problems.some((problem) =>
				overlaps(problem.transcriptSpan, accepted.example.transcriptSpan),
			)
		)
			continue;
		const { suggestedText } = accepted.example;
		const expression = item.expression.trim();
		const reusable =
			expression &&
			suggestedText.toLowerCase().includes(expression.toLowerCase());
		accepted.add({
			...accepted.example,
			type: item.area === "grammar" ? "grammar" : "vocabulary",
			feedbackKind: "rephrase",
			criterion: upgradeCriteria[item.area],
			title: reusable ? expression : suggestedText,
			vocabularyItems: reusable ? [expression] : undefined,
			level: item.level,
			severity: "low",
		});
	}

	const praise = analysis.strength;
	const praised = praise && locateQuote(transcript, praise);
	const strength =
		praise?.explanation.trim() &&
		praised &&
		!problems.some(
			(problem) =>
				problem.feedbackKind === "mistake" &&
				overlaps(problem.transcriptSpan, praised.span),
		)
			? {
					messageId: praised.span.messageId,
					quote: praised.quote,
					explanation: praise.explanation.trim(),
				}
			: undefined;

	const sayMore = analysis.sayMore.flatMap((item) => {
		const found = locateQuote(transcript, item);
		const question = item.question.trim();
		return found && question
			? [{ messageId: found.span.messageId, quote: found.quote, question }]
			: [];
	});

	return { problems, strength, sayMore };
}

export function assembleSessionReport(
	transcript: Transcript,
	analysis: SessionReportAnalysis,
	spoken: SpeechReport,
): ConversationReview {
	const language = buildLanguageReport(transcript, analysis);
	const scores = {
		pronunciation: spoken.scores.pronunciation,
		vocabulary: Math.round(analysis.scores.vocabulary),
		grammar: Math.round(analysis.scores.grammar),
		fluency: spoken.scores.fluency,
		coherence: Math.round(analysis.scores.coherence),
	};
	// A typed session has no speech to score, which is not the same as zero.
	const measured = Object.values(scores).filter((value) => value != null);
	const notes: Partial<Record<ConversationReviewCriterion, string>> =
		Object.fromEntries(
			Object.entries(analysis.notes)
				.map(([criterion, note]) => [criterion, note.trim()])
				.filter(([, note]) => note),
		);
	const problems = [...language.problems, ...spoken.problems];
	return {
		version: 2,
		availability: "ready",
		overallScore: Math.round(
			measured.reduce((sum, value) => sum + value, 0) / measured.length,
		),
		scores,
		notes,
		strength: language.strength,
		sayMore: language.sayMore,
		speech: spoken.speech,
		problems,
		stats: { totalProblems: problems.length },
	};
}

/** Stored when a session ends before there is enough English to judge. */
export function tooShortReport(): ConversationReview {
	return {
		availability: "not_enough_messages",
		overallScore: null,
		scores: { grammar: null, vocabulary: null, pronunciation: null },
		problems: [],
		stats: { totalProblems: 0 },
	};
}
