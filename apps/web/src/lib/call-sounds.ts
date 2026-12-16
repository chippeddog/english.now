/** Root-mean-square level of an analyser's current waveform, scaled to 0..1. */
export function readAudioLevel(
	analyser: AnalyserNode | null,
	buffer: Uint8Array<ArrayBuffer> | null,
) {
	if (!analyser || !buffer) return 0;
	analyser.getByteTimeDomainData(buffer);
	let sum = 0;
	for (const value of buffer) {
		const sample = (value - 128) / 128;
		sum += sample * sample;
	}
	return Math.min(1, Math.sqrt(sum / buffer.length) * 4);
}
