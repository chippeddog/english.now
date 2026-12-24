import { describe, expect, it } from "vitest";
import { ENGLISH_SOUNDS, getSound, soundAdvice } from "./english-sounds";

describe("English sounds", () => {
	it.each(Object.entries(ENGLISH_SOUNDS))(
		"can teach /%s/ with its own example",
		(phoneme, sound) => {
			expect(sound.word).toContain(sound.letters);
			// The highlighter has to find the sound in its own example word.
			expect(sound.word.match(sound.spelling)).toContain(sound.letters);
			for (const other of sound.confusedWith) {
				expect(other).not.toBe(phoneme);
				expect(getSound(other)).toBeDefined();
			}
		},
	);
	it("says what was heard only when it knows", () => {
		expect(soundAdvice("th", "t")).toMatch(/^It came out closer to \/t\//);
		expect(soundAdvice("th")).toBe(ENGLISH_SOUNDS.th?.tip);
		expect(soundAdvice("ax")).toBe("");
		expect(getSound("toString")).toBeUndefined();
	});
});
