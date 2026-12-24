export const TUTOR_SPEEDS = [0.5, 0.75, 1, 1.25] as const;
export type TutorSpeed = (typeof TUTOR_SPEEDS)[number];

/**
 * Gemini sends speech about as fast as it is spoken, after a head start of
 * roughly a second. Playing faster uses that up, so ease back to normal speed
 * instead of leaving gaps. `ahead` is the seconds of speech left to play.
 */
export function liveSpeed(speed: number, ahead: number) {
	if (speed <= 1) return speed;
	return 1 + (speed - 1) * Math.min(1, Math.max(0, (ahead - 0.3) / 0.3));
}

/**
 * Changes the speed of speech without changing its pitch (WSOLA). Audio is
 * copied through unchanged, and when it drifts too far from the requested
 * speed, crossfades to the most similar waveform nearby.
 */
export class SpeechStretch {
	private input = new Float32Array(0);
	// Positions in `input`: where the requested speed wants to read next, and
	// where the audio already played continues.
	private target = 0;
	private next = 0;
	private readonly hop: number;
	private readonly search: number;
	private readonly stride: number;

	constructor(sampleRate: number) {
		this.hop = Math.round(sampleRate * 0.015);
		// Both directions together cover one period of a deep voice.
		this.search = Math.round(sampleRate * 0.008);
		// Comparing at 8 kHz is enough to line up speech.
		this.stride = Math.max(1, Math.round(sampleRate / 8000));
	}

	push(samples: Float32Array, speed: number) {
		const input = new Float32Array(this.input.length + samples.length);
		input.set(this.input);
		input.set(samples, this.input.length);
		this.input = input;

		const { hop, search } = this;
		const steps: Float32Array[] = [];
		while (Math.max(this.target + search, this.next) + hop < input.length) {
			const from = this.align();
			const step = input.slice(this.next, this.next + hop);
			if (from !== this.next)
				for (let i = 0; i < hop; i++) {
					const fade = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / hop);
					step[i] = (step[i] ?? 0) * (1 - fade) + (input[from + i] ?? 0) * fade;
				}
			steps.push(step);
			this.next = from + hop;
			this.target += hop * speed;
		}

		const used = Math.max(
			0,
			Math.floor(Math.min(this.target - search, this.next)),
		);
		this.input = input.slice(used);
		this.target -= used;
		this.next -= used;

		const output = new Float32Array(steps.length * hop);
		for (const [i, step] of steps.entries()) output.set(step, i * hop);
		return output;
	}

	/** The end of the speech, which `push` holds back to compare against. */
	flush(speed: number) {
		const left = Math.max(0, this.input.length - this.target) / speed;
		const silence = new Float32Array(2 * (this.hop + this.search));
		return this.push(silence, speed).slice(0, Math.round(left));
	}

	private align() {
		const target = Math.round(this.target);
		if (Math.abs(this.next - target) <= this.search) return this.next;
		let best = target;
		let top = this.similarity(target);
		for (
			let from = Math.max(0, target - this.search);
			from <= target + this.search;
			from += this.stride
		) {
			const score = this.similarity(from);
			if (score > top) {
				top = score;
				best = from;
			}
		}
		return best;
	}

	private similarity(from: number) {
		let product = 0;
		let power = 1e-9;
		for (let i = 0; i < this.hop; i += this.stride) {
			const sample = this.input[from + i] ?? 0;
			product += sample * (this.input[this.next + i] ?? 0);
			power += sample * sample;
		}
		return product / Math.sqrt(power);
	}
}
