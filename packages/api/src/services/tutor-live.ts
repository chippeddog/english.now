// Browser frames are little-endian, signed mono PCM in both directions.
export const TUTOR_INPUT_RATE = 16_000;
export const TUTOR_OUTPUT_RATE = 24_000;

export type TutorVoice =
	| "Aoede"
	| "Puck"
	| "Kore"
	| "Charon"
	| "Zephyr"
	| "Fenrir"
	| "Leda"
	| "Orus";

export type TutorLiveMessage = {
	id: string;
	content: string;
	role: "user" | "assistant";
	audioUrl?: string;
};

/** The tutor's first words have no learner message. Other turns count from 1. */
export const OPENING_TURN = 0;

// `turn` identifies an exchange on this connection. An interrupted reply can
// still be saving while the next exchange is under way.
export type TutorLiveEvent =
	| { type: "ready" }
	| { type: "activity"; turn: number; active: boolean }
	| { type: "discarded"; turn: number }
	| { type: "input"; turn: number; text: string }
	| { type: "output"; turn: number; text: string }
	| {
			type: "complete";
			turn: number;
			user?: TutorLiveMessage;
			reply: TutorLiveMessage;
	  }
	| { type: "error"; code: "limit" | "speech" | "unavailable" };
