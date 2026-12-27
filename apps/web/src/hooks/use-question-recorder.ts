import { useTranslation } from "@english.now/i18n";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { transcribeRecording } from "@/lib/transcribe-recording";

const WEBM_AUDIO_MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm"];

const MP4_AUDIO_MIME_TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4"];

function isAppleMobileDevice() {
	if (typeof navigator === "undefined") return false;

	return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function getSupportedAudioMimeType() {
	if (typeof MediaRecorder === "undefined") return undefined;

	if (typeof MediaRecorder.isTypeSupported !== "function") {
		return "audio/mp4";
	}

	const preferredMimeTypes = isAppleMobileDevice()
		? [...MP4_AUDIO_MIME_TYPES, ...WEBM_AUDIO_MIME_TYPES]
		: [...WEBM_AUDIO_MIME_TYPES, ...MP4_AUDIO_MIME_TYPES];

	return preferredMimeTypes.find((mimeType) =>
		MediaRecorder.isTypeSupported(mimeType),
	);
}

function normalizeAudioMimeType(mimeType?: string) {
	const normalized = mimeType?.split(";")[0]?.trim().toLowerCase();

	switch (normalized) {
		case "audio/mp4":
		case "audio/m4a":
		case "audio/x-m4a":
		case "video/mp4":
			return "audio/mp4";
		case "audio/webm":
		case "video/webm":
			return "audio/webm";
		default:
			return normalized || "audio/webm";
	}
}

export default function useQuestionRecorder(
	sessionId: string,
	onTranscript: (content: string) => void,
	selectedDevice?: string,
) {
	return useTranscriptionRecorder({
		transcribe: (blob, signal) => transcribeRecording(sessionId, blob, signal),
		onTranscript,
		selectedDevice,
		maxRecordingDurationMs: 60_000,
	});
}

export function useTranscriptionRecorder({
	transcribe,
	onTranscript,
	onError = toast.error,
	selectedDevice,
	maxRecordingDurationMs,
}: {
	transcribe: (
		blob: Blob,
		signal: AbortSignal,
	) => Promise<{ transcript: string }>;
	onTranscript: (content: string) => void;
	onError?: (message: string) => void;
	selectedDevice?: string;
	maxRecordingDurationMs: number;
}) {
	const { t } = useTranslation("app");
	const mounted = useRef(true);
	const transcription = useRef<AbortController | null>(null);
	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const streamRef = useRef<MediaStream | null>(null);
	const mimeTypeRef = useRef("audio/webm");
	const recordingStartedAtRef = useRef<number | null>(null);
	const durationIntervalRef = useRef<number | null>(null);
	const autoStopTimeoutRef = useRef<number | null>(null);

	const [recordingDurationMs, setRecordingDurationMs] = useState(0);
	const [recordingState, setRecordingState] = useState<
		"idle" | "requesting" | "recording" | "transcribing"
	>("idle");

	const stopMediaStream = () => {
		if (streamRef.current) {
			for (const track of streamRef.current.getTracks()) {
				track.stop();
			}
			streamRef.current = null;
		}
	};

	const syncRecordingDuration = () => {
		if (recordingStartedAtRef.current === null) return;

		setRecordingDurationMs(
			Math.min(
				Date.now() - recordingStartedAtRef.current,
				maxRecordingDurationMs,
			),
		);
	};

	const clearRecordingTimers = () => {
		if (durationIntervalRef.current !== null) {
			window.clearInterval(durationIntervalRef.current);
			durationIntervalRef.current = null;
		}

		if (autoStopTimeoutRef.current !== null) {
			window.clearTimeout(autoStopTimeoutRef.current);
			autoStopTimeoutRef.current = null;
		}
	};

	const startRecordingTimers = () => {
		recordingStartedAtRef.current = Date.now();
		setRecordingDurationMs(0);
		clearRecordingTimers();

		durationIntervalRef.current = window.setInterval(() => {
			syncRecordingDuration();
		}, 250);

		autoStopTimeoutRef.current = window.setTimeout(() => {
			setRecordingDurationMs(maxRecordingDurationMs);
			clearRecordingTimers();

			if (mediaRecorderRef.current?.state === "recording") {
				mediaRecorderRef.current.stop();
			}
		}, maxRecordingDurationMs);
	};

	const resetRecordingTiming = () => {
		clearRecordingTimers();
		recordingStartedAtRef.current = null;
		setRecordingDurationMs(0);
	};

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			transcription.current?.abort();
			if (mediaRecorderRef.current) {
				mediaRecorderRef.current.onstop = null;
				mediaRecorderRef.current.ondataavailable = null;
			}
			stopMediaStream();
			clearRecordingTimers();
		};
	}, []);

	const startRecording = async () => {
		if (recordingState !== "idle") return;
		setRecordingState("requesting");
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: selectedDevice
					? {
							deviceId: { exact: selectedDevice },
						}
					: true,
			});
			if (!mounted.current) {
				for (const track of stream.getTracks()) track.stop();
				return;
			}
			streamRef.current = stream;

			const supportedMimeType = getSupportedAudioMimeType();
			const mediaRecorder = supportedMimeType
				? new MediaRecorder(stream, { mimeType: supportedMimeType })
				: new MediaRecorder(stream);
			mediaRecorderRef.current = mediaRecorder;
			audioChunksRef.current = [];
			mimeTypeRef.current = normalizeAudioMimeType(
				mediaRecorder.mimeType || supportedMimeType,
			);

			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
					if (event.data.type) {
						mimeTypeRef.current = normalizeAudioMimeType(event.data.type);
					}
				}
			};

			mediaRecorder.onstop = async () => {
				const blob = new Blob(audioChunksRef.current, {
					type: mimeTypeRef.current,
				});

				stopMediaStream();

				setRecordingState("transcribing");
				await transcribeQuestion(blob);
			};

			mediaRecorder.start();
			startRecordingTimers();
			setRecordingState("recording");
		} catch (err) {
			if (!mounted.current) return;
			resetRecordingTiming();
			stopMediaStream();

			setRecordingState("idle");
			console.error("Error accessing microphone:", err);
			onError(t("tutor.recordError"));
		}
	};

	const stopRecording = () => {
		if (mediaRecorderRef.current?.state === "recording") {
			syncRecordingDuration();
			clearRecordingTimers();
			recordingStartedAtRef.current = null;
			mediaRecorderRef.current.stop();
		}
	};

	const cancelRecording = () => {
		if (mediaRecorderRef.current && recordingState === "recording") {
			mediaRecorderRef.current.ondataavailable = null;
			mediaRecorderRef.current.onstop = null;
			if (mediaRecorderRef.current.state === "recording")
				mediaRecorderRef.current.stop();
		}
		audioChunksRef.current = [];
		mimeTypeRef.current = "audio/webm";
		resetRecordingTiming();

		stopMediaStream();
		setRecordingState("idle");
	};

	const transcribeQuestion = async (blob: Blob) => {
		transcription.current = new AbortController();
		try {
			const { transcript } = await transcribe(
				blob,
				transcription.current.signal,
			);

			if (!mounted.current) return;
			if (transcript?.trim()) {
				onTranscript(transcript);
			} else {
				onError(t("tutor.transcribeError"));
			}
		} catch (error) {
			if (!mounted.current) return;
			console.error("Transcription error:", error);
			onError(t("tutor.transcribeError"));
		} finally {
			transcription.current = null;
			resetRecordingTiming();
			setRecordingState("idle");
		}
	};

	return {
		recordingState,
		recordingDurationMs,
		maxRecordingDurationMs,
		startRecording,
		stopRecording,
		cancelRecording,
	};
}
