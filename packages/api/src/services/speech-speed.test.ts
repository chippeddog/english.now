import { describe, expect, it } from "vitest";
import { liveSpeed, SpeechStretch, TUTOR_SPEEDS } from "./speech-speed";

const RATE = 24_000;
const tone = Float32Array.from(
	{ length: RATE * 2 },
	(_, i) => 0.5 * Math.sin((2 * Math.PI * 180 * i) / RATE),
);

function stretch(input: Float32Array, speed: number, chunk = input.length) {
	const stream = new SpeechStretch(RATE);
	const output: number[] = [];
	for (let i = 0; i < input.length; i += chunk)
		output.push(...stream.push(input.subarray(i, i + chunk), speed));
	output.push(...stream.flush(speed));
	return output;
}

function pitch(samples: number[]) {
	let crossings = 0;
	for (let i = 1; i < samples.length; i++)
		if ((samples[i - 1] ?? 0) < 0 && (samples[i] ?? 0) >= 0) crossings++;
	return (crossings * RATE) / samples.length;
}

describe("tutor speech speed", () => {
	it("changes the length but not the pitch, without clicks", () => {
		for (const speed of TUTOR_SPEEDS) {
			const output = stretch(tone, speed);
			expect(Math.abs(output.length / (tone.length / speed) - 1)).toBeLessThan(
				0.01,
			);
			expect(Math.abs(pitch(output) - 180)).toBeLessThan(4);
			const jumps = output
				.slice(1, -RATE / 50)
				.map((sample, i) => Math.abs(sample - (output[i] ?? 0)));
			expect(Math.max(...jumps)).toBeLessThan(0.04);
		}
	});
	it("gives the same audio for a stream as for a complete recording", () => {
		expect(stretch(tone, 0.75, 1234)).toEqual(stretch(tone, 0.75));
	});
	it("leaves normal speed untouched", () => {
		expect(new Float32Array(stretch(tone, 1))).toEqual(tone);
	});
	it("handles silence and speech shorter than one step", () => {
		expect(stretch(new Float32Array(RATE), 0.5).every((n) => n === 0)).toBe(
			true,
		);
		expect(stretch(tone.subarray(0, 100), 0.5)).toHaveLength(200);
		expect(stretch(new Float32Array(0), 0.5)).toHaveLength(0);
	});
	it("speeds up live speech without running out of it", () => {
		// Quarter-second chunks after a one-second head start, as measured.
		function play(seconds: number) {
			let end = 0.06;
			let gap = 0;
			for (let at = 0; at < seconds; at += 0.25) {
				const now = Math.max(0, at - 1);
				gap = Math.max(gap, now - end);
				end = Math.max(end, now);
				end += 0.25 / liveSpeed(1.25, end - now);
			}
			return { gap, speed: seconds / end };
		}
		expect(play(5).speed).toBeGreaterThan(1.12);
		expect(play(40).gap).toBe(0);
		expect(liveSpeed(0.5, 0)).toBe(0.5);
	});
});
