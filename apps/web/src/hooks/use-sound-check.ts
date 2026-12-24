import type { SpokenWord } from "@english.now/api/services/speech-report";
import { env } from "@english.now/env/client";
import { useMutation } from "@tanstack/react-query";

async function toBase64(blob: Blob) {
	const bytes = new Uint8Array(await blob.arrayBuffer());
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

/** Checks how each sound came out when the learner reads some text aloud. */
export function useSoundCheck() {
	return useMutation({
		gcTime: 0,
		mutationFn: async ({ audio, text }: { audio: Blob; text: string }) => {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/pronunciation/assess`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({
						audio: await toBase64(audio),
						referenceText: text,
						detailed: true,
					}),
				},
			);
			if (!response.ok) throw new Error(`Sound check: ${response.status}`);
			const { words }: { words: SpokenWord[] } = await response.json();
			return words;
		},
	});
}
