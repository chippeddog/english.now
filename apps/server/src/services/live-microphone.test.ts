import assert from "node:assert/strict";
import { test } from "node:test";
import { TUTOR_INPUT_RATE } from "@english.now/api/services/tutor-live";
import { LiveMicrophone } from "./live-microphone";

const second = TUTOR_INPUT_RATE * 2;

test("voice offsets preserve the first syllable and exclude the next answer even when detection arrives late", () => {
	const mic = new LiveMicrophone();
	for (let i = 0; i < 60; i++) mic.push(Buffer.alloc(second));
	const hello = Buffer.alloc(second, 1);
	const goodbye = Buffer.alloc(second, 2);
	mic.push(hello);
	mic.start("60.120s");
	mic.push(goodbye);
	const first = mic.end("61s");
	assert.ok(first);
	assert.deepEqual(first.subarray(-second), hello);
	assert.ok(first.length < 2 * second);
	mic.start("61.160s");
	assert.deepEqual(mic.end("62s"), goodbye);
	assert.equal(mic.end(), undefined);
});

test("a missing activity timestamp uses a short look-back without retaining the whole call", () => {
	const mic = new LiveMicrophone();
	for (let i = 0; i < 500; i++) assert.ok(mic.push(Buffer.alloc(second)));
	const word = Buffer.alloc(second / 4, 1);
	mic.push(word);
	mic.start();
	const first = mic.end();
	assert.equal(first?.length, second / 2);
	assert.deepEqual(first?.subarray(-word.length), word);
});

test("resuming a reply keeps the pause the learner took, up to the look-back", () => {
	const mic = new LiveMicrophone();
	const word = Buffer.alloc(second, 1);
	const silence = Buffer.alloc(second / 2);
	mic.push(word);
	mic.start("0s");
	mic.end("1s");
	for (let i = 0; i < 3; i++) mic.push(silence);
	mic.push(word.subarray(0, second / 4));
	// Detected a quarter of a second into the next word, 1.5 seconds later.
	mic.start("2.5s", true);
	assert.equal(mic.end()?.length, 1.75 * second);
	for (let i = 0; i < 20; i++) mic.push(silence);
	mic.start(undefined, true);
	const late = mic.end();
	assert.ok(late && late.length <= 2 * second);
	// A new reply still starts just before its first word.
	for (let i = 0; i < 4; i++) mic.push(silence);
	mic.start();
	assert.equal(mic.end()?.length, second / 2);
});

test("a continuous utterance has a bounded recording", () => {
	const mic = new LiveMicrophone();
	mic.start();
	const frame = Buffer.alloc(second);
	for (let i = 0; i < 120; i++) assert.ok(mic.push(frame));
	assert.equal(mic.push(frame), false);
});
