import { useCallback, useEffect, useRef, useState } from "react";

export default function useVoiceRecorder() {
	const [isRecording, setIsRecording] = useState(false);
	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const mounted = useRef(true);
	const streamRef = useRef<MediaStream | null>(null);

	const stopMediaStream = useCallback(() => {
		if (streamRef.current) {
			for (const track of streamRef.current.getTracks()) {
				track.stop();
			}
			streamRef.current = null;
		}
	}, []);

	const startRecording = useCallback(async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: true,
			});
			if (!mounted.current) {
				for (const track of stream.getTracks()) track.stop();
				return false;
			}
			streamRef.current = stream;

			const mimeType = "audio/webm;codecs=opus";
			const mediaRecorder = MediaRecorder.isTypeSupported(mimeType)
				? new MediaRecorder(stream, { mimeType })
				: new MediaRecorder(stream);
			mediaRecorderRef.current = mediaRecorder;
			audioChunksRef.current = [];

			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
				}
			};

			mediaRecorder.start();
			setIsRecording(true);
			return true;
		} catch (err) {
			stopMediaStream();
			console.error("Error accessing microphone:", err);
			return false;
		}
	}, [stopMediaStream]);

	const stopRecording = useCallback(async (): Promise<Blob | null> => {
		if (!mediaRecorderRef.current || !isRecording) return null;

		return new Promise<Blob | null>((resolve) => {
			const recorder = mediaRecorderRef.current;
			if (!recorder || recorder.state === "inactive") {
				stopMediaStream();
				setIsRecording(false);
				resolve(null);
				return;
			}

			recorder.onstop = () => {
				stopMediaStream();
				const blob = new Blob(audioChunksRef.current, {
					type: recorder.mimeType || "audio/webm",
				});
				setIsRecording(false);
				resolve(blob);
			};

			recorder.stop();
		});
	}, [isRecording, stopMediaStream]);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			if (
				mediaRecorderRef.current &&
				mediaRecorderRef.current.state !== "inactive"
			) {
				try {
					mediaRecorderRef.current.stop();
				} catch (_) {
					// ignore
				}
			}
			if (streamRef.current) {
				for (const track of streamRef.current.getTracks()) {
					track.stop();
				}
			}
		};
	}, []);

	return {
		isRecording,
		startRecording,
		stopRecording,
	};
}
