// Timing uses captured audio, independent of rendering and the sample rate.
export const FRAME_MS = 20;
export const MAX_SPEECH_MS = 60_000;

// Only a tap-to-talk recording needs local buffering. Hands-free input goes straight
// to the provider's speech detector, even during tutor playback.
export class TutorSpeech {
	private frames: Float32Array[] = [];
	private duration = 0;
	private heard = false;

	get durationMs() {
		return this.duration;
	}

	push(frame: Float32Array) {
		if (this.duration >= MAX_SPEECH_MS) return "full";
		if (!this.heard) {
			let power = 0;
			for (const sample of frame) power += sample * sample;
			this.heard = Math.sqrt(power / frame.length) >= 0.002;
		}
		this.frames.push(frame);
		this.duration += FRAME_MS;
		return this.duration >= MAX_SPEECH_MS ? "full" : "recording";
	}

	private read() {
		if (!this.heard || this.duration < 160) return null;
		const output = new Float32Array(
			this.frames.length * (this.frames[0]?.length ?? 0),
		);
		for (const [i, frame] of this.frames.entries())
			output.set(frame, i * frame.length);
		this.frames = [];
		return output;
	}

	drain() {
		return this.frames.length >= 2 ? this.read() : null;
	}

	// A valid turn may have sent all its frames. Only null means a silent
	// or accidental recording that should be discarded.
	take() {
		const remaining = this.read();
		this.frames = [];
		this.duration = 0;
		this.heard = false;
		return remaining;
	}
}
