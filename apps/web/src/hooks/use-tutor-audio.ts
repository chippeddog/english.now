import {
	liveSpeed,
	SpeechStretch,
	TUTOR_SPEEDS,
	type TutorSpeed,
} from "@english.now/api/services/speech-speed";
import { TUTOR_OUTPUT_RATE } from "@english.now/api/services/tutor-live";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { TutorMessage } from "./use-tutor-messages";

/** The message being spoken before it has been saved. */
export const LIVE_REPLY = "live-reply";

const SPEED_KEY = "conversation:speechSpeed";

// Safari only lets audio start during a tap. The tap that starts a session
// unlocks the sound for the tutor's first words on the next page.
let unlocked: AudioContext | undefined;

export function unlockTutorAudio() {
	try {
		unlocked ??= new AudioContext();
		void unlocked.resume().catch(() => {});
	} catch {
		// Captions are still available without audio output.
	}
}

export function useTutorAudio(tutorId: string) {
	const { t } = useTranslation("app");
	const context = useRef<AudioContext | null>(null);
	const sources = useRef(new Set<AudioBufferSourceNode>());
	const liveGain = useRef<GainNode | null>(null);
	const nextTime = useRef(0);
	const streaming = useRef(false);
	const stretch = useRef<SpeechStretch | null>(null);
	const request = useRef<AbortController | null>(null);
	const cache = useRef(new Map<string, ArrayBuffer>());
	const [active, setActive] = useState<{
		id: string;
		loading: boolean;
		live?: boolean;
	}>();
	const [speed, setSpeed] = useState<TutorSpeed>(1);
	useEffect(() => {
		const preference = Number(localStorage.getItem(SPEED_KEY));
		const saved = TUTOR_SPEEDS.find((option) => option === preference);
		if (saved) setSpeed(saved);
	}, []);

	function changeSpeed(value: TutorSpeed) {
		setSpeed(value);
		localStorage.setItem(SPEED_KEY, String(value));
	}

	// Unlock once, during a mic, send or replay gesture. Reuse the context for
	// both capture and asynchronous replies, including on mobile browsers.
	const prepare = useCallback(() => {
		if (!context.current) {
			context.current = unlocked ?? new AudioContext();
			unlocked = undefined;
		}
		const ctx = context.current;
		if (ctx.state !== "running") void ctx.resume().catch(() => {});
		return ctx;
	}, []);

	const stop = useCallback(() => {
		request.current?.abort();
		request.current = null;
		streaming.current = false;
		nextTime.current = 0;
		// Cutting a voiced sample straight to zero clicks. Fade the whole
		// live queue together, including chunks already scheduled ahead.
		const gain = liveGain.current;
		liveGain.current = null;
		const now = gain?.context.currentTime ?? 0;
		const fade = gain?.context.state === "running" ? 0.006 : 0;
		if (gain && fade) {
			gain.gain.setValueAtTime(1, now);
			gain.gain.linearRampToValueAtTime(0, now + fade);
		}
		let remaining = sources.current.size;
		if (!fade || !remaining) gain?.disconnect();
		for (const source of sources.current) {
			source.onended = () => {
				source.disconnect();
				if (--remaining === 0) gain?.disconnect();
			};
			source.stop(now + fade);
			if (!fade) source.disconnect();
		}
		sources.current.clear();
		setActive(undefined);
	}, []);

	useEffect(
		() => () => {
			stop();
			void context.current?.close();
			context.current = null;
		},
		[stop],
	);

	// Schedule PCM on the audio clock as soon as it arrives. Keep a small
	// initial cushion for network jitter, without waiting for the full response.
	const startStream = useCallback(
		(enabled: boolean) => {
			stop();
			if (!enabled) return;
			try {
				const ctx = prepare();
				liveGain.current = ctx.createGain();
				liveGain.current.connect(ctx.destination);
				stretch.current =
					speed === 1 ? null : new SpeechStretch(TUTOR_OUTPUT_RATE);
				streaming.current = true;
			} catch {
				// Captions are still available without audio output.
			}
		},
		[prepare, stop, speed],
	);

	const schedule = useCallback((samples: Float32Array) => {
		const ctx = context.current;
		if (!ctx || !liveGain.current || ctx.state !== "running" || !samples.length)
			return;
		const buffer = ctx.createBuffer(1, samples.length, TUTOR_OUTPUT_RATE);
		buffer.getChannelData(0).set(samples);
		const player = ctx.createBufferSource();
		player.buffer = buffer;
		player.connect(liveGain.current);
		player.onended = () => {
			sources.current.delete(player);
			player.disconnect();
			if (!sources.current.size) setActive(undefined);
		};
		if (!sources.current.size)
			setActive({ id: LIVE_REPLY, loading: false, live: true });
		sources.current.add(player);
		// A substantial first packet already carries enough audio to absorb
		// jitter. Use the longer buffer for tiny packets or after a stall.
		const lead = !nextTime.current && buffer.duration >= 0.12 ? 0.02 : 0.06;
		const start =
			nextTime.current > ctx.currentTime
				? nextTime.current
				: ctx.currentTime + lead;
		player.start(start);
		nextTime.current = start + buffer.duration;
	}, []);

	const enqueue = useCallback(
		(pcm: ArrayBuffer) => {
			const ctx = context.current;
			if (!streaming.current || ctx?.state !== "running") return;
			const samples = Float32Array.from(
				new Int16Array(pcm),
				(sample) => sample / 32768,
			);
			const ahead = nextTime.current - ctx.currentTime;
			schedule(
				stretch.current?.push(samples, liveSpeed(speed, ahead)) ?? samples,
			);
		},
		[schedule, speed],
	);

	const endStream = useCallback(
		(id: string) => {
			if (!streaming.current) return;
			if (stretch.current) schedule(stretch.current.flush(speed));
			streaming.current = false;
			setActive(
				sources.current.size ? { id, loading: false, live: true } : undefined,
			);
		},
		[schedule, speed],
	);

	const play = useCallback(
		async (message: TutorMessage) => {
			stop();
			const controller = new AbortController();
			request.current = controller;
			const key = message.audioUrl ?? `${tutorId}:${message.content}`;
			setActive({ id: message.id, loading: true });
			try {
				const ctx = prepare();
				let data = cache.current.get(key);
				if (!data) {
					const signal = AbortSignal.any([
						controller.signal,
						AbortSignal.timeout(20_000),
					]);
					const response = message.audioUrl
						? await fetch(message.audioUrl, { signal })
						: await fetch(`${env.VITE_SERVER_URL}/api/conversation/speak`, {
								method: "POST",
								credentials: "include",
								headers: {
									"Content-Type": "application/json",
									Accept: "audio/mpeg",
								},
								body: JSON.stringify({ text: message.content, tutorId }),
								signal,
							});
					if (!response.ok) throw new Error("Speech unavailable");
					data = await response.arrayBuffer();
				}
				if (controller.signal.aborted) return;
				let buffer = await ctx.decodeAudioData(data.slice(0));
				if (controller.signal.aborted) return;
				if (speed !== 1) {
					const { sampleRate } = buffer;
					const stretch = new SpeechStretch(sampleRate);
					const speech = stretch.push(buffer.getChannelData(0), speed);
					const end = stretch.flush(speed);
					buffer = ctx.createBuffer(1, speech.length + end.length, sampleRate);
					buffer.getChannelData(0).set(speech);
					buffer.getChannelData(0).set(end, speech.length);
				}
				// Cache compressed replies, not decoded audio, and bound long sessions.
				const oldest = cache.current.keys().next().value;
				if (oldest && cache.current.size >= 24 && !cache.current.has(key))
					cache.current.delete(oldest);
				cache.current.set(key, data);
				if (ctx.state !== "running") throw new Error("Audio paused");
				const player = ctx.createBufferSource();
				player.buffer = buffer;
				player.connect(ctx.destination);
				player.onended = () => {
					if (!controller.signal.aborted) stop();
				};
				sources.current.add(player);
				player.start();
				setActive({ id: message.id, loading: false });
			} catch {
				if (controller.signal.aborted) return;
				stop();
				toast.error(t("tutor.audioError"));
			}
		},
		[prepare, stop, t, tutorId, speed],
	);

	return {
		prepare,
		active,
		play,
		stop,
		startStream,
		enqueue,
		endStream,
		speed,
		changeSpeed,
	};
}
