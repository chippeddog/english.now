import { TUTOR_INPUT_RATE } from "@english.now/api/services/tutor-live";

const BYTES_PER_SECOND = TUTOR_INPUT_RATE * 2;
const LOOKBACK = BYTES_PER_SECOND * 2;
const MAX_CLIP = BYTES_PER_SECOND * 120;

// Gemini reports offsets on the input audio clock, including silence but
// excluding time the mic was muted. Keep a short look-back for detection and
// network delay. Only a detected utterance becomes a pronunciation recording.
export class LiveMicrophone {
	private chunks: Buffer[] = [];
	private position = 0;
	private first = 0;
	private startAt?: number;
	private lastEnd = 0;

	private offset(value: string | undefined, fallback: number) {
		const seconds = Number(value?.replace(/s$/, ""));
		const offset = Math.round(seconds * TUTOR_INPUT_RATE) * 2;
		return offset >= this.first && offset <= this.position ? offset : fallback;
	}

	push(chunk: Buffer) {
		this.position += chunk.length;
		this.chunks.push(chunk);
		const keep = this.startAt ?? this.position - LOOKBACK;
		let expired = 0;
		for (const frame of this.chunks) {
			if (this.first + frame.length > keep) break;
			this.first += frame.length;
			expired++;
		}
		if (expired) this.chunks.splice(0, expired);
		return this.position - this.first <= MAX_CLIP;
	}

	/**
	 * Resuming the same reply keeps the silence since its last clip, as far as
	 * the look-back reaches. The report measures those pauses.
	 */
	start(offset?: string, resuming = false) {
		const onset = this.offset(offset, this.position);
		this.startAt ??= Math.max(
			this.first,
			this.lastEnd,
			resuming ? 0 : onset - BYTES_PER_SECOND * 0.5,
		);
	}

	end(offset?: string) {
		if (this.startAt === undefined) return;
		const end = this.offset(offset, this.position);
		const clip = Buffer.concat(this.chunks).subarray(
			this.startAt - this.first,
			(end > this.startAt ? end : this.position) - this.first,
		);
		this.lastEnd = this.startAt + clip.length;
		this.startAt = undefined;
		return clip;
	}
}
