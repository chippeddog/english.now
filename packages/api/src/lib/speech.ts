import { capabilities, env } from "@english.now/env/server";
import type { TutorVoice } from "../services/tutor-live";

const DEEPGRAM_VOICE = "aura-asteria-en";
const GEMINI_TTS_MODEL = "gemini-3.8-flash-lite-tts";
const OPENAI_TTS_MODEL = "tts-1";
const OPENAI_TTS_VOICE = "alloy";
const OPENAI_TRANSCRIBE_MODEL = "gpt-transcribe";

/**
 * Text-to-speech. Uses Deepgram Aura when configured, otherwise OpenAI.
 * Returns MP3 audio, or null on failure.
 */
export async function synthesizeSpeech(text: string): Promise<Buffer | null> {
	try {
		const response = capabilities.deepgram
			? await fetch(
					`https://api.deepgram.com/v1/speak?model=${DEEPGRAM_VOICE}`,
					{
						method: "POST",
						headers: {
							Authorization: `Token ${env.DEEPGRAM_API_KEY}`,
							"Content-Type": "application/json",
						},
						body: JSON.stringify({ text }),
					},
				)
			: await fetch("https://api.openai.com/v1/audio/speech", {
					method: "POST",
					headers: {
						Authorization: `Bearer ${env.OPENAI_API_KEY}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({
						model: OPENAI_TTS_MODEL,
						voice: OPENAI_TTS_VOICE,
						input: text,
						response_format: "mp3",
					}),
				});

		if (!response.ok) {
			console.error("[speech] TTS error:", await response.text());
			return null;
		}

		return Buffer.from(await response.arrayBuffer());
	} catch (error) {
		console.error("[speech] TTS generation error:", error);
		return null;
	}
}

type GeminiSpeech = {
	steps?: { content?: { type: string; data?: string }[] }[];
};

/**
 * A tutor's line in that tutor's own Gemini voice, matching live conversations.
 * Without a Gemini key, older sessions replay in the standard voice.
 * Returns MP3 audio, or null on failure.
 */
export async function synthesizeTutorSpeech(
	text: string,
	voice: TutorVoice,
): Promise<Buffer | null> {
	if (!env.GEMINI_API_KEY) return synthesizeSpeech(text);
	try {
		const response = await fetch(
			"https://generativelanguage.googleapis.com/v1beta/interactions",
			{
				method: "POST",
				headers: {
					"x-goog-api-key": env.GEMINI_API_KEY,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model: GEMINI_TTS_MODEL,
					input: text,
					store: false,
					response_format: { type: "audio", mime_type: "audio/mp3" },
					generation_config: { speech_config: [{ voice }] },
				}),
			},
		);

		if (!response.ok) {
			console.error("[speech] Gemini TTS error:", await response.text());
			return null;
		}

		const { steps = [] } = (await response.json()) as GeminiSpeech;
		const audio = steps
			.flatMap(({ content = [] }) => content)
			.find(({ type }) => type === "audio");
		return audio?.data ? Buffer.from(audio.data, "base64") : null;
	} catch (error) {
		console.error("[speech] Gemini TTS generation error:", error);
		return null;
	}
}

/**
 * Speech-to-text for a complete recording. The spoken language is detected, so
 * learners can ask in English or in their own language.
 */
export async function transcribeAudio(
	audio: Buffer,
	mimeType: string,
	options: { language?: string; model?: string; signal?: AbortSignal } = {},
): Promise<string> {
	const extension = mimeType.split("/")[1]?.split(";")[0] ?? "webm";
	const form = new FormData();
	form.append(
		"file",
		new Blob([new Uint8Array(audio)], { type: mimeType }),
		`audio.${extension === "mpeg" ? "mp3" : extension}`,
	);
	form.append("model", options.model ?? OPENAI_TRANSCRIBE_MODEL);
	if (options.language) form.append("language", options.language);

	const response = await fetch(
		"https://api.openai.com/v1/audio/transcriptions",
		{
			method: "POST",
			headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
			body: form,
			signal: options.signal,
		},
	);

	if (!response.ok) {
		console.error(
			"[speech] OpenAI transcription error:",
			await response.text(),
		);
		throw new Error(`OpenAI transcription error: ${response.status}`);
	}

	const result = (await response.json()) as { text?: string };
	return result.text ?? "";
}
