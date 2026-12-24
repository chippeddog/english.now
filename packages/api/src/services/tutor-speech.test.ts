import { describe, expect, it } from "vitest";
import { FRAME_MS, MAX_SPEECH_MS, TutorSpeech } from "./tutor-speech";

const quiet = new Float32Array(320);
const speech = new Float32Array(320).fill(0.035);
function feed(turn: TutorSpeech, frame: Float32Array, ms: number) {
	let state: ReturnType<TutorSpeech["push"]> | undefined;
	for (let t = 0; t < ms; t += FRAME_MS) {
		state = turn.push(frame);
		if (state === "full") break;
	}
	return state;
}

describe("hold-to-talk microphone", () => {
	it("does not auto-send a held reply and ignores quick taps and silence", () => {
		const turn = new TutorSpeech();
		feed(turn, speech, 200);
		expect(feed(turn, quiet, 2000)).toBe("recording");
		expect(turn.take()?.length).toBe(2200 * 16);
		const tap = new TutorSpeech();
		feed(tap, speech, 80);
		expect(tap.take()).toBeNull();
		const silent = new TutorSpeech();
		feed(silent, quiet, 2000);
		expect(silent.take()).toBeNull();
	});
	it("bounds long recordings while respecting explicit release", () => {
		expect(feed(new TutorSpeech(), speech, MAX_SPEECH_MS)).toBe("full");
	});
});

describe("live microphone frames", () => {
	it("streams once during the turn and preserves the same audio as a complete recording", () => {
		const live = new TutorSpeech();
		const complete = new TutorSpeech();
		const streamed: number[] = [];
		for (const [frame, ms] of [
			[quiet, 1500],
			[speech, 560],
			[quiet, 700],
			[speech, 200],
			[quiet, 880],
		] as const) {
			for (let time = 0; time < ms; time += FRAME_MS) {
				complete.push(frame);
				live.push(frame);
				const chunk = live.drain();
				if (chunk) streamed.push(...chunk);
			}
			if (frame === speech) expect(streamed.length).toBeGreaterThan(0);
		}
		const tail = live.take();
		expect(tail).not.toBeNull();
		if (tail) streamed.push(...tail);
		expect(new Float32Array(streamed)).toEqual(complete.take());
	});
	it("keeps silence and accidental taps local and sends the remaining frames on release", () => {
		const held = new TutorSpeech();
		feed(held, quiet, 200);
		expect(held.drain()).toBeNull();
		const turn = new TutorSpeech();
		feed(turn, speech, 140);
		expect(turn.drain()).toBeNull();
		turn.push(speech);
		expect(turn.drain()).toHaveLength(160 * 16);
		expect(turn.drain()).toBeNull();
		feed(turn, speech, 40);
		expect(turn.take()).toHaveLength(40 * 16);
	});
	it("submits a held reply even if the last frame already streamed", () => {
		const turn = new TutorSpeech();
		feed(turn, speech, 200);
		expect(turn.drain()).toHaveLength(200 * 16);
		expect(turn.take()).toHaveLength(0);
		expect(turn.take()).toBeNull();
	});
});
