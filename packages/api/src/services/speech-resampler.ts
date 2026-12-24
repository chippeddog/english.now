import { TUTOR_INPUT_RATE } from "./tutor-live";
import { FRAME_MS } from "./tutor-speech";

// Each worklet packet covers 20 ms, so it always yields 320 samples, even
// with a 44.1 kHz device. Precompute a windowed sinc filter for each sample
// position. This removes frequencies above the speech band before decimation
// and avoids the uneven sample spacing of rounding to whole input samples.
const FRAME_SAMPLES = (TUTOR_INPUT_RATE * FRAME_MS) / 1000;

export class SpeechResampler {
	private readonly buffer: Float32Array;
	private readonly filters: { start: number; taps: Float32Array }[];
	private readonly history: number;

	constructor(sampleRate: number) {
		const length = Math.round((sampleRate * FRAME_MS) / 1000);
		const ratio = length / FRAME_SAMPLES;
		const radius = Math.ceil(12 * ratio);
		this.history = 2 * radius;
		this.buffer = new Float32Array(this.history + length);
		const cutoff = 0.9 / Math.max(1, ratio);
		this.filters = Array.from({ length: FRAME_SAMPLES }, (_, i) => {
			const position = i * ratio;
			const start = Math.floor(position);
			const taps = Float32Array.from({ length: this.history }, (_, k) => {
				const distance = start + k + 1 - radius - position;
				const x = Math.PI * cutoff * distance;
				const window = 0.5 + 0.5 * Math.cos((Math.PI * distance) / radius);
				return cutoff * window * (x === 0 ? 1 : Math.sin(x) / x);
			});
			return { start, taps };
		});
	}

	push(frame: Float32Array) {
		if (frame.length === FRAME_SAMPLES) return frame;
		this.buffer.set(frame, this.history);
		const samples = new Float32Array(FRAME_SAMPLES);
		for (const [i, { start, taps }] of this.filters.entries()) {
			let sum = 0;
			for (let j = 0; j < taps.length; j++)
				sum += (this.buffer[start + j] ?? 0) * (taps[j] ?? 0);
			samples[i] = sum;
		}
		// Carry less than two milliseconds across packets for continuous audio.
		this.buffer.copyWithin(0, frame.length);
		return samples;
	}
}
