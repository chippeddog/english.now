import { synthesizeSpeech } from "@english.now/api/lib/speech";

/**
 * Generate TTS audio (Deepgram Aura, or OpenAI when Deepgram is not configured).
 * Returns raw MP3 audio as a Buffer, or null on failure.
 */
export async function generateTTS(text: string): Promise<Buffer | null> {
	return synthesizeSpeech(text);
}
