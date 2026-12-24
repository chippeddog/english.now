import { describe, expect, it } from "vitest";
import {
	buildSpeechReport,
	checkDrill,
	type SpeechSample,
	type SpokenWord,
} from "./speech-report";

const ticks = (seconds: number) => Math.round(seconds * 10_000_000);

/** `th:31>t100` is a "th" that scored 31 where Azure heard a perfect "t". */
function word(
	text: string,
	start: number,
	seconds: number,
	accuracyScore: number,
	sounds = "",
	syllables?: Array<[letters: string, start: number, seconds: number]>,
): SpokenWord {
	const phonemes = sounds.split(" ").filter(Boolean);
	return {
		word: text,
		errorType: "None",
		accuracyScore,
		offset: ticks(start),
		duration: ticks(seconds),
		syllables: syllables?.map(([letters, offset, duration]) => ({
			letters,
			offset: ticks(offset),
			duration: ticks(duration),
		})),
		phonemes: phonemes.map((entry, index) => {
			const [, phoneme = "", score, at, heard, heardScore] =
				/^(\w+):(\d+)(?:@([\d.]+))?(?:>([a-z]+)(\d+))?$/.exec(entry) ?? [];
			return {
				phoneme,
				accuracyScore: Number(score),
				offset: ticks(at ? Number(at) : start + (seconds / 8) * index),
				duration: ticks(0.03),
				spoken: heard
					? [{ phoneme: heard, score: Number(heardScore) }]
					: [{ phoneme, score: 100 }],
			};
		}),
	};
}

function sample(
	referenceText: string,
	words: SpokenWord[],
	messageId = "reply",
): SpeechSample {
	return {
		messageId,
		referenceText,
		words,
		fluencyScore: 90,
		completenessScore: 100,
		prosodyScore: 80,
	};
}

/** Every word clear, half a second long, with a tenth between them. */
function clearSpeech(text: string, messageId?: string) {
	const spoken = text.match(/[\p{L}’']+/gu) ?? [];
	return sample(
		text,
		spoken.map((term, index) => word(term.toLowerCase(), index * 0.6, 0.5, 98)),
		messageId,
	);
}

const targets = (report: ReturnType<typeof buildSpeechReport>) =>
	report.problems.map((problem) => ({
		phoneme: problem.phoneme,
		heardAs: problem.heardAs,
		words: problem.pronunciationTargets?.map(
			({ text, highlightIndex = 0, highlightEndIndex = -1 }) =>
				`${text.slice(0, highlightIndex)}[${text.slice(
					highlightIndex,
					highlightEndIndex + 1,
				)}]${text.slice(highlightEndIndex + 1)}`,
		),
	}));

describe("speech report", () => {
	// Scores and times Azure returned for a French voice.
	const french = sample(
		"I think three hospitals helped. The hospital was near.",
		[
			word("i", 0.11, 0.02, 80, "ay:80"),
			word("think", 0.14, 0.39, 82, "th:31>t100 ih:78 ng:60 k:70"),
			word("three", 6.28, 0.31, 70, "th:55 r:61 iy:100"),
			word("hospitals", 6.7, 0.7, 82),
			word("helped", 7.03, 0.27, 94, "h:24>r100 eh:96 l:100 p:75 t:0"),
			word("the", 7.4, 0.11, 88, "dh:80 ax:69"),
			word(
				"hospital",
				7.6,
				0.7,
				82,
				"h:10@7.6>uw90 aa:80@7.65 s:78@7.7 p:100@7.8 ih:100@7.9 t:100@7.98 ax:82@8.1 l:94@8.2",
				[
					["hos", 7.6, 0.19],
					["pi", 7.8, 0.17],
					["tal", 7.98, 0.32],
				],
			),
			word("was", 8.4, 0.2, 90, "w:90 ax:90 z:90"),
			word("near", 8.7, 0.3, 90, "n:90 ih:90 r:20"),
		],
	);

	it("names the sound behind the words and what came out instead", () => {
		const report = buildSpeechReport([french], "B1");
		expect(targets(report)).toEqual([
			{ phoneme: "h", heardAs: undefined, words: ["[h]ospital", "[h]elped"] },
			{ phoneme: "th", heardAs: "t", words: ["[th]ink", "[th]ree"] },
		]);
		const [, th] = report.problems;
		expect(th).toMatchObject({
			type: "pronunciation",
			criterion: "sounds",
			title: "/θ/",
			explanation: expect.stringContaining("/t/"),
		});
	});

	it("points at the word in the transcript and in the recording", () => {
		const [dropped] = buildSpeechReport([french], "B1").problems;
		const [hospital] = dropped?.pronunciationTargets ?? [];
		const span = hospital?.transcriptSpan;
		// The second "hospital", not the start of "hospitals".
		expect(span?.start).toBe(french.referenceText.lastIndexOf("hospital"));
		expect(french.referenceText.slice(span?.start, span?.end)).toBe("hospital");
		expect(hospital?.audio).toEqual({ start: 7.5, end: 8.45 });
	});

	it("shows every sound it corrects as weak on the map", () => {
		const report = buildSpeechReport([french], "B1");
		const status = Object.fromEntries(
			(report.speech?.sounds ?? []).map((s) => [s.phoneme, s.status]),
		);
		for (const { phoneme } of report.problems)
			expect(status[phoneme ?? ""]).toBe("weak");
		// One "p" in one word is neither a strength nor a problem.
		expect(status.y).toBeUndefined();
		expect(status.s).toBe("unclear");
	});

	it("teaches one sound per word and doubts a word that is entirely off", () => {
		const report = buildSpeechReport(
			[
				sample("Healthy weather, wealthy brother.", [
					// Nearly nothing matched, so the transcript may be wrong.
					word("healthy", 0, 0.4, 1, "h:0 eh:0>ae100 l:1 th:2>t100 iy:0"),
					word("weather", 0.5, 0.4, 70, "w:90 eh:80 dh:20>d100 ax:90 r:9"),
					word("wealthy", 1, 0.4, 70, "w:90 eh:80 l:90 th:20>t100 iy:90"),
					word("brother", 1.5, 0.4, 70, "b:10 r:90 ah:80 dh:30>d100 ax:90 r:9"),
				]),
			],
			"B1",
		);
		expect(targets(report)).toEqual([
			{
				phoneme: "th",
				heardAs: "t",
				words: ["Heal[th]y", "weal[th]y"],
			},
			{ phoneme: "dh", heardAs: "d", words: ["wea[th]er", "bro[th]er"] },
		]);
	});

	it("doesn't mark accents, weak forms or a single low score as mistakes", () => {
		const report = buildSpeechReport(
			[
				sample("Water for her car, right after a late start to the bed.", [
					word("water", 0, 0.4, 90, "w:90 ao:90 t:5 ax:90 r:0"),
					word("for", 0.5, 0.2, 80, "f:20 ax:10 r:0"),
					word("her", 0.8, 0.2, 80, "h:20 er:10"),
					word("car", 1.1, 0.3, 90, "k:90 aa:90 r:0"),
					word("right", 1.5, 0.3, 90, "r:90 ay:90 t:0"),
					word("after", 1.9, 0.3, 90, "ae:90 f:90 t:90 ax:90 r:0"),
					word("late", 2.3, 0.3, 90, "l:90 ey:90 t:0"),
					word("start", 2.7, 0.3, 90, "s:90 t:90 aa:90 r:0 t:0"),
					word("to", 3.1, 0.1, 80, "t:10 ax:10"),
					word("the", 3.3, 0.1, 80, "dh:90 ax:0"),
					word("bed", 3.5, 0.3, 80, "b:20 eh:90 d:0"),
				]),
			],
			"B1",
		);
		expect(report.problems).toEqual([]);
		expect(
			report.speech?.sounds?.filter(({ status }) => status !== "unclear"),
		).toEqual([]);
	});

	it("counts a faded vowel in a longer word only when another one replaced it", () => {
		const vowels = (heard = "") =>
			targets(
				buildSpeechReport(
					[
						sample("Every recipe needs a big ship.", [
							word("every", 0, 0.4, 80, `eh:90 v:90 r:90 iy:20${heard}`),
							word(
								"recipe",
								0.5,
								0.4,
								80,
								`r:90 eh:90 s:90 p:90 iy:25${heard}`,
							),
							word("needs", 1, 0.3, 90, "n:90 iy:90 d:90 z:90"),
							word("a", 1.4, 0.1, 90, "ax:90"),
							word("big", 1.6, 0.3, 90, "b:90 ih:20 g:90"),
							word("ship", 2, 0.3, 90, "sh:90 ih:30 p:90"),
						]),
					],
					"B1",
				),
			).map(({ phoneme, words }) => [phoneme, words]);
		const short = ["ih", ["b[i]g", "sh[i]p"]];
		expect(vowels()).toEqual([short]);
		expect(vowels(">ih100")).toEqual([["iy", ["Ever[y]", "recip[e]"]], short]);
	});

	it("highlights the letters that spell the sound", () => {
		const highlight = (text: string, sounds: string) =>
			targets(
				buildSpeechReport(
					[sample(text, [word(text, 0, 0.5, 80, sounds)])],
					"B1",
				),
			)[0]?.words?.[0];
		expect(highlight("because", "b:90 ih:90 k:90 ao:20>ow100 z:90")).toBe(
			"bec[au]se",
		);
		expect(highlight("nice", "n:90 ay:20>ey100 s:90")).toBe("n[i]ce");
		expect(
			highlight("thirteenth", "th:90 er:90 t:90 iy:90 n:90 th:9>t100"),
		).toBe("thirteen[th]");
		expect(
			highlight("company", "k:90 ah:9>ae100 m:90 p:90 ax:90 n:90 iy:90"),
		).toBe("c[o]mpany");
	});

	it("finds pauses, fillers and repeats in the learner's own words", () => {
		const text = "Um, I want to, to work. I very, very like big company.";
		const report = buildSpeechReport(
			[
				sample(text, [
					word("um", 0, 0.4, 80),
					word("i", 0.5, 0.1, 90),
					word("want", 0.7, 0.2, 90),
					word("to", 1, 0.2, 90),
					word("to", 2.4, 0.2, 90),
					word("work", 2.7, 0.3, 90),
					// A breath between two sentences isn't a hesitation.
					word("i", 5, 0.1, 90),
					word("very", 5.2, 0.2, 90),
					word("very", 5.5, 0.2, 90),
					word("like", 5.8, 0.2, 90),
					word("big", 7.5, 0.2, 90),
					word("company", 7.8, 0.5, 90),
				]),
			],
			"B1",
		);
		expect(
			report.speech?.hesitations?.map(({ kind, start, end, seconds }) => [
				kind,
				text.slice(start, end),
				seconds,
			]),
		).toEqual([
			["filler", "Um", undefined],
			["repeat", "to, to", undefined],
			["pause", ", ", 1.2],
			["pause", " ", 1.5],
		]);
	});

	it("measures pace once there is enough speech and compares it to the level", () => {
		const line =
			"we moved to a new flat last month and the street is quiet at night";
		const slow = clearSpeech(line);
		const pace = (level: "A1" | "C1", samples = [slow, clearSpeech(line)]) =>
			buildSpeechReport(samples, level);
		expect(pace("A1").speech?.pace).toEqual({
			wordsPerMinute: 101,
			words: 30,
			low: 70,
			high: 120,
		});
		// The same speech is relaxed for a beginner and slow for an advanced learner.
		expect(pace("A1").scores.fluency).toBeGreaterThan(
			pace("C1").scores.fluency ?? 100,
		);
		expect(pace("A1", [slow]).speech?.pace).toBeUndefined();
	});

	it("needs a few words before it gives a score", () => {
		const report = buildSpeechReport([clearSpeech("Yes, I agree.")], "B1");
		expect(report.scores).toEqual({ pronunciation: null, fluency: null });
		expect(report.speech?.assessedReplies).toBe(1);
		expect(buildSpeechReport([], "B1").speech).toBeUndefined();
		const missed = clearSpeech("Nothing was heard.");
		for (const item of missed.words) item.errorType = "Omission";
		expect(buildSpeechReport([missed], "B1").speech).toBeUndefined();
	});
});

describe("sound drill", () => {
	const drill = ["Thursday", "healthy", "think"];

	it("judges the sound in every word, not the word itself", () => {
		const result = checkDrill("th", drill, [
			word("thursday", 0, 0.5, 45, "th:92 er:10"),
			word("healthy", 1, 0.5, 90, "h:99 eh:99 l:99 th:20>t100 iy:99"),
			word("think", 2, 0.5, 90, "th:55 ih:99"),
		]);
		expect(result).toEqual([
			{ text: "Thursday", said: true, clear: true, heardAs: undefined },
			{ text: "healthy", said: true, clear: false, heardAs: "t" },
			{ text: "think", said: true, clear: false, heardAs: undefined },
		]);
	});

	it("reports words that were skipped and ignores extra ones", () => {
		const extra = { ...word("um", 0, 0.2, 90), errorType: "Insertion" };
		const skipped = { ...word("healthy", 0, 0, 0), errorType: "Omission" };
		expect(
			checkDrill("th", drill, [
				extra,
				word("thursday", 0, 0.5, 90, "th:92"),
				skipped,
				word("think", 2, 0.5, 90, "th:90"),
			]),
		).toMatchObject([
			{ said: true, clear: true },
			{ said: false, clear: false },
			{ said: true, clear: true },
		]);
		expect(checkDrill("th", drill, []).every(({ said }) => !said)).toBe(true);
	});

	it("matches words however the apostrophe is written", () => {
		expect(
			checkDrill("z", ["Doesn’t"], [word("doesn't", 0, 0.5, 90, "z:90")]),
		).toMatchObject([{ said: true, clear: true }]);
	});
});
