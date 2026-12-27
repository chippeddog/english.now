import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface PlayVocabularyClipInput {
	id: string;
	text: string;
	audioUrl?: string | null;
	onError?: () => void;
}

export function useVocabularyAudio() {
	const { t } = useTranslation("app");
	const audioRef = useRef<HTMLAudioElement | null>(null);
	const abortRef = useRef<AbortController | null>(null);
	const cacheRef = useRef<Map<string, string>>(new Map());
	const [activeId, setActiveId] = useState<string | null>(null);
	const [loadingId, setLoadingId] = useState<string | null>(null);

	const stop = useCallback(() => {
		abortRef.current?.abort();
		abortRef.current = null;
		if (audioRef.current) {
			audioRef.current.pause();
			audioRef.current = null;
		}
		setActiveId(null);
		setLoadingId(null);
	}, []);

	useEffect(() => {
		const cache = cacheRef.current;
		return () => {
			abortRef.current?.abort();
			if (audioRef.current) {
				audioRef.current.pause();
				audioRef.current = null;
			}
			for (const url of cache.values()) {
				URL.revokeObjectURL(url);
			}
			cache.clear();
		};
	}, []);

	const play = useCallback(
		async ({ id, text, audioUrl, onError }: PlayVocabularyClipInput) => {
			if (activeId === id) {
				stop();
				return;
			}

			stop();

			const trimmedText = text.trim();
			if (!audioUrl && !trimmedText) return;

			const controller = new AbortController();
			abortRef.current = controller;
			setActiveId(id);

			const fail = () => {
				if (controller.signal.aborted) return;
				stop();
				if (onError) onError();
				else toast.error(t("tutor.audioError"));
			};

			try {
				let src = audioUrl || cacheRef.current.get(trimmedText);
				if (!src) {
					setLoadingId(id);
					const response = await fetch(
						`${env.VITE_SERVER_URL}/api/pronunciation/tts`,
						{
							method: "POST",
							credentials: "include",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ text: trimmedText }),
							signal: controller.signal,
						},
					);
					if (!response.ok) throw new Error("TTS request failed");
					const blob = await response.blob();
					if (controller.signal.aborted) return;
					if (!blob.size) throw new Error("Empty audio response");
					src = URL.createObjectURL(blob);
					cacheRef.current.set(trimmedText, src);
				}

				if (controller.signal.aborted) return;

				const player = new Audio(src);
				audioRef.current = player;
				player.onended = () => {
					if (!controller.signal.aborted) {
						stop();
					}
				};
				player.onerror = fail;

				await player.play();
				if (!controller.signal.aborted) {
					setLoadingId(null);
					return true;
				}
			} catch {
				fail();
			}
		},
		[activeId, stop, t],
	);

	return {
		activeId,
		loadingId,
		play,
		stop,
	};
}
