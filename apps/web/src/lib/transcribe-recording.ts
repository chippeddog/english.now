import { env } from "@english.now/env/client";

export async function transcribeRecording(
	sessionId: string,
	blob: Blob,
	signal: AbortSignal,
) {
	const formData = new FormData();
	formData.append("sessionId", sessionId);
	formData.append("mimeType", blob.type);
	formData.append("audio", blob, "recording");
	const response = await fetch(
		`${env.VITE_SERVER_URL}/api/conversation/transcribe`,
		{
			method: "POST",
			credentials: "include",
			body: formData,
			signal,
		},
	);
	if (!response.ok) throw new Error("Transcription failed");
	const result: { transcript: string } = await response.json();
	return result;
}
