import type {
	ConversationMessage,
	ConversationReview,
	ConversationReviewProblem,
	ConversationReviewTask,
} from "@english.now/db";
import { z } from "zod";

const quote = z.object({
	turn: z.number().int(),
	sourceText: z.string(),
	explanation: z.string(),
});
const suggestion = quote.extend({ suggestedText: z.string() });
const score = z.number().min(0).max(100);

export const sessionReportSchema = z.object({
	grammarScore: score,
	vocabularyScore: score,
	mistakes: z
		.array(
			suggestion.extend({
				type: z.enum(["grammar", "vocabulary"]),
				subtype: z.string(),
				severity: z.enum(["high", "medium", "low"]),
			}),
		)
		.max(3),
	nativeRephrases: z
		.array(suggestion.extend({ expression: z.string() }))
		.max(3),
	strength: quote.nullable(),
});

type ReportAnalysis = z.infer<typeof sessionReportSchema>;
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
			voice: Boolean(
				m.channel === "live" ||
					m.audioUrl ||
					m.metadata?.transcribedFrom === "voice",
			),
		}));
}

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

type Transcript = ReturnType<typeof reportTranscript>;

function locateQuote(transcript: Transcript, item: z.infer<typeof quote>) {
	const message = transcript[item.turn - 1];
	const text = item.sourceText.trim();
	if (message?.role !== "user" || !text || !item.explanation.trim()) return;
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
		if (match)
			return {
				messageId: message.messageId,
				start: match.index,
				end: match.index + match[0].length,
			};
	}
}

function originalQuote(
	transcript: Transcript,
	turn: number,
	span: { start: number; end: number },
) {
	return transcript[turn - 1]?.content.slice(span.start, span.end) ?? "";
}

const severity = { high: 0, medium: 1, low: 2 };

export function buildLanguageReport(
	transcript: Transcript,
	analysis: ReportAnalysis,
) {
	const problems: ConversationReviewProblem[] = [];
	const tasks: ConversationReviewTask[] = [];
	const sources = new Set<string>();
	const targets = new Set<string>();
	const mistakes = [...analysis.mistakes].sort(
		(a, b) => severity[a.severity] - severity[b.severity],
	);

	for (const item of [...mistakes, ...analysis.nativeRephrases]) {
		const span = locateQuote(transcript, item);
		if (!span) continue;
		const sourceText = originalQuote(transcript, item.turn, span);
		const suggestedText = item.suggestedText.trim();
		if (
			!meaningfulChange(
				sourceText,
				suggestedText,
				transcript[item.turn - 1]?.voice ?? false,
			)
		)
			continue;
		const source = words(sourceText).join(" ");
		const target = words(suggestedText).join(" ");
		if (sources.has(source) || targets.has(target)) continue;
		const rephrase = "expression" in item;
		if (
			rephrase &&
			problems.some(
				(p) =>
					p.transcriptSpan?.messageId === span.messageId &&
					p.transcriptSpan.start < span.end &&
					p.transcriptSpan.end > span.start,
			)
		)
			continue;
		sources.add(source);
		targets.add(target);
		const type = rephrase ? "vocabulary" : item.type;
		const expression =
			rephrase &&
			suggestedText.toLowerCase().includes(item.expression.trim().toLowerCase())
				? item.expression.trim()
				: "";
		const problem: ConversationReviewProblem = {
			id: crypto.randomUUID(),
			type,
			feedbackKind: rephrase ? "rephrase" : "mistake",
			title: rephrase ? "Native rephrase" : item.subtype.trim(),
			skillSubtype: rephrase ? undefined : item.subtype.trim(),
			sourceText,
			suggestedText,
			explanation: item.explanation.trim(),
			severity: rephrase ? "low" : item.severity,
			messageId: span.messageId,
			transcriptSpan: span,
			vocabularyItems: expression ? [expression] : undefined,
		};
		problems.push(problem);
		tasks.push({
			id: crypto.randomUUID(),
			problemId: problem.id,
			type,
			taskType: rephrase
				? "rephrase"
				: type === "grammar"
					? "repeat-correction"
					: "swap-word",
			prompt: rephrase
				? "Try the new phrasing aloud."
				: "Say the corrected sentence aloud.",
			payload: {
				sourceText,
				suggestedText,
				practiceText: suggestedText,
				phraseToSave: expression || suggestedText,
				vocabularyItems: problem.vocabularyItems,
			},
		});
	}

	const example = analysis.strength;
	const location = example && locateQuote(transcript, example);
	const strength =
		example &&
		location &&
		!problems.some(
			(p) =>
				p.feedbackKind === "mistake" &&
				p.transcriptSpan?.messageId === location.messageId &&
				p.transcriptSpan.start < location.end &&
				p.transcriptSpan.end > location.start,
		)
			? {
					messageId: location.messageId,
					quote: originalQuote(transcript, example.turn, location),
					explanation: example.explanation.trim(),
				}
			: undefined;
	return { problems, tasks, strength };
}

export function assembleSessionReport(
	transcript: Transcript,
	analysis: ReportAnalysis,
	pronunciation: {
		score: number | null;
		problems: ConversationReviewProblem[];
		tasks: ConversationReviewTask[];
		speech?: ConversationReview["speech"];
	},
): ConversationReview {
	const language = buildLanguageReport(transcript, analysis);
	const scores = {
		grammar: Math.round(analysis.grammarScore),
		vocabulary: Math.round(analysis.vocabularyScore),
		pronunciation: pronunciation.score,
	};
	const measured = Object.values(scores).filter(
		(value): value is number => value != null,
	);
	const problems = [...language.problems, ...pronunciation.problems];
	const tasks = [...language.tasks, ...pronunciation.tasks];
	return {
		availability: "ready",
		overallScore: Math.round(
			measured.reduce((sum, s) => sum + s, 0) / measured.length,
		),
		scores,
		strength: language.strength,
		speech: pronunciation.speech,
		problems,
		tasks,
		stats: { totalProblems: problems.length, totalTasks: tasks.length },
	};
}

type SpeechSample = {
	messageId: string;
	referenceText: string;
	pronunciationScore: number;
	fluencyScore: number;
	completenessScore: number;
	prosodyScore: number;
	words: Array<{
		word: string;
		errorType: string;
		accuracyScore: number;
		phonemes: Array<{ phoneme: string; accuracyScore: number }>;
	}>;
};

export function buildSpeechReport(samples: SpeechSample[]) {
	const problems: ConversationReviewProblem[] = [];
	const tasks: ConversationReviewTask[] = [];
	const assessed = samples.filter(
		(s) =>
			[
				s.pronunciationScore,
				s.fluencyScore,
				s.completenessScore,
				s.prosodyScore,
			].every(Number.isFinite) &&
			s.words.some(
				(w) => w.errorType !== "Insertion" && w.errorType !== "Omission",
			),
	);
	if (!assessed.length) return { score: null, problems, tasks };
	const average = (
		key:
			| "pronunciationScore"
			| "fluencyScore"
			| "completenessScore"
			| "prosodyScore",
	) =>
		Math.round(
			assessed.reduce(
				(total, sample) => total + Math.min(100, Math.max(0, sample[key])),
				0,
			) / assessed.length,
		);

	const candidates = assessed
		.flatMap((sample) => {
			// Walk the reference in order so repeated words point at the scored occurrence.
			let cursor = 0;
			return sample.words.flatMap((word) => {
				if (word.errorType === "Insertion" || !word.word.trim()) return [];
				const escaped = word.word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
				const match = new RegExp(`\\b${escaped}\\b`, "i").exec(
					sample.referenceText.slice(cursor),
				);
				if (!match) return [];
				const start = cursor + match.index;
				cursor = start + match[0].length;
				if (
					word.errorType === "Omission" ||
					!Number.isFinite(word.accuracyScore)
				)
					return [];
				return [
					{
						word,
						text: match[0],
						score: Math.round(word.accuracyScore),
						transcriptSpan: { messageId: sample.messageId, start, end: cursor },
					},
				];
			});
		})
		.sort((a, b) => a.score - b.score);

	const seen = new Set<string>();
	for (const { word, text, score, transcriptSpan } of candidates) {
		const key = text.toLowerCase();
		if (seen.has(key) || (score >= 78 && word.errorType !== "Mispronunciation"))
			continue;
		seen.add(key);
		if (problems.length === 3) continue;
		const weakest = [...word.phonemes].sort(
			(a, b) => a.accuracyScore - b.accuracyScore,
		)[0];
		const soundLabel =
			weakest?.phoneme && weakest.accuracyScore < 78
				? `/${weakest.phoneme}/`
				: undefined;
		const id = crypto.randomUUID();
		problems.push({
			id,
			type: "pronunciation",
			title: text,
			sourceText: text,
			suggestedText: text,
			messageId: transcriptSpan.messageId,
			transcriptSpan,
			severity: score < 45 ? "high" : score < 65 ? "medium" : "low",
			explanation: soundLabel
				? `Listen for ${soundLabel} in “${text}”, then repeat the word.`
				: `Listen and repeat “${text}”.`,
			pronunciationTargets: [
				{
					text,
					score,
					soundLabel,
					errorType: word.errorType,
					messageId: transcriptSpan.messageId,
					transcriptSpan,
				},
			],
		});
		tasks.push({
			id: crypto.randomUUID(),
			problemId: id,
			type: "pronunciation",
			taskType: "pronunciation-drill",
			prompt: `Listen and repeat “${text}”.`,
			payload: {
				practiceText: text,
				pronunciationTarget: text,
				targetScore: score < 55 ? 75 : 85,
			},
		});
	}
	const clearWords: Array<{ text: string; score: number }> = [];
	for (const { word, text, score } of candidates.reverse()) {
		if (score < 90 || clearWords.length === 3) break;
		if (
			word.errorType !== "None" ||
			text.length < 4 ||
			seen.has(text.toLowerCase())
		)
			continue;
		seen.add(text.toLowerCase());
		clearWords.push({ text, score });
	}

	return {
		score: average("pronunciationScore"),
		problems,
		tasks,
		speech: {
			assessedReplies: assessed.length,
			fluency: average("fluencyScore"),
			completeness: average("completenessScore"),
			prosody: average("prosodyScore"),
			clearWords,
		},
	};
}
