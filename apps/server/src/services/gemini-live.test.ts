import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { conversationOpeningCue } from "@english.now/api/prompts/conversation/system";
import { WebSocket } from "ws";
import { type LiveContext, type LiveTurn, serveLiveTutor } from "./gemini-live";

class Socket extends EventEmitter {
	readyState: number = WebSocket.OPEN;
	bufferedAmount = 0;
	frames: (Buffer | object)[] = [];

	send(data: string | Buffer) {
		this.frames.push(typeof data === "string" ? JSON.parse(data) : data);
	}

	receive(data: object) {
		const binary = Buffer.isBuffer(data);
		this.emit(
			"message",
			binary ? data : Buffer.from(JSON.stringify(data)),
			binary,
		);
	}

	ping() {}

	close() {
		if (this.readyState === WebSocket.CLOSED) return;
		this.readyState = WebSocket.CLOSED;
		this.emit("close");
	}
}

type Prepared = LiveContext | "limit";

function setup(
	prepare?: (context: LiveContext) => Promise<Prepared>,
	handsFree = false,
) {
	const client = new Socket();
	const models: Socket[] = [];
	const turns: LiveTurn[] = [];
	const history = [{ id: "opening", role: "assistant", content: "Hello!" }];
	const lock = { claims: 0, releases: 0 };
	const context: LiveContext = {
		prompt: "Practice English.",
		voice: "Kore",
		history,
		async save(turn) {
			turns.push(turn);
			const user = {
				id: `u${turns.length}`,
				role: "user" as const,
				content: turn.input,
			};
			const reply = {
				id: `a${turns.length}`,
				role: "assistant" as const,
				content: turn.output,
			};
			if (!turn.input) {
				history.push(reply);
				return { reply };
			}
			history.push(user, reply);
			return { user, reply };
		},
	};
	serveLiveTutor(client as unknown as WebSocket, {
		handsFree,
		prepare: async () => prepare?.(context) ?? context,
		connect: () => {
			const model = new Socket();
			models.push(model);
			return model as unknown as WebSocket;
		},
		claim: () => {
			lock.claims++;
			return true;
		},
		release: () => {
			lock.releases++;
		},
	});
	function model() {
		const current = models.at(-1);
		assert.ok(current, "Gemini is not connected");
		return current;
	}
	// Gemini accepts its configuration and history.
	function accept() {
		model().emit("open");
		model().receive({ setupComplete: {} });
	}
	return { client, models, model, accept, turns, lock, history };
}

const audio = Buffer.alloc(6400, 1);
const more = Buffer.alloc(6400, 2);
const part = { inlineData: { mimeType: "audio/pcm;rate=24000", data: "AQI=" } };
const start = { realtimeInput: { activityStart: {} } };
const end = { realtimeInput: { activityEnd: {} } };
const cue = { realtimeInput: { text: conversationOpeningCue } };

function speech(data: Buffer) {
	return {
		realtimeInput: {
			audio: {
				data: data.toString("base64"),
				mimeType: "audio/pcm;rate=16000",
			},
		},
	};
}

function seed(...messages: [role: "user" | "model", text: string][]) {
	return {
		clientContent: {
			turns: messages.map(([role, text]) => ({ role, parts: [{ text }] })),
			turnComplete: true,
		},
	};
}

function reply(input: string, output: string, turnComplete = true) {
	return {
		serverContent: {
			...(input && { inputTranscription: { text: input } }),
			outputTranscription: { text: output },
			modelTurn: { parts: [part] },
			turnComplete,
		},
	};
}

test("connects before the learner speaks and reports when it is ready", async (t) => {
	const { client, models, model, accept } = setup();
	t.after(() => client.close());
	await setImmediate();
	assert.equal(models.length, 1);
	assert.deepEqual(client.frames, []);
	accept();
	assert.match(JSON.stringify(model().frames[0]), /models\/gemini-4-live/);
	assert.match(JSON.stringify(model().frames[0]), /"voiceName":"Kore"/);
	assert.match(
		JSON.stringify(model().frames[0]),
		/"initialHistoryInClientContent":true/,
	);
	assert.deepEqual(model().frames.slice(1), [seed(["model", "Hello!"])]);
	assert.deepEqual(client.frames, [{ type: "ready" }]);
});

test("a conversation without messages announces no history to Gemini", async (t) => {
	const { client, models, model, accept, turns, history } = setup();
	t.after(() => client.close());
	history.length = 0;
	await setImmediate();
	accept();
	assert.match(
		JSON.stringify(model().frames[0]),
		/"initialHistoryInClientContent":false/,
	);
	client.receive(audio);
	await setImmediate();
	client.receive({ end: true });
	assert.deepEqual(model().frames.slice(1), [start, speech(audio), end]);
	model().receive(reply("Hi!", "Hello!"));
	await setImmediate();
	assert.equal(models.length, 1);
	assert.equal(turns[0]?.input, "Hi!");
});

test("the tutor speaks first in a new conversation", async (t) => {
	const { client, models, model, accept, turns, history, lock } = setup();
	t.after(() => client.close());
	history.length = 0;
	await setImmediate();
	accept();
	client.receive({ start: true });
	await setImmediate();
	assert.deepEqual(model().frames.slice(1), [start, cue, end]);
	model().receive(reply("", "Hi, I'm Emma!"));
	await setImmediate();
	assert.equal(turns[0]?.input, "");
	// The cue is never shown, and no learner message is saved.
	assert.deepEqual(client.frames.slice(1), [
		{ type: "output", turn: 0, text: "Hi, I'm Emma!" },
		Buffer.from([1, 2]),
		{
			type: "complete",
			turn: 0,
			reply: { id: "a1", role: "assistant", content: "Hi, I'm Emma!" },
		},
	]);
	assert.equal(lock.releases, 1);
	client.receive({ text: "Hello!" });
	await setImmediate();
	assert.equal(models.length, 1);
	model().receive(reply("", "How are you?"));
	await setImmediate();
	assert.equal(turns[1]?.input, "Hello!");
});

test("a learner can speak before or over the opening", async (t) => {
	for (const heard of [false, true]) {
		const { client, models, model, accept, turns, history } = setup();
		t.after(() => client.close());
		history.length = 0;
		await setImmediate();
		accept();
		client.receive({ start: true });
		await setImmediate();
		if (heard) model().receive(reply("", "Hi, I'm", false));
		client.receive(audio);
		assert.equal(models.length, 2);
		accept();
		await setImmediate();
		client.receive({ end: true });
		assert.deepEqual(model().frames.slice(1), [
			...(heard ? [seed(["model", "Hi, I'm"])] : []),
			start,
			speech(audio),
			end,
		]);
		model().receive(reply("Hi!", "Hello!"));
		await setImmediate();
		assert.deepEqual(
			turns.map(({ input, output }) => [input, output]),
			[...(heard ? [["", "Hi, I'm"]] : []), ["Hi!", "Hello!"]],
		);
	}
});

test("an opening is not repeated, or saved for a learner who left", async () => {
	const started = setup();
	await setImmediate();
	started.accept();
	started.client.receive({ start: true });
	await setImmediate();
	assert.deepEqual(started.client.frames.at(-1), {
		type: "error",
		code: "unavailable",
	});
	const left = setup();
	left.history.length = 0;
	await setImmediate();
	left.accept();
	left.client.receive({ start: true });
	await setImmediate();
	left.client.close();
	await setImmediate();
	assert.equal(left.model().readyState, WebSocket.CLOSED);
	assert.equal(left.turns.length, 0);
	assert.equal(left.lock.releases, 1);
});

test("streams PCM before release and keeps follow-ups in the same Gemini session", async (t) => {
	const { client, models, model, accept, turns, lock } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	assert.deepEqual(model().frames.slice(2), [start, speech(audio)]);
	await setImmediate();
	client.receive({ end: true });
	assert.deepEqual(model().frames.at(-1), end);
	model().receive({
		serverContent: {
			inputTranscription: { text: "Hi!" },
			outputTranscription: { text: "How " },
			modelTurn: { parts: [part, part] },
		},
	});
	assert.deepEqual(client.frames.slice(1), [
		{ type: "input", turn: 1, text: "Hi!" },
		{ type: "output", turn: 1, text: "How " },
		Buffer.from([1, 2]),
		Buffer.from([1, 2]),
	]);
	assert.equal(turns.length, 0);
	model().receive({
		serverContent: {
			outputTranscription: { text: "are you?" },
			turnComplete: true,
		},
	});
	await setImmediate();
	assert.equal(turns[0]?.output, "How are you?");
	assert.deepEqual(turns[0]?.recording, [audio]);
	const { startedAt, repliedAt } = turns[0] ?? {};
	assert.ok(startedAt && repliedAt && startedAt <= repliedAt);
	assert.equal(lock.releases, 1);
	client.receive({ text: " Good! " });
	await setImmediate();
	assert.equal(models.length, 1);
	assert.deepEqual(model().frames.slice(-3), [
		start,
		{ realtimeInput: { text: "Good!" } },
		end,
	]);
	model().receive(reply("", "Great!"));
	await setImmediate();
	assert.equal(turns[1]?.input, "Good!");
	assert.deepEqual(turns[1]?.recording, []);
});

test("forwards speech while the turn is authorized but holds its end", async (t) => {
	let authorize = () => {};
	let calls = 0;
	const { client, model, accept } = setup(async (context) => {
		if (++calls > 1)
			await new Promise<void>((resolve) => {
				authorize = resolve;
			});
		return context;
	});
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	client.receive({ end: true });
	await setImmediate();
	assert.deepEqual(model().frames.slice(2), [start, speech(audio)]);
	authorize();
	await setImmediate();
	assert.deepEqual(model().frames.at(-1), end);
	model().receive(reply("Hi!", "Hello!"));
	await setImmediate();
});

test("speaking over a reply saves the part heard and answers on a new connection", async (t) => {
	const { client, models, model, accept, turns } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive({ text: "Can I order coffee?" });
	await setImmediate();
	const first = model();
	first.receive(reply("", "Of course!", false));
	client.receive(audio);
	assert.equal(first.readyState, WebSocket.CLOSED);
	assert.equal(models.length, 2);
	// Late speech from the interrupted reply must not reach the learner.
	const before = client.frames.length;
	first.receive(reply("", " Anything else?"));
	assert.equal(client.frames.length, before);
	accept();
	client.receive({ end: true });
	await setImmediate();
	assert.equal(turns[0]?.output, "Of course!");
	assert.deepEqual(model().frames.slice(1), [
		seed(
			["model", "Hello!"],
			["user", "Can I order coffee?"],
			["model", "Of course!"],
		),
		start,
		speech(audio),
		end,
	]);
	// Once submitted, the reply is saved even if the learner leaves.
	client.close();
	model().receive(reply("A coffee.", "Sure!"));
	await setImmediate();
	assert.equal(turns[1]?.input, "A coffee.");
	assert.equal(models.length, 2);
	assert.equal(model().readyState, WebSocket.CLOSED);
});

test("speaking again before the reply starts extends the same message", async (t) => {
	const { client, models, model, accept, turns } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	await setImmediate();
	client.receive({ end: true });
	model().receive({
		serverContent: { inputTranscription: { text: "I bought" } },
	});
	client.receive(more);
	assert.equal(models.length, 2);
	accept();
	assert.deepEqual(model().frames.slice(-3), [
		start,
		speech(audio),
		speech(more),
	]);
	client.receive({ end: true });
	assert.deepEqual(model().frames.at(-1), end);
	model().receive(reply("I bought some apples.", "Nice!"));
	await setImmediate();
	assert.equal(turns.length, 1);
	assert.equal(turns[0]?.input, "I bought some apples.");
	assert.deepEqual(turns[0]?.recording, [audio, more]);
});

test("discarding speech clears it from Gemini without ending the session", async (t) => {
	const { client, models, model, accept, turns, lock } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	client.receive({ cancel: true });
	assert.equal(models.length, 2);
	assert.equal(lock.releases, 1);
	accept();
	assert.deepEqual(model().frames.slice(1), [seed(["model", "Hello!"])]);
	// Discarding an addition still sends the message it was added to.
	client.receive(audio);
	await setImmediate();
	client.receive({ end: true });
	client.receive(more);
	client.receive({ cancel: true });
	accept();
	assert.deepEqual(model().frames.slice(-3), [start, speech(audio), end]);
	model().receive(reply("Hi!", "Hello!"));
	await setImmediate();
	assert.deepEqual(turns[0]?.recording, [audio]);
	assert.equal(client.readyState, WebSocket.OPEN);
});

test("reconnects to Gemini after it drops an idle or unanswered connection", async (t) => {
	const { client, models, model, accept, turns } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	model().close();
	assert.equal(client.readyState, WebSocket.OPEN);
	client.receive(audio);
	assert.equal(models.length, 2);
	accept();
	await setImmediate();
	client.receive({ end: true });
	model().close();
	assert.equal(models.length, 3);
	accept();
	assert.deepEqual(model().frames.slice(-3), [start, speech(audio), end]);
	model().receive(reply("Hi!", "Hello!"));
	await setImmediate();
	assert.equal(turns.length, 1);
});

test("seeds a new connection when another tab has continued the conversation", async (t) => {
	const { client, models, model, accept, history } = setup();
	t.after(() => client.close());
	await setImmediate();
	accept();
	history.push({
		id: "other-tab",
		role: "assistant",
		content: "Welcome back!",
	});
	client.receive({ text: "Thanks!" });
	await setImmediate();
	assert.equal(models.length, 2);
	accept();
	assert.deepEqual(
		model().frames[1],
		seed(["model", "Hello!"], ["model", "Welcome back!"]),
	);
	assert.deepEqual(model().frames.at(-1), end);
	model().receive(reply("", "Sure!"));
	await setImmediate();
});

test("rejects capped sessions and arbitrary Gemini control packets", async () => {
	const limited = setup(async () => "limit");
	await setImmediate();
	assert.equal(limited.models.length, 0);
	assert.deepEqual(limited.client.frames, [{ type: "error", code: "limit" }]);
	for (const invalid of [
		{ setup: {} },
		{ end: true },
		{ text: " " },
		{ interrupt: true },
		Buffer.alloc(3),
	]) {
		const { client, models } = setup();
		client.receive(invalid);
		await setImmediate();
		assert.equal(models.length, 0);
		assert.equal(client.readyState, WebSocket.CLOSED);
	}
});

test("an abandoned or silent recording never leaves a partial turn in history", async () => {
	const abandoned = setup();
	await setImmediate();
	abandoned.accept();
	abandoned.client.receive(audio);
	abandoned.client.close();
	await setImmediate();
	assert.equal(abandoned.turns.length, 0);
	assert.equal(abandoned.model().readyState, WebSocket.CLOSED);
	assert.equal(abandoned.lock.releases, 1);
	const { client, model, accept, turns } = setup();
	await setImmediate();
	accept();
	client.receive(audio);
	await setImmediate();
	client.receive({ end: true });
	assert.deepEqual(model().frames.at(-1), end);
	model().receive({ serverContent: { turnComplete: true } });
	await setImmediate();
	assert.deepEqual(client.frames.at(-1), { type: "error", code: "speech" });
	assert.equal(turns.length, 0);
	assert.equal(model().readyState, WebSocket.CLOSED);
});

const onset = { voiceActivity: { type: "ACTIVITY_START" } };
const silence = { voiceActivity: { type: "ACTIVITY_END" } };
const interrupted = { serverContent: { interrupted: true } };
const complete = { serverContent: { turnComplete: true } };

test("hands-free streams before detection, including quiet frames, without claiming a turn for silence", async (t) => {
	const { client, model, accept, turns, lock } = setup(undefined, true);
	t.after(() => client.close());
	const quiet = Buffer.alloc(640);
	client.receive(quiet);
	await setImmediate();
	accept();
	assert.match(JSON.stringify(model().frames[0]), /"disabled":false/);
	assert.match(
		JSON.stringify(model().frames[0]),
		/START_OF_ACTIVITY_INTERRUPTS/,
	);
	assert.deepEqual(model().frames.slice(1), [
		seed(["model", "Hello!"]),
		speech(quiet),
	]);
	client.receive({ pause: true });
	assert.deepEqual(model().frames.at(-1), {
		realtimeInput: { audioStreamEnd: true },
	});
	assert.equal(lock.claims, 0);
	client.receive(audio);
	model().receive(onset);
	client.receive(more);
	await setImmediate();
	model().receive({ serverContent: { inputTranscription: { text: "Hi!" } } });
	model().receive(silence);
	model().receive(reply("", "Hello!"));
	await setImmediate();
	assert.deepEqual(model().frames.slice(-2), [speech(audio), speech(more)]);
	assert.deepEqual(client.frames.slice(1, 4), [
		{ type: "activity", turn: 1, active: true },
		{ type: "input", turn: 1, text: "Hi!" },
		{ type: "activity", turn: 1, active: false },
	]);
	assert.equal(lock.claims, 1);
	assert.equal(lock.releases, 1);
	assert.equal(turns.length, 1);
	assert.equal(turns[0]?.input, "Hi!");
	assert.deepEqual(
		Buffer.concat(turns[0]?.recording ?? []),
		Buffer.concat([quiet, audio, more]),
	);
});

test("hands-free interruption clears the old reply, keeps the short new answer and never reconnects", async (t) => {
	const { client, model, models, accept, turns } = setup(undefined, true);
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	model().receive(onset);
	model().receive(silence);
	await setImmediate();
	model().receive(reply("Can you help?", "Would you", false));
	client.receive(more);
	model().receive(onset);
	model().receive(interrupted);
	model().receive(reply("", " like that?", false));
	model().receive(complete);
	await setImmediate();
	model().receive(silence);
	model().receive(reply("Yes!", "Here you are!"));
	await setImmediate();
	assert.deepEqual(
		turns.map(({ input, output }) => [input, output]),
		[
			["Can you help?", "Would you"],
			["Yes!", "Here you are!"],
		],
	);
	assert.deepEqual(
		turns.map((t) => Buffer.concat(t.recording)),
		[audio, more],
	);
	assert.equal(client.frames.filter(Buffer.isBuffer).length, 2);
	assert.equal(models.length, 1);
	assert.equal(client.readyState, WebSocket.OPEN);
});

test("resuming before an answer combines the two speech clips without replaying them", async (t) => {
	const { client, model, models, accept, turns } = setup(undefined, true);
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	model().receive(onset);
	await setImmediate();
	model().receive({
		serverContent: { inputTranscription: { text: "I need" } },
	});
	model().receive(silence);
	client.receive(more);
	model().receive(onset);
	model().receive(interrupted);
	model().receive(complete);
	model().receive(silence);
	model().receive(reply("two cups.", "Of course!"));
	await setImmediate();
	assert.equal(models.length, 1);
	assert.equal(turns.length, 1);
	assert.equal(turns[0]?.input, "I need two cups.");
	assert.deepEqual(turns[0]?.recording, [audio, more]);
	assert.deepEqual(model().frames.slice(2), [speech(audio), speech(more)]);
});

test("hands-free ignores an unanswered sound and accepts a typed follow-up on the same connection", async (t) => {
	const { client, model, models, accept, turns, lock } = setup(undefined, true);
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	model().receive(onset);
	await setImmediate();
	model().receive(silence);
	model().receive({ serverContent: { waitingForInput: true } });
	model().receive(complete);
	assert.deepEqual(client.frames.at(-1), { type: "discarded", turn: 1 });
	assert.equal(lock.releases, 1);
	client.receive({ pause: true });
	client.receive({ text: "Thanks!" });
	await setImmediate();
	assert.deepEqual(model().frames.slice(-2), [
		{ realtimeInput: { audioStreamEnd: true } },
		{ realtimeInput: { text: "Thanks!" } },
	]);
	model().receive(reply("", "Any time!"));
	await setImmediate();
	assert.equal(models.length, 1);
	assert.equal(turns.length, 1);
	assert.equal(turns[0]?.input, "Thanks!");
	assert.equal(turns[0]?.recording.length, 0);
});

test("a quick hands-free response waits for authorization and is never played or saved over quota", async (t) => {
	for (const limited of [true, false]) {
		let unlock = () => {};
		let calls = 0;
		const { client, model, accept, turns } = setup(async (context) => {
			if (++calls === 1) return context;
			await new Promise<void>((resolve) => {
				unlock = resolve;
			});
			return limited ? "limit" : context;
		}, true);
		t.after(() => client.close());
		await setImmediate();
		accept();
		client.receive(audio);
		model().receive(onset);
		await setImmediate();
		model().receive(silence);
		model().receive(reply("Yes.", "Done."));
		assert.equal(client.frames.some(Buffer.isBuffer), false);
		assert.equal(turns.length, 0);
		unlock();
		await setImmediate();
		assert.equal(turns.length, limited ? 0 : 1);
		assert.equal(client.frames.some(Buffer.isBuffer), !limited);
		if (limited)
			assert.deepEqual(client.frames.at(-1), { type: "error", code: "limit" });
	}
});

test("hands-free does not accept manual boundaries or client-side speech events", async () => {
	for (const invalid of [
		{ end: true },
		{ cancel: true },
		onset,
		{ pause: true, setup: {} },
	]) {
		const { client, accept, turns } = setup(undefined, true);
		await setImmediate();
		accept();
		client.receive(audio);
		client.receive(invalid);
		assert.equal(client.readyState, WebSocket.CLOSED);
		assert.equal(turns.length, 0);
	}
});

test("an unfinished sentence can continue without playing or saving a premature reply", async (t) => {
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const { client, model, models, accept, turns } = setup(undefined, true);
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	model().receive(onset);
	await setImmediate();
	model().receive({
		serverContent: { inputTranscription: { text: "I would like" } },
	});
	model().receive(silence);
	model().receive(reply("", "Take your time.", false));
	t.mock.timers.tick(650);
	assert.equal(client.frames.some(Buffer.isBuffer), false);
	client.receive(more);
	model().receive(onset);
	model().receive(interrupted);
	model().receive(complete);
	model().receive({
		serverContent: { inputTranscription: { text: " An iced coffee." } },
	});
	model().receive(silence);
	model().receive(reply("", "What size?"));
	await setImmediate();
	assert.equal(models.length, 1);
	assert.equal(turns.length, 1);
	assert.equal(turns[0]?.input, "I would like an iced coffee.");
	assert.equal(turns[0]?.output, "What size?");
	assert.equal(client.frames.filter(Buffer.isBuffer).length, 1);
});

test("an unpunctuated answer is still spoken if the learner does not continue", async (t) => {
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const { client, model, accept, turns } = setup(undefined, true);
	t.after(() => client.close());
	await setImmediate();
	accept();
	client.receive(audio);
	model().receive(onset);
	await setImmediate();
	model().receive({
		serverContent: { inputTranscription: { text: "That sounds fine" } },
	});
	model().receive(silence);
	model().receive(reply("", "Excellent!"));
	assert.equal(client.frames.some(Buffer.isBuffer), false);
	t.mock.timers.tick(900);
	await setImmediate();
	assert.equal(turns.length, 1);
	assert.equal(client.frames.filter(Buffer.isBuffer).length, 1);
});
