import { execFile } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { promisify } from "node:util";
import { env } from "@english.now/env/server";
import * as sdk from "microsoft-cognitiveservices-speech-sdk";

const execFileAsync = promisify(execFile);

export type PhonemeResult = {
	phoneme: string;
	accuracyScore: number;
	offset?: number;
	duration?: number;
	/** What Azure heard in this spot, best match first. */
	spoken?: Array<{ phoneme: string; score: number }>;
};

export type WordResult = {
	word: string;
	accuracyScore: number;
	errorType:
		| "None"
		| "Omission"
		| "Insertion"
		| "Mispronunciation"
		| "UnexpectedBreak"
		| "MissingBreak"
		| "Monotone";
	phonemes: PhonemeResult[];
	syllables?: Array<{ letters: string; offset: number; duration: number }>;
	offset?: number;
	duration?: number;
};

export type PronunciationAssessmentResult = {
	accuracyScore: number;
	fluencyScore: number;
	/** Azure's own fluency, which allows for natural breaks between sentences. */
	spokenFluencyScore: number;
	completenessScore: number;
	prosodyScore: number;
	pronunciationScore: number;
	transcript: string;
	words: WordResult[];
};

type AzurePhoneme = {
	Phoneme: string;
	Offset?: number;
	Duration?: number;
	PronunciationAssessment: {
		AccuracyScore: number;
		NBestPhonemes?: Array<{ Phoneme: string; Score: number }>;
	};
};

type AzureSyllable = { Grapheme?: string; Offset: number; Duration: number };

type AzureWord = {
	Word: string;
	Offset?: number;
	Duration?: number;
	PronunciationAssessment: {
		AccuracyScore: number;
		ErrorType: string;
	};
	Phonemes?: AzurePhoneme[];
	Syllables?: AzureSyllable[];
};

// ─── Audio Conversion ─────────────────────────────────────────────────────────

const FFMPEG_TIMEOUT_MS = 30_000;
const AZURE_RECOGNITION_TIMEOUT_MS = 60_000;

async function convertWebmToWav(webmBuffer: Buffer): Promise<Buffer> {
	const tmpDir = os.tmpdir();
	const id = crypto.randomUUID();
	const inputPath = path.join(tmpDir, `${id}.webm`);
	const outputPath = path.join(tmpDir, `${id}.wav`);

	try {
		await fs.writeFile(inputPath, webmBuffer);

		await execFileAsync(
			"ffmpeg",
			[
				"-i",
				inputPath,
				"-ar",
				"16000",
				"-ac",
				"1",
				"-sample_fmt",
				"s16",
				outputPath,
				"-y",
			],
			{ timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024 },
		);

		return await fs.readFile(outputPath);
	} finally {
		await Promise.all([
			fs.rm(inputPath, { force: true }),
			fs.rm(outputPath, { force: true }),
		]);
	}
}

// ─── LCS-based word alignment ─────────────────────────────────────────────────

function normalizeWord(w: string): string {
	return w
		.toLowerCase()
		.replace(/[^a-z0-9']/g, "")
		.trim();
}

/**
 * Uses Longest Common Subsequence to align recognized words against
 * the reference text, producing Omission / Insertion tags that Azure's
 * continuous mode does not provide natively.
 */
function computeAlignedWords(
	referenceWords: string[],
	recognizedWords: string[],
	allWordResults: AzureWord[],
): AzureWord[] {
	const m = referenceWords.length;
	const n = recognizedWords.length;

	const cell = (r: number, c: number) => (dp[r] ?? [])[c] ?? 0;

	const dp: number[][] = Array.from({ length: m + 1 }, () =>
		new Array<number>(n + 1).fill(0),
	);
	for (let i = 1; i <= m; i++) {
		const row = dp[i];
		if (!row) continue;
		for (let j = 1; j <= n; j++) {
			if (referenceWords[i - 1] === recognizedWords[j - 1]) {
				row[j] = cell(i - 1, j - 1) + 1;
			} else {
				row[j] = Math.max(cell(i - 1, j), cell(i, j - 1));
			}
		}
	}

	type AlignOp =
		| { type: "match"; refIdx: number; recIdx: number }
		| { type: "delete"; refIdx: number }
		| { type: "insert"; recIdx: number };

	const aligned: AlignOp[] = [];
	let i = m;
	let j = n;
	while (i > 0 || j > 0) {
		if (i > 0 && j > 0 && referenceWords[i - 1] === recognizedWords[j - 1]) {
			aligned.unshift({ type: "match", refIdx: i - 1, recIdx: j - 1 });
			i--;
			j--;
		} else if (j > 0 && (i === 0 || cell(i, j - 1) >= cell(i - 1, j))) {
			aligned.unshift({ type: "insert", recIdx: j - 1 });
			j--;
		} else {
			aligned.unshift({ type: "delete", refIdx: i - 1 });
			i--;
		}
	}

	const result: AzureWord[] = [];
	for (const op of aligned) {
		if (op.type === "match") {
			const word = allWordResults[op.recIdx];
			if (word) result.push(word);
		} else if (op.type === "delete") {
			result.push({
				Word: referenceWords[op.refIdx] ?? "",
				PronunciationAssessment: {
					AccuracyScore: 0,
					ErrorType: "Omission",
				},
			});
		} else {
			const word = allWordResults[op.recIdx];
			if (!word) continue;
			result.push({
				...word,
				PronunciationAssessment: {
					...word.PronunciationAssessment,
					ErrorType: "Insertion",
				},
			});
		}
	}

	for (const word of result) {
		if (
			word.PronunciationAssessment.AccuracyScore < 60 &&
			word.PronunciationAssessment.ErrorType === "None"
		) {
			word.PronunciationAssessment.ErrorType = "Mispronunciation";
		}
	}

	return result;
}

function toWordResult(w: AzureWord, detailed: boolean): WordResult {
	return {
		word: w.Word,
		accuracyScore: w.PronunciationAssessment?.AccuracyScore ?? 0,
		errorType: (w.PronunciationAssessment?.ErrorType ??
			"None") as WordResult["errorType"],
		offset: w.Offset,
		duration: w.Duration,
		phonemes: (w.Phonemes ?? []).map((p) => ({
			phoneme: p.Phoneme,
			accuracyScore: p.PronunciationAssessment?.AccuracyScore ?? 0,
			offset: p.Offset,
			duration: p.Duration,
			...(detailed && {
				spoken: p.PronunciationAssessment?.NBestPhonemes?.map((heard) => ({
					phoneme: heard.Phoneme,
					score: heard.Score,
				})),
			}),
		})),
		...(detailed && {
			syllables: w.Syllables?.map((s) => ({
				letters: s.Grapheme ?? "",
				offset: s.Offset,
				duration: s.Duration,
			})),
		}),
	};
}

// ─── Assessment (continuous mode) ─────────────────────────────────────────────

/**
 * `detailed` adds the sounds Azure heard and the letters of each syllable.
 * Leave it off where every word result is stored.
 */
export async function assessPronunciation(
	audioBuffer: Buffer,
	referenceText: string,
	{ detailed = false } = {},
): Promise<PronunciationAssessmentResult> {
	if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION) {
		throw new Error("PRONUNCIATION_ASSESSMENT_UNAVAILABLE");
	}

	const wavBuffer = await convertWebmToWav(audioBuffer);

	const speechConfig = sdk.SpeechConfig.fromSubscription(
		env.AZURE_SPEECH_KEY,
		env.AZURE_SPEECH_REGION,
	);
	speechConfig.speechRecognitionLanguage = "en-US";
	speechConfig.setProperty(
		sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs,
		"1500",
	);

	// In continuous mode enableMiscue is NOT supported by the service.
	// We compute Omission / Insertion post-hoc via LCS alignment.
	const pronunciationConfig = new sdk.PronunciationAssessmentConfig(
		referenceText,
		sdk.PronunciationAssessmentGradingSystem.HundredMark,
		sdk.PronunciationAssessmentGranularity.Phoneme,
		false,
	);
	pronunciationConfig.enableProsodyAssessment = true;
	if (detailed) pronunciationConfig.nbestPhonemeCount = 5;

	const audioConfig = sdk.AudioConfig.fromWavFileInput(wavBuffer);
	const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
	pronunciationConfig.applyTo(recognizer);

	const refWords = referenceText
		.split(/\s+/)
		.map(normalizeWord)
		.filter((w) => w.length > 0);

	return new Promise<PronunciationAssessmentResult>(
		(resolvePromise, rejectPromise) => {
			let settled = false;
			const timeout = setTimeout(() => {
				if (settled) return;
				settled = true;
				try {
					recognizer.close();
				} catch {}
				rejectPromise(new Error("Speech recognition timed out"));
			}, AZURE_RECOGNITION_TIMEOUT_MS);
			const resolve = (value: PronunciationAssessmentResult) => {
				if (settled) return;
				settled = true;
				clearTimeout(timeout);
				resolvePromise(value);
			};
			const reject = (error: unknown) => {
				if (settled) return;
				settled = true;
				clearTimeout(timeout);
				rejectPromise(error);
			};

			const allAzureWords: AzureWord[] = [];
			const recognizedStrList: string[] = [];
			const prosodyScores: number[] = [];
			const segments: Array<{ fluency: number; duration: number }> = [];
			const durations: number[] = [];
			let startOffset = 0;
			let endOffset = 0;

			recognizer.recognized = (_s, e) => {
				if (e.result.reason !== sdk.ResultReason.RecognizedSpeech) return;

				try {
					const jsonStr = e.result.properties.getProperty(
						sdk.PropertyId.SpeechServiceResponse_JsonResult,
					);
					if (!jsonStr) return;

					const json = JSON.parse(jsonStr);
					const nBest = json?.NBest?.[0];
					if (!nBest?.Words) return;

					for (const w of nBest.Words as AzureWord[]) {
						recognizedStrList.push(normalizeWord(w.Word));
						allAzureWords.push(w);
					}

					if (nBest.PronunciationAssessment?.ProsodyScore != null) {
						prosodyScores.push(nBest.PronunciationAssessment.ProsodyScore);
					}
					if (nBest.PronunciationAssessment?.FluencyScore != null) {
						segments.push({
							fluency: nBest.PronunciationAssessment.FluencyScore,
							duration: json.Duration ?? 0,
						});
					}

					if (startOffset === 0 && nBest.Words.length > 0) {
						startOffset = nBest.Words[0].Offset;
					}
					if (nBest.Words.length > 0) {
						const last = nBest.Words[nBest.Words.length - 1];
						endOffset = last.Offset + last.Duration + 100_000;
					}
				} catch (err) {
					console.error("[pronunciation-assessment] parse error:", err);
				}
			};

			recognizer.canceled = (_s, e) => {
				if (e.reason === sdk.CancellationReason.Error) {
					recognizer.close();
					reject(new Error(`Speech recognition cancelled: ${e.errorDetails}`));
				}
			};

			recognizer.sessionStopped = () => {
				recognizer.stopContinuousRecognitionAsync(
					() => {
						recognizer.close();

						try {
							const alignedWords = computeAlignedWords(
								refWords,
								recognizedStrList,
								allAzureWords,
							);

							const nonInsertion = alignedWords.filter(
								(w) => w.PronunciationAssessment.ErrorType !== "Insertion",
							);

							const accuracyScores = nonInsertion.map(
								(w) => w.PronunciationAssessment.AccuracyScore ?? 0,
							);
							const accuracyScore =
								accuracyScores.length > 0
									? accuracyScores.reduce((a, b) => a + b, 0) /
										accuracyScores.length
									: 0;

							const prosodyScore =
								prosodyScores.length > 0
									? prosodyScores.reduce((a, b) => a + b, 0) /
										prosodyScores.length
									: 0;

							let validWordCount = 0;
							for (const w of alignedWords) {
								if (
									w.PronunciationAssessment.ErrorType === "None" &&
									(w.PronunciationAssessment.AccuracyScore ?? 0) >= 0
								) {
									validWordCount++;
									durations.push((w.Duration ?? 0) + 100_000);
								}
							}

							const fluencyScore =
								startOffset > 0
									? (durations.reduce((a, b) => a + b, 0) /
											(endOffset - startOffset)) *
										100
									: 0;

							const completenessScore = Math.min(
								100,
								nonInsertion.length > 0
									? (validWordCount / nonInsertion.length) * 100
									: 0,
							);

							const spokenTime = segments.reduce((n, s) => n + s.duration, 0);
							const spokenFluencyScore = spokenTime
								? segments.reduce((n, s) => n + s.fluency * s.duration, 0) /
									spokenTime
								: fluencyScore;

							// Microsoft's scoring formula for scripted (read-aloud) scenario
							const sorted = [
								accuracyScore,
								prosodyScore,
								completenessScore,
								fluencyScore,
							]
								.filter((s) => !Number.isNaN(s) && s >= 0)
								.sort((a, b) => a - b);

							const s = (idx: number) => sorted[idx] ?? 0;
							let pronunciationScore = 0;
							if (sorted.length >= 4) {
								pronunciationScore =
									s(0) * 0.4 + s(1) * 0.2 + s(2) * 0.2 + s(3) * 0.2;
							} else if (sorted.length === 3) {
								pronunciationScore = s(0) * 0.6 + s(1) * 0.2 + s(2) * 0.2;
							} else if (sorted.length === 2) {
								pronunciationScore = s(0) * 0.6 + s(1) * 0.4;
							}

							resolve({
								accuracyScore: Math.round(accuracyScore),
								fluencyScore: Math.round(fluencyScore),
								spokenFluencyScore: Math.round(spokenFluencyScore),
								completenessScore: Math.round(completenessScore),
								prosodyScore: Math.round(prosodyScore),
								pronunciationScore: Math.round(pronunciationScore),
								transcript: recognizedStrList.join(" "),
								words: alignedWords.map((w) => toWordResult(w, detailed)),
							});
						} catch (err) {
							reject(err);
						}
					},
					(err) => {
						recognizer.close();
						reject(new Error(`Failed to stop recognition: ${err}`));
					},
				);
			};

			recognizer.startContinuousRecognitionAsync(
				() => {},
				(err) => {
					recognizer.close();
					reject(new Error(`Failed to start continuous recognition: ${err}`));
				},
			);
		},
	);
}
