import { describe, expect, it } from "vitest";
import { SpeechResampler } from "./speech-resampler";
import { TUTOR_INPUT_RATE } from "./tutor-live";
import { FRAME_MS } from "./tutor-speech";

function tone(rate: number, frequency: number, frame: number) {
	const length = (rate * FRAME_MS) / 1000;
	return Float32Array.from({ length }, (_, i) =>
		Math.sin((2 * Math.PI * frequency * (frame * length + i)) / rate),
	);
}

describe.each([44100, 48000])("live microphone at %i Hz", (rate) => {
	it("keeps a continuous waveform through packet boundaries at 16 kHz", () => {
		const converter = new SpeechResampler(rate);
		const frequency = 1777;
		let worst = 0;
		// The symmetric low-pass filter has a fixed group delay.
		const delay = (Math.ceil((12 * rate) / TUTOR_INPUT_RATE) + 1) / rate;
		for (let frame = 0; frame < 6; frame++) {
			const output = converter.push(tone(rate, frequency, frame));
			expect(output).toHaveLength(320);
			for (const [i, value] of output.entries()) {
				const index = frame * output.length + i;
				if (index < 26) continue;
				const expected = Math.sin(
					2 * Math.PI * frequency * (index / TUTOR_INPUT_RATE - delay),
				);
				worst = Math.max(worst, Math.abs(value - expected));
			}
		}
		expect(worst).toBeLessThan(0.001);
	});

	it("attenuates higher frequencies before they can alias into speech", () => {
		const converter = new SpeechResampler(rate);
		converter.push(tone(rate, 11000, 0));
		const output = converter.push(tone(rate, 11000, 1));
		expect(Math.max(...output.map(Math.abs))).toBeLessThan(0.005);
	});
});
