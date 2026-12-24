import { SpeechResampler } from "@english.now/api/services/speech-resampler";
import { FRAME_MS } from "@english.now/api/services/tutor-speech";

const PROCESSOR_NAME = "tutor-microphone";

const WORKLET_SOURCE = `
class TutorMicrophoneProcessor extends AudioWorkletProcessor {
	constructor() {
		super();
		this.chunk = new Float32Array(Math.round(sampleRate * ${FRAME_MS} / 1000));
		this.offset = 0;
	}

	process(inputs) {
		const channel = inputs[0] && inputs[0][0];
		if (!channel) return true;

		let index = 0;
		while (index < channel.length) {
			const count = Math.min(channel.length - index, this.chunk.length - this.offset);
			this.chunk.set(channel.subarray(index, index + count), this.offset);
			this.offset += count;
			index += count;

			if (this.offset === this.chunk.length) {
				this.port.postMessage(this.chunk, [this.chunk.buffer]);
				this.chunk = new Float32Array(Math.round(sampleRate * ${FRAME_MS} / 1000));
				this.offset = 0;
			}
		}
		return true;
	}
}

registerProcessor("${PROCESSOR_NAME}", TutorMicrophoneProcessor);
`;

const registrations = new WeakMap<AudioContext, Promise<void>>();

/** Load the recorder once per context. This needs no microphone permission. */
export function loadRecorder(ctx: AudioContext) {
	const current = registrations.get(ctx);
	if (current) return current;
	const url = URL.createObjectURL(
		new Blob([WORKLET_SOURCE], { type: "application/javascript" }),
	);
	const registration = ctx.audioWorklet
		.addModule(url)
		.finally(() => URL.revokeObjectURL(url));
	registrations.set(ctx, registration);
	registration.catch(() => registrations.delete(ctx));
	return registration;
}

export function speechPcm(samples: Float32Array) {
	const data = new DataView(new ArrayBuffer(samples.length * 2));
	for (const [index, value] of samples.entries()) {
		const sample = Math.max(-1, Math.min(1, value));
		data.setInt16(
			index * 2,
			sample < 0 ? sample * 0x8000 : sample * 0x7fff,
			true,
		);
	}
	return data.buffer;
}

/** Capture mono PCM locally. The worklet emits no sound to the speakers. */
export async function captureMicrophone(
	ctx: AudioContext,
	deviceId: string,
	signal: AbortSignal,
	onFrame: (frame: Float32Array) => void,
	onError: () => void,
) {
	const recorder = loadRecorder(ctx);
	const stream = await navigator.mediaDevices.getUserMedia({
		audio: {
			deviceId: deviceId ? { exact: deviceId } : undefined,
			channelCount: 1,
			echoCancellation: true,
			noiseSuppression: true,
			autoGainControl: true,
		},
	});
	const release = () => {
		for (const track of stream.getTracks()) track.stop();
	};
	try {
		await recorder;
	} catch (error) {
		release();
		throw error;
	}
	if (signal.aborted) {
		release();
		return;
	}
	signal.addEventListener("abort", release, { once: true });
	// Safari only allows audio to start once the page is recording.
	if (ctx.state !== "running") void ctx.resume().catch(() => {});
	const source = ctx.createMediaStreamSource(stream);
	const node = new AudioWorkletNode(ctx, PROCESSOR_NAME);
	signal.addEventListener(
		"abort",
		() => {
			node.port.close();
			source.disconnect();
			node.disconnect();
		},
		{ once: true },
	);
	for (const track of stream.getAudioTracks())
		track.addEventListener("ended", onError, { signal });
	node.addEventListener("processorerror", onError, { signal });
	const resampler = new SpeechResampler(ctx.sampleRate);
	node.port.onmessage = (event: MessageEvent<Float32Array>) => {
		if (!signal.aborted) onFrame(resampler.push(event.data));
	};
	source.connect(node);
	node.connect(ctx.destination);
	return stream;
}

/** Loudness of one microphone frame, from 0 (quiet room) to 1 (loud speech). */
export function loudness(samples: Float32Array) {
	let power = 0;
	for (const sample of samples) power += sample * sample;
	const decibels = 10 * Math.log10(power / samples.length + 1e-10);
	return Math.min(1, Math.max(0, (decibels + 50) / 38)) ** 1.5;
}
