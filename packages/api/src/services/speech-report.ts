import type {
	CefrLevel,
	ConversationReviewHesitation,
	ConversationReviewProblem,
	ConversationReviewSound,
	ConversationReviewSpeech,
} from "@english.now/db";
import { type EnglishSound, getSound, soundAdvice } from "./english-sounds";

/** Azure reports time in 100-nanosecond ticks. */
const TICKS_PER_SECOND = 10_000_000;

export type SpokenPhoneme = {
	phoneme: string;
	accuracyScore: number;
	offset?: number;
	duration?: number;
	/** What Azure heard in this spot, best match first. */
	spoken?: Array<{ phoneme: string; score: number }>;
};

export type SpokenWord = {
	word: string;
	errorType: string;
	accuracyScore: number;
	offset?: number;
	duration?: number;
	syllables?: Array<{ letters: string; offset: number; duration: number }>;
	phonemes: SpokenPhoneme[];
};

export type SpeechSample = {
	messageId: string;
	referenceText: string;
	fluencyScore: number;
	completenessScore: number;
	prosodyScore: number;
	words: SpokenWord[];
};

// A sound below WEAK is noticeably off. At CLEAR it needs no work.
const WEAK = 60;
const CLEAR = 80;
/** With nearly every sound off, the transcript may hold the wrong word. */
const DOUBTFUL_WORD = 20;
/** One slip isn't a habit. Below this a sound is "unclear", not weak or solid. */
const MIN_SOUND_COUNT = 3;
const MAX_SOUND_PROBLEMS = 3;
const MAX_WORDS_PER_SOUND = 4;
/** Shorter gaps are normal phrasing. */
const LONG_PAUSE_SECONDS = 1;
const MAX_HESITATIONS = 60;
const MIN_SCORED_WORDS = 8;
const MIN_PACE_WORDS = 20;

/**
 * Words per minute that sound unhurried at each level. Conversation between
 * native speakers usually sits between 120 and 170.
 */
const COMFORTABLE_PACE: Record<CefrLevel, [low: number, high: number]> = {
	A1: [70, 120],
	A2: [80, 130],
	B1: [95, 145],
	B2: [110, 160],
	C1: [120, 170],
	C2: [120, 170],
};

export const FILLER = /^(?:u+m+|u+h+m*|e+r+m*|e+h+m+|a+h+m+|h+m+|m{2,})$/i;
/** Doubling these is ordinary emphasis or grammar, not a stumble. */
const NATURAL_DOUBLES = new Set(
	"very really so no yes yeah bye ha had that many much long far now please ok okay well".split(
		" ",
	),
);
/** These lose their full vowels in connected speech, even for native speakers. */
const WEAK_FORMS = new Set(
	"a an the and or but of to for from at as in on is are am was were be been have has had do does can could will would shall should must that them than there he his her him she we me us our your you it its this with so some".split(
		" ",
	),
);

const round = (value: number, digits = 0) => {
	const scale = 10 ** digits;
	return Math.round(value * scale) / scale;
};
const clamp = (value: number, low = 0, high = 100) =>
	Math.min(high, Math.max(low, value));
const average = (values: number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;
const isVowel = (phoneme?: string) =>
	phoneme === "ax" || getSound(phoneme)?.kind === "vowel";

type Span = { start: number; end: number };
type LocatedWord = {
	word: SpokenWord;
	/** UTF-16 offsets into the reference text. */
	span?: Span;
	/** Seconds into the recording. */
	time?: Span;
};

/** Walk the reference in order, so a repeated word points at its own occurrence. */
function locateWords({ referenceText, words }: SpeechSample): LocatedWord[] {
	const text = referenceText.replaceAll("’", "'");
	let cursor = 0;
	return words.map((word) => {
		const time =
			word.offset != null && word.duration != null
				? {
						start: word.offset / TICKS_PER_SECOND,
						end: (word.offset + word.duration) / TICKS_PER_SECOND,
					}
				: undefined;
		const term = word.word.trim().replaceAll("’", "'");
		if (!term || word.errorType === "Insertion") return { word, time };
		const literal = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const match = new RegExp(
			`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`,
			"iu",
		).exec(text.slice(cursor));
		if (!match) return { word, time };
		const start = cursor + match.index;
		cursor = start + match[0].length;
		return { word, time, span: { start, end: cursor } };
	});
}

function isScored({ word }: LocatedWord) {
	return (
		word.errorType !== "Insertion" &&
		word.errorType !== "Omission" &&
		Number.isFinite(word.accuracyScore) &&
		!FILLER.test(word.word)
	);
}

// ─── Hesitations and pace ─────────────────────────────────────────────────────

function findHesitations(
	{ messageId, referenceText }: SpeechSample,
	words: LocatedWord[],
) {
	const found: ConversationReviewHesitation[] = [];
	const add = (
		kind: ConversationReviewHesitation["kind"],
		{ start, end }: Span,
		seconds?: number,
	) => found.push({ kind, messageId, start, end, seconds });

	const tokens = Array.from(
		referenceText.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu),
		(match) => ({
			text: match[0].toLowerCase(),
			start: match.index,
			end: match.index + match[0].length,
		}),
	);
	const spoken = tokens.filter((token) => {
		if (!FILLER.test(token.text)) return true;
		add("filler", token);
		return false;
	});
	for (let index = 0; index < spoken.length; index++) {
		// Look for "I want I want" before "to to".
		for (const size of [2, 1]) {
			const first = spoken.slice(index, index + size);
			const second = spoken.slice(index + size, index + size * 2);
			const start = first[0]?.start;
			const end = second.at(-1)?.end;
			if (second.length < size || start == null || end == null) continue;
			if (first.some((token, i) => token.text !== second[i]?.text)) continue;
			if (size === 1 && NATURAL_DOUBLES.has(first[0]?.text ?? "")) continue;
			// "No. No." is an answer, not a stumble.
			if (/[.!?]/.test(referenceText.slice(start, end))) continue;
			add("repeat", { start, end });
			index += size * 2 - 1;
			break;
		}
	}

	let previous: LocatedWord | undefined;
	let position = 0;
	for (const current of words) {
		if (!current.time) continue;
		if (
			current.word.errorType === "Insertion" &&
			FILLER.test(current.word.word)
		)
			add("filler", { start: position, end: position });
		const gap = previous?.time ? current.time.start - previous.time.end : 0;
		const next = current.span?.start ?? position;
		if (
			gap >= LONG_PAUSE_SECONDS &&
			// A breath between sentences is good phrasing.
			!/[.!?…]/.test(referenceText.slice(position, next))
		)
			add("pause", { start: position, end: next }, round(gap, 1));
		position = current.span?.end ?? position;
		previous = current;
	}
	return found.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Talking time. Longer pauses count toward hesitations instead of the pace. */
function talkingTime(words: LocatedWord[]) {
	let seconds = 0;
	let previous: Span | undefined;
	for (const { time } of words) {
		if (!time) continue;
		seconds += time.end - time.start;
		if (previous)
			seconds += clamp(time.start - previous.end, 0, LONG_PAUSE_SECONDS);
		previous = time;
	}
	return seconds;
}

function paceScore(wordsPerMinute: number, low: number, high: number) {
	const distance =
		wordsPerMinute < low
			? (low - wordsPerMinute) / low
			: wordsPerMinute > high
				? (wordsPerMinute - high) / high
				: 0;
	return clamp(100 - distance * 150, 30);
}

// ─── Sounds ───────────────────────────────────────────────────────────────────

type HeardSound = {
	phoneme: string;
	messageId: string;
	text: string;
	score: number;
	heardAs?: string;
	/** False when the whole word scored so low that it may be another word. */
	certain: boolean;
	letters?: Span;
	span: Span;
	audio?: Span;
};

/** The letters that spell a sound: the "th" in "weather", not its "t". */
function spellingOf(
	word: SpokenWord,
	index: number,
	text: string,
	sound: EnglishSound,
): Span | undefined {
	const phoneme = word.phonemes[index];
	if (!phoneme) return;
	let first = 0;
	let area = { start: 0, end: text.length };
	const syllables = word.syllables ?? [];
	if (
		phoneme.offset != null &&
		syllables.map(({ letters }) => letters).join("") === text.toLowerCase()
	) {
		let start = 0;
		for (const { letters, offset, duration } of syllables) {
			if (phoneme.offset >= offset && phoneme.offset <= offset + duration) {
				area = { start, end: start + letters.length };
				first = word.phonemes.findIndex((p) => (p.offset ?? 0) >= offset);
				break;
			}
			start += letters.length;
		}
	}
	const vowel = sound.kind === "vowel";
	const earlier = word.phonemes.slice(first, index).filter((p) =>
		// Vowels share their letters, so any vowel before takes up a spot.
		vowel ? isVowel(p.phoneme) : p.phoneme === phoneme.phoneme,
	).length;
	const matches = Array.from(
		text.slice(area.start, area.end).matchAll(sound.spelling),
	);
	// A word that ends in a vowel sound ends in its letters: the y in "every".
	const match =
		vowel && index === word.phonemes.length - 1
			? matches.at(-1)
			: (matches[earlier] ?? matches.at(-1));
	if (!match) return area.end - area.start < text.length ? area : undefined;
	const start = area.start + match.index;
	return { start, end: start + match[0].length };
}

/** Another sound that clearly came through in this one's place. */
function heardInstead(
	{ phoneme, spoken }: SpokenPhoneme,
	{ confusedWith }: EnglishSound,
) {
	const best = spoken?.[0];
	const own = spoken?.find((s) => s.phoneme === phoneme)?.score ?? 0;
	return best && best.score - own >= 30 && confusedWith.includes(best.phoneme)
		? best.phoneme
		: undefined;
}

function hearSounds(
	{ messageId, referenceText }: SpeechSample,
	words: LocatedWord[],
) {
	return words.flatMap((located): HeardSound[] => {
		const { word, span, time } = located;
		if (!span || !isScored(located)) return [];
		const text = referenceText.slice(span.start, span.end);
		if (text.length < 2) return [];
		const weakForm = WEAK_FORMS.has(text.toLowerCase());
		const oneBeat = word.phonemes.filter((p) => isVowel(p.phoneme)).length < 2;
		return word.phonemes.flatMap((current, index) => {
			const { phoneme, accuracyScore } = current;
			const sound = getSound(phoneme);
			if (!sound || !Number.isFinite(accuracyScore)) return [];
			// "The", "this" and "them" still carry a clear first sound.
			if (weakForm && !(phoneme === "dh" && index === 0)) return [];
			const next = word.phonemes[index + 1]?.phoneme;
			// Many accents, including most British ones, drop this r.
			if (phoneme === "r" && !isVowel(next)) return [];
			if (phoneme === "t" || phoneme === "d") {
				// Final t and d are often held back or run into the next word.
				if (!word.phonemes.slice(index + 1).some((p) => isVowel(p.phoneme)))
					return [];
				// The t in "water" is a quick d in American English.
				if (index > 0 && isVowel(next)) {
					const before = word.phonemes[index - 1]?.phoneme;
					if (before === "r" || isVowel(before)) return [];
				}
			}
			const heardAs = heardInstead(current, sound);
			const certain = word.accuracyScore >= DOUBTFUL_WORD;
			if (!certain && !heardAs) return [];
			// Unstressed vowels fade in longer words, whatever the accent.
			if (
				sound.kind === "vowel" &&
				!oneBeat &&
				!heardAs &&
				accuracyScore < WEAK
			)
				return [];
			return [
				{
					phoneme,
					messageId,
					text,
					span,
					score: clamp(Math.round(accuracyScore)),
					heardAs,
					certain,
					letters: spellingOf(word, index, text, sound),
					// Leave room for a soft first sound and the release of the last one.
					audio: time && {
						start: round(Math.max(0, time.start - 0.1), 2),
						end: round(time.end + 0.15, 2),
					},
				},
			];
		});
	});
}

function groupSounds(heard: HeardSound[]) {
	const groups = new Map<string, HeardSound[]>();
	for (const sound of heard) {
		const group = groups.get(sound.phoneme);
		if (group) group.push(sound);
		else groups.set(sound.phoneme, [sound]);
	}
	return Array.from(groups, ([phoneme, all]) => {
		const distinct = (sounds: HeardSound[]) =>
			Array.from(
				new Map(
					[...sounds]
						.sort((a, b) => b.score - a.score)
						.map((sound) => [sound.text.toLowerCase(), sound]),
				).values(),
			).sort((a, b) => a.score - b.score);
		const score = average(all.map((sound) => sound.score));
		const weak = all.filter((sound) => sound.score < WEAK);
		const weakWords = distinct(weak);
		const share = weak.length / all.length;
		const status: ConversationReviewSound["status"] =
			all.length < MIN_SOUND_COUNT && !isEvidence(weakWords)
				? "unclear"
				: score >= CLEAR && share <= 0.15
					? "solid"
					: score < WEAK || share >= 0.5
						? "weak"
						: "inconsistent";
		return {
			phoneme,
			status,
			count: all.length,
			score: Math.round(score),
			words: distinct(all),
			weakWords,
		};
	});
}

type SoundGroup = ReturnType<typeof groupSounds>[number];

/** Two different words, or one where another sound clearly came through. */
function isEvidence(weakWords: HeardSound[]) {
	return (
		weakWords.length > 1 ||
		weakWords.some((word) => word.heardAs && word.certain && word.score < 40)
	);
}

/** The sounds to work on first. Each word is an example of one of them only. */
function pickSounds(groups: SoundGroup[]) {
	const picked: Array<{ phoneme: string; words: HeardSound[] }> = [];
	const used = new Set<string>();
	let left = groups.filter(({ status }) => status !== "solid");
	while (picked.length < MAX_SOUND_PROBLEMS) {
		const [next] = left
			.map(({ phoneme, weakWords }) => {
				const words = weakWords
					.filter(({ text }) => !used.has(text.toLowerCase()))
					.slice(0, MAX_WORDS_PER_SOUND);
				// Hearing a different sound says more than a low score alone.
				const weight = words.reduce(
					(sum, { score, heardAs }) => sum + (WEAK - score) * (heardAs ? 2 : 1),
					0,
				);
				return { phoneme, words, weight };
			})
			.filter(({ words }) => isEvidence(words))
			.sort((a, b) => b.weight - a.weight);
		if (!next) break;
		picked.push(next);
		for (const { text } of next.words) used.add(text.toLowerCase());
		left = left.filter(({ phoneme }) => phoneme !== next.phoneme);
	}
	return picked;
}

function soundProblem({
	phoneme,
	words,
}: {
	phoneme: string;
	words: HeardSound[];
}): ConversationReviewProblem | undefined {
	const sound = getSound(phoneme);
	const [worst] = words;
	if (!sound || !worst) return;
	const heard = words.flatMap(({ heardAs }) => heardAs ?? []);
	const heardAs = heard.find(
		(candidate) =>
			heard.filter((other) => other === candidate).length * 2 >= words.length,
	);
	const score = average(words.map((word) => word.score));
	const text = words.map((word) => word.text).join(", ");
	return {
		id: crypto.randomUUID(),
		type: "pronunciation",
		criterion: "sounds",
		title: `/${sound.ipa}/`,
		sourceText: text,
		suggestedText: text,
		explanation: soundAdvice(phoneme, heardAs),
		severity:
			words.length > 2 || score < 30 ? "high" : score < 45 ? "medium" : "low",
		messageId: worst.messageId,
		transcriptSpan: { messageId: worst.messageId, ...worst.span },
		phoneme,
		heardAs,
		pronunciationTargets: words.map((word) => ({
			text: word.text,
			score: word.score,
			messageId: word.messageId,
			highlightIndex: word.letters?.start,
			highlightEndIndex: word.letters && word.letters.end - 1,
			transcriptSpan: { messageId: word.messageId, ...word.span },
			audio: word.audio,
		})),
	};
}

// ─── Report ───────────────────────────────────────────────────────────────────

export type SpeechReport = {
	scores: { pronunciation: number | null; fluency: number | null };
	problems: ConversationReviewProblem[];
	speech?: ConversationReviewSpeech;
};

/** Keep the clips Azure could assess, with every word found in its text. */
function readSamples(samples: SpeechSample[]) {
	return samples
		.map((sample) => {
			const words = locateWords(sample);
			return { sample, words, scored: words.filter(isScored) };
		})
		.filter(
			({ sample, scored }) =>
				scored.length > 0 &&
				[
					sample.fluencyScore,
					sample.completenessScore,
					sample.prosodyScore,
				].every(Number.isFinite),
		);
}

function analyzeSounds(replies: ReturnType<typeof readSamples>) {
	const groups = groupSounds(
		replies.flatMap(({ sample, words }) => hearSounds(sample, words)),
	);
	return {
		groups,
		problems: pickSounds(groups).flatMap(
			(picked) => soundProblem(picked) ?? [],
		),
	};
}

/** The sounds to work on in any assessed recording, such as a reading. */
export function findSoundProblems(samples: SpeechSample[]) {
	return analyzeSounds(readSamples(samples)).problems;
}

export type DrillResult = {
	text: string;
	/** False when the word is missing from the recording. */
	said: boolean;
	clear: boolean;
	heardAs?: string;
};

/**
 * How one sound came out in each word of a drill, in order. A report looks for
 * habits. A drill judges every attempt.
 */
export function checkDrill(
	phoneme: string,
	targets: string[],
	words: SpokenWord[],
): DrillResult[] {
	const sound = getSound(phoneme);
	const letters = (text: string) =>
		text.toLowerCase().replace(/[^a-z0-9]/g, "");
	const left = words.filter(
		({ errorType }) => errorType !== "Insertion" && errorType !== "Omission",
	);
	return targets.map((text) => {
		const index = left.findIndex(({ word }) => letters(word) === letters(text));
		const word = left[index];
		if (!word) return { text, said: false, clear: false };
		left.splice(0, index + 1);
		const [worst] = word.phonemes
			.filter((current) => current.phoneme === phoneme)
			.sort((a, b) => a.accuracyScore - b.accuracyScore);
		const heardAs = worst && sound && heardInstead(worst, sound);
		const score = (worst ?? word).accuracyScore;
		return { text, said: true, clear: score >= WEAK && !heardAs, heardAs };
	});
}

export function buildSpeechReport(
	samples: SpeechSample[],
	level: CefrLevel,
): SpeechReport {
	const replies = readSamples(samples);
	if (!replies.length)
		return { scores: { pronunciation: null, fluency: null }, problems: [] };

	// A one-word answer says less about the learner's speech than a long one.
	const weighted = (
		key: "fluencyScore" | "completenessScore" | "prosodyScore",
		include = replies,
	) => {
		const total = include.reduce((sum, { scored }) => sum + scored.length, 0);
		return total
			? include.reduce(
					(sum, { sample, scored }) => sum + clamp(sample[key]) * scored.length,
					0,
				) / total
			: 0;
	};
	const scored = replies.flatMap((reply) => reply.scored);
	const accuracy = average(scored.map(({ word }) => clamp(word.accuracyScore)));
	// Azure leaves prosody at zero when a clip is too short to judge.
	const rhythm = replies.filter(({ sample }) => sample.prosodyScore > 0);
	const prosody = weighted("prosodyScore", rhythm);
	const fluency = weighted("fluencyScore");

	const { groups, problems } = analyzeSounds(replies);
	const hesitations = replies.flatMap(({ sample, words }) =>
		findHesitations(sample, words),
	);
	const seconds = replies.reduce(
		(sum, { words }) => sum + talkingTime(words),
		0,
	);
	// Two or three words can be said at any speed. Judge longer replies.
	const longer = replies.filter((reply) => reply.scored.length >= 4);
	const paceWords = longer.reduce((sum, reply) => sum + reply.scored.length, 0);
	const paceSeconds = longer.reduce(
		(sum, { words }) => sum + talkingTime(words),
		0,
	);
	const [low, high] = COMFORTABLE_PACE[level];
	const pace =
		paceWords >= MIN_PACE_WORDS && paceSeconds > 0
			? {
					wordsPerMinute: Math.round((paceWords * 60) / paceSeconds),
					words: paceWords,
					low,
					high,
				}
			: undefined;

	const stumbles = hesitations.filter(({ kind }) => kind !== "pause").length;
	const steadiness = clamp(
		// Azure's fluency already accounts for silent breaks between words.
		fluency - Math.min(25, seconds ? (stumbles * 60 * 2.5) / seconds : 0),
	);
	const enough = scored.length >= MIN_SCORED_WORDS;
	const practiced = new Set(
		problems.flatMap(({ pronunciationTargets }) =>
			(pronunciationTargets ?? []).map(({ text }) => text.toLowerCase()),
		),
	);
	const clearWords = new Map<string, { text: string; score: number }>();
	for (const { sample, words } of replies)
		for (const located of words) {
			if (!located.span || !isScored(located)) continue;
			const text = sample.referenceText.slice(
				located.span.start,
				located.span.end,
			);
			const key = text.toLowerCase();
			const score = Math.round(located.word.accuracyScore);
			if (
				text.length > 4 &&
				score >= 90 &&
				!WEAK_FORMS.has(key) &&
				!practiced.has(key) &&
				score > (clearWords.get(key)?.score ?? 0)
			)
				clearWords.set(key, { text, score });
		}

	return {
		scores: {
			// Scripted Azure scores also weigh fluency and completeness. Fluency
			// is its own skill here, and a chat has no script to complete.
			pronunciation: enough
				? Math.round(rhythm.length ? accuracy * 0.7 + prosody * 0.3 : accuracy)
				: null,
			fluency: enough
				? Math.round(
						pace
							? steadiness * 0.65 +
									paceScore(pace.wordsPerMinute, low, high) * 0.35
							: steadiness,
					)
				: null,
		},
		problems,
		speech: {
			assessedReplies: replies.length,
			accuracy: Math.round(accuracy),
			fluency: Math.round(fluency),
			completeness: Math.round(weighted("completenessScore")),
			prosody: Math.round(prosody),
			clearWords: Array.from(clearWords.values())
				.sort((a, b) => b.score - a.score || b.text.length - a.text.length)
				.slice(0, 3),
			pace,
			sounds: groups.map(({ phoneme, status, count, score, words }) => ({
				phoneme,
				status,
				count,
				score,
				words: (status === "solid" ? [...words].reverse() : words)
					.slice(0, MAX_WORDS_PER_SOUND)
					.map(({ text }) => text),
			})),
			hesitations: hesitations.slice(0, MAX_HESITATIONS),
		},
	};
}
