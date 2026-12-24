import {
	conversationOpeningCue,
	conversationSystemModel,
	liveVoiceInstructions,
} from "@english.now/api/prompts/conversation/system";
import {
	OPENING_TURN,
	TUTOR_INPUT_RATE,
	TUTOR_OUTPUT_RATE,
	type TutorLiveEvent,
	type TutorLiveMessage,
	type TutorVoice,
} from "@english.now/api/services/tutor-live";
import { MAX_SPEECH_MS } from "@english.now/api/services/tutor-speech";
import { WebSocket } from "ws";
import { z } from "zod";
import { LiveMicrophone } from "./live-microphone";

const ENDPOINT =
	"wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";
// A learner who resumes before the reply starts extends the same message, so
// allow for two full recordings.
const MAX_INPUT_BYTES = 2 * (MAX_SPEECH_MS / 1000) * TUTOR_INPUT_RATE * 2;
const MAX_OUTPUT_BYTES = 60 * TUTOR_OUTPUT_RATE * 2;
const IDLE_MS = 10 * 60_000;
const PING_MS = 25_000;
// A detected pause can split a sentence ("I would like ... an iced coffee").
// Let Gemini start generating, but briefly hold its answer when the transcript
// trails off. Complete sentences and short acknowledgements play immediately.
// Include the return trip for the next speech-start notification. It can
// arrive several hundred milliseconds after the learner resumes speaking.
const CONTINUATION_MS = 800;

function trailsOff(text: string) {
	const phrase = text.trim();
	return (
		/(?:[,，…—-]|\.{3})$/.test(phrase) ||
		(/\s/.test(phrase) && !/[.!?。！？]["”']?$/.test(phrase))
	);
}

const control = z.union([
	z.object({ start: z.literal(true) }).strict(),
	z.object({ text: z.string().trim().min(1).max(2000) }).strict(),
	z.object({ end: z.literal(true) }).strict(),
	z.object({ cancel: z.literal(true) }).strict(),
	z.object({ pause: z.literal(true) }).strict(),
]);

type Response = {
	setupComplete?: object;
	error?: object;
	goAway?: object;
	voiceActivity?: { type: string; audioOffset?: string };
	serverContent?: {
		turnComplete?: boolean;
		interrupted?: boolean;
		waitingForInput?: boolean;
		inputTranscription?: { text?: string };
		outputTranscription?: { text?: string };
		modelTurn?: {
			parts?: { inlineData?: { mimeType: string; data: string } }[];
		};
	};
};

export type LiveTurn = {
	input: string;
	output: string;
	recording: Buffer[];
	speech: Buffer[];
	startedAt: Date;
	/** When the tutor's voice was first heard. */
	repliedAt?: Date;
};

type LiveHistory = { id: string; role: string; content: string }[];

export type LiveContext = {
	prompt: string;
	voice: TutorVoice;
	history: LiveHistory;
	save: (
		turn: LiveTurn,
	) => Promise<{ user?: TutorLiveMessage; reply: TutorLiveMessage }>;
};

type Options = {
	connect: () => WebSocket;
	handsFree?: boolean;
	/** Loads the session once on connecting, then again to authorize each turn. */
	prepare: () => Promise<LiveContext | "limit">;
	/** Only one connection may be answering in a session at a time. */
	claim: () => boolean;
	release: () => void;
};

export function connectGemini(key: string) {
	return new WebSocket(ENDPOINT, {
		headers: { "x-goog-api-key": key },
		handshakeTimeout: 10_000,
		maxPayload: 4 * 1024 * 1024,
	});
}

function createTurn(id: number, text: string) {
	const opening = id === OPENING_TURN;
	return {
		id,
		opening,
		text,
		input: text,
		output: "",
		recording: [] as Buffer[],
		speech: [] as Buffer[],
		startedAt: new Date(),
		repliedAt: undefined as Date | undefined,
		inputBytes: 0,
		outputBytes: 0,
		// How much of this message the current Gemini connection has received.
		started: false,
		sent: 0,
		submitted: false,
		ended: opening || !!text,
		// Recording length before the learner added to a message already sent.
		resumedAt: undefined as number | undefined,
		retried: false,
		continuing: false,
		context: undefined as LiveContext | undefined,
		pending: [] as NonNullable<Response["serverContent"]>[],
		pendingBytes: 0,
	};
}

// Only our server can configure Gemini, seed its history and accept transcripts.
// The socket negotiates turn detection once. In push-to-talk mode only a
// release ends a message. In hands-free mode Gemini hears both sides of a
// conversation continuously and reports speech boundaries itself.
export function serveLiveTutor(client: WebSocket, options: Options) {
	const { handsFree } = options;
	let mic = new LiveMicrophone();
	const queued: (Buffer | null)[] = [];
	let queuedBytes = 0;
	let audioClock = 0;
	let upstream: WebSocket | undefined;
	let live = false;
	let interrupted = false;
	let continuation: ReturnType<typeof setTimeout> | undefined;
	let prompt: string | undefined;
	let voice: TutorVoice | undefined;
	let history: LiveHistory = [];
	let turn: ReturnType<typeof createTurn> | undefined;
	let turns = 0;
	let saved: Promise<void> = Promise.resolve();
	let closed = false;
	let retire = false;
	let timer: ReturnType<typeof setTimeout>;

	// Proxies drop quiet connections while the learner thinks or reads.
	const ping = setInterval(() => {
		if (client.readyState === WebSocket.OPEN) client.ping();
	}, PING_MS);

	function deadline(ms: number, code?: "unavailable") {
		clearTimeout(timer);
		timer = setTimeout(() => close(code), ms);
	}

	function emit(event: TutorLiveEvent) {
		if (client.readyState === WebSocket.OPEN)
			client.send(JSON.stringify(event));
	}

	function close(code?: "limit" | "speech" | "unavailable") {
		if (closed) return;
		closed = true;
		clearTimeout(continuation);
		clearTimeout(timer);
		clearInterval(ping);
		disconnect();
		void saved.then(options.release, options.release);
		if (code) emit({ type: "error", code });
		client.close(code ? 4000 : 1000);
	}
	function fail() {
		close("unavailable");
	}

	function send(input: object) {
		upstream?.send(JSON.stringify({ realtimeInput: input }));
	}

	function audio(chunk: Buffer) {
		send({
			audio: {
				data: chunk.toString("base64"),
				mimeType: `audio/pcm;rate=${TUTOR_INPUT_RATE}`,
			},
		});
	}

	// A mic can open before setup completes. Keep those first syllables, but
	// never accumulate an unlimited stream behind a stalled connection.
	function stream(chunk: Buffer | null) {
		if (!live) {
			queuedBytes += chunk?.length ?? 0;
			if (queuedBytes > TUTOR_INPUT_RATE * 2 * 10 || queued.length >= 600)
				return fail();
			queued.push(chunk);
			if (!upstream && prompt) connect();
			return;
		}
		if (!chunk) return send({ audioStreamEnd: true });
		if (!mic.push(chunk) || (upstream?.bufferedAmount ?? 0) > 512_000)
			return fail();
		audio(chunk);
	}

	function flush() {
		if (!turn || !live) return;
		if (handsFree) {
			if (!turn.context || continuation) return;
			if (turn.opening || turn.text) {
				if (turn.submitted) return;
				turn.submitted = true;
				send({ text: turn.opening ? conversationOpeningCue : turn.text });
				deadline(45_000, "unavailable");
			}
			for (const content of turn.pending.splice(0)) deliver(content);
			return;
		}
		if (!turn.started) {
			turn.started = true;
			send({ activityStart: {} });
			const text = turn.opening ? conversationOpeningCue : turn.text;
			if (text) send({ text });
		}
		for (const chunk of turn.recording.slice(turn.sent)) audio(chunk);
		turn.sent = turn.recording.length;
		if (!turn.ended || turn.submitted || !turn.context) return;
		turn.submitted = true;
		send({ activityEnd: {} });
		deadline(45_000, "unavailable");
	}

	function disconnect() {
		const socket = upstream;
		upstream = undefined;
		live = false;
		interrupted = false;
		retire = false;
		socket?.close();
	}

	// Gemini only knows what it heard on this connection, so a new one starts
	// from the saved messages and hears the current message from the beginning.
	function connect() {
		disconnect();
		mic = new LiveMicrophone();
		if (turn) {
			turn.started = false;
			turn.submitted = false;
			turn.sent = 0;
			turn.input = turn.text;
		}
		const socket = options.connect();
		upstream = socket;
		socket.on("open", () => {
			if (socket !== upstream) return socket.close();
			socket.send(
				JSON.stringify({
					setup: {
						model: `models/${conversationSystemModel}`,
						generationConfig: {
							responseModalities: ["AUDIO"],
							speechConfig: {
								voiceConfig: {
									prebuiltVoiceConfig: { voiceName: voice },
								},
							},
						},
						systemInstruction: { parts: [{ text: prompt }] },
						// Gemini waits for announced history before it listens, and a
						// new conversation has none to send.
						historyConfig: {
							initialHistoryInClientContent: history.length > 0,
						},
						realtimeInputConfig: handsFree
							? {
									automaticActivityDetection: {
										disabled: false,
										prefixPaddingMs: 280,
										// Give hesitant speakers time to finish a thought.
										endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
										silenceDurationMs: 400,
									},
									activityHandling: "START_OF_ACTIVITY_INTERRUPTS",
								}
							: { automaticActivityDetection: { disabled: true } },
						inputAudioTranscription: {},
						outputAudioTranscription: {},
					},
				}),
			);
		});
		socket.on("message", (data) => {
			if (socket !== upstream) return;
			try {
				receive(JSON.parse(data.toString()));
			} catch {
				fail();
			}
		});
		const lost = () => {
			if (socket !== upstream) return;
			if (!turn) return live ? disconnect() : fail();
			// Nothing has been answered yet, so the message can be sent again.
			if (
				turn.output ||
				turn.retried ||
				(handsFree && !turn.opening && !turn.text)
			)
				return fail();
			turn.retried = true;
			connect();
		};
		socket.on("error", lost);
		socket.on("close", lost);
	}

	function receive(event: Response) {
		if (event.error) return fail();
		if (event.goAway) {
			if (!turn) return disconnect();
			retire = true;
		}
		if (event.setupComplete && !live) {
			if (history.length)
				upstream?.send(
					JSON.stringify({
						clientContent: {
							turns: history.map(({ role, content }) => ({
								role: role === "assistant" ? "model" : "user",
								parts: [{ text: content }],
							})),
							turnComplete: true,
						},
					}),
				);
			live = true;
			if (!turn) deadline(IDLE_MS);
			emit({ type: "ready" });
			flush();
			queuedBytes = 0;
			for (const chunk of queued.splice(0)) stream(chunk);
		}

		if (handsFree && event.voiceActivity) {
			const { type, audioOffset } = event.voiceActivity;
			if (type === "ACTIVITY_START") startSpeaking(audioOffset);
			if (type === "ACTIVITY_END") stopSpeaking(audioOffset);
		}
		const content = event.serverContent;
		if (!content || !turn) return;
		// Input transcripts are independent of both the previous interrupted
		// output and the activity boundary. A late final can end the wait.
		if (
			content.inputTranscription?.text &&
			(turn.inputBytes || (handsFree && !turn.opening && !turn.text))
		) {
			if (turn.text && turn.input === turn.text) turn.input += " ";
			let fragment = content.inputTranscription.text;
			if (turn.continuing) {
				// Speech recognition capitalizes each new segment. Join articles
				// mid-sentence without changing names or the learner's wording.
				fragment = fragment.trimStart();
				if (trailsOff(turn.input))
					fragment = fragment.replace(/^(A|An|The)(?= [a-z])/, (word) =>
						word.toLowerCase(),
					);
				turn.input = `${turn.input.trimEnd()} `;
				turn.continuing = false;
			}
			turn.input += fragment;
			emit({ type: "input", turn: turn.id, text: turn.input });
			if (continuation && !trailsOff(turn.input)) {
				clearTimeout(continuation);
				continuation = undefined;
				flush();
			}
		}
		if (handsFree && (content.interrupted || interrupted)) {
			// The trailing turnComplete belongs to the interrupted reply, even
			// if the learner's next short utterance has already ended.
			interrupted = !content.turnComplete;
			return;
		}
		if (!turn?.submitted) return;
		if (handsFree && (!turn.context || continuation)) {
			// A quick answer can beat the previous upload and quota check, or
			// a learner finishing a sentence. Keep audio and captions in sync.
			for (const part of content.modelTurn?.parts ?? [])
				turn.pendingBytes += part.inlineData?.data.length ?? 0;
			if (
				turn.pending.length >= 128 ||
				turn.pendingBytes > (MAX_OUTPUT_BYTES * 4) / 3
			)
				return fail();
			turn.pending.push(content);
			return;
		}
		deliver(content);
	}

	function deliver(content: NonNullable<Response["serverContent"]>) {
		if (closed || !turn) return;
		if (content.outputTranscription?.text) {
			turn.output += content.outputTranscription.text;
			emit({ type: "output", turn: turn.id, text: turn.output });
		}
		for (const part of content.modelTurn?.parts ?? []) {
			const audio = part.inlineData;
			if (!audio?.data || !audio.mimeType.startsWith("audio/pcm")) continue;
			const bytes = Buffer.from(audio.data, "base64");
			turn.outputBytes += bytes.length;
			if (
				bytes.length % 2 ||
				turn.outputBytes > MAX_OUTPUT_BYTES ||
				client.bufferedAmount > MAX_OUTPUT_BYTES
			)
				return fail();
			turn.speech.push(bytes);
			turn.repliedAt ??= new Date();
			if (client.readyState === WebSocket.OPEN) client.send(bytes);
			// Gemini sends speech about as fast as it is spoken.
			deadline(20_000, "unavailable");
		}
		if (
			handsFree &&
			(content.waitingForInput || content.turnComplete) &&
			(!turn.input || !turn.outputBytes || !turn.output) &&
			!turn.opening
		) {
			// A noise or an aside that Gemini chooses not to answer isn't a
			// failed call and must not spend a reply or leave a spinner.
			emit({ type: "discarded", turn: turn.id });
			turn = undefined;
			options.release();
			deadline(IDLE_MS);
			return;
		}
		if (content.turnComplete) commit(turn);
	}

	// Save in the background. The learner may already be speaking again.
	function commit(done: NonNullable<typeof turn>) {
		done.input = done.input.trim();
		done.output = done.output.trim();
		if (!done.input && !done.opening) return close("speech");
		if (!done.context || !done.output || !done.outputBytes) return fail();
		const user = { id: "", role: "user", content: done.input };
		const reply = { id: "", role: "assistant", content: done.output };
		if (!done.opening) history.push(user);
		history.push(reply);
		turn = undefined;
		saved = done.context.save(done).then((pair) => {
			if (pair.user) user.id = pair.user.id;
			reply.id = pair.reply.id;
			emit({ type: "complete", turn: done.id, ...pair });
			if (turn || closed) return;
			options.release();
			if (client.readyState !== WebSocket.OPEN) return close();
			if (retire) disconnect();
			deadline(IDLE_MS);
		});
		saved.catch(fail);
	}

	function use(context: LiveContext) {
		// A different tab may have advanced the conversation since our last turn.
		const known = upstream && history.at(-1)?.id === context.history.at(-1)?.id;
		prompt = liveVoiceInstructions(context.prompt);
		voice = context.voice;
		if (known) return flush();
		// Never splice an in-flight microphone stream into another tab's history.
		if (handsFree && live && turn && !turn.opening && !turn.text) return fail();
		history = [...context.history];
		connect();
	}

	async function authorize(current: NonNullable<typeof turn>) {
		await saved;
		const context = await options.prepare();
		if (closed || turn !== current) return;
		if (context === "limit") return close("limit");
		// Another tab has already started this conversation.
		if (current.opening && context.history.length) return fail();
		current.context = context;
		use(context);
	}

	function startSpeaking(offset?: string) {
		if (turn && !turn.ended) return;
		clearTimeout(continuation);
		continuation = undefined;
		if (turn?.output && turn.outputBytes && (turn.input || turn.opening)) {
			commit(turn);
			if (closed) return;
		}
		mic.start(offset, Boolean(turn?.recording.length));
		if (!turn || turn.opening) {
			if (!options.claim()) return fail();
			turn = createTurn(++turns, "");
			void authorize(turn).catch(fail);
		} else {
			// A pause with no audible answer is still the same learner reply.
			turn.ended = false;
			turn.submitted = false;
			turn.pending = [];
			turn.pendingBytes = 0;
			turn.text = "";
			turn.output = "";
			turn.outputBytes = 0;
			turn.speech = [];
			turn.repliedAt = undefined;
			turn.continuing = Boolean(turn.input.trim());
		}
		emit({ type: "activity", turn: turn.id, active: true });
		deadline(130_000, "unavailable");
	}

	function stopSpeaking(offset?: string) {
		const clip = mic.end(offset);
		if (!turn || turn.ended || !clip) return;
		turn.inputBytes += clip.length;
		if (turn.inputBytes > MAX_INPUT_BYTES) return fail();
		if (clip.length) turn.recording.push(clip);
		turn.ended = true;
		turn.submitted = true;
		if (trailsOff(turn.input)) {
			continuation = setTimeout(() => {
				continuation = undefined;
				flush();
			}, CONTINUATION_MS);
		}
		emit({ type: "activity", turn: turn.id, active: false });
		deadline(45_000, "unavailable");
	}

	function begin(text = "", opening = false) {
		const previous = turn;
		if (previous?.ended) {
			if (
				(previous.input || previous.opening) &&
				previous.output &&
				previous.outputBytes
			) {
				// Speaking over the reply keeps the part the learner heard.
				commit(previous);
				if (closed) return;
			} else if (!previous.opening) {
				// Nothing was answered yet. This belongs to the same message.
				if (text) return fail();
				previous.ended = false;
				previous.resumedAt = previous.recording.length;
				if (previous.submitted) connect();
				return deadline(180_000, "unavailable");
			}
		}
		if (!options.claim()) return fail();
		turn = createTurn(opening ? OPENING_TURN : ++turns, text);
		if (text) emit({ type: "input", turn: turn.id, text });
		deadline(180_000, "unavailable");
		// Manual activity markers can lose a short interruption. Only the
		// hold-to-talk path needs to restart Gemini to cancel the previous reply.
		if ((!handsFree && previous) || (!upstream && prompt)) connect();
		else flush();
		void authorize(turn).catch(fail);
	}

	function cancel() {
		if (!turn || turn.ended) return;
		if (turn.resumedAt === undefined) turn = undefined;
		else {
			turn.recording.length = turn.resumedAt;
			turn.inputBytes = turn.recording.reduce((n, { length }) => n + length, 0);
			turn.ended = true;
		}
		if (!turn) {
			options.release();
			deadline(IDLE_MS);
		}
		// Gemini already heard part of the discarded speech.
		if (upstream) connect();
	}

	async function open() {
		const context = await options.prepare();
		if (closed) return;
		if (context === "limit") return close("limit");
		use(context);
	}

	deadline(20_000, "unavailable");
	client.on("close", () => {
		// Closing during capture discards the partial audio. Once submitted,
		// finish saving even if the learner reloads during playback. An opening
		// answers nobody, so the next connection gets a new one.
		if (!turn?.submitted || turn.opening) close();
	});
	client.on("error", fail);
	client.on("message", (data: Buffer, binary) => {
		if (closed) return;
		if (binary) {
			if (!data.length || data.length % 2) return fail();
			if (handsFree) {
				// Bound the rate of a continuous mic independently of the number
				// of detected turns. Allow short bursts after network stalls.
				const now = Date.now();
				audioClock =
					Math.max(audioClock, now) +
					(data.length * 1000) / (TUTOR_INPUT_RATE * 2);
				if (data.length < 320 || audioClock > now + 5000) return fail();
				return stream(data);
			}
			if (!turn || turn.ended) begin();
			if (closed || !turn) return;
			turn.inputBytes += data.length;
			if (turn.inputBytes > MAX_INPUT_BYTES || turn.recording.length > 6200)
				return fail();
			turn.recording.push(data);
			return flush();
		}
		try {
			const message = control.parse(JSON.parse(data.toString()));
			if ("pause" in message && handsFree) return stream(null);
			if ("cancel" in message && !handsFree) return cancel();
			if ("start" in message && live && !turn) return begin("", true);
			if ("text" in message && (!turn || turn.ended))
				return begin(message.text);
			if (
				"end" in message &&
				!handsFree &&
				turn &&
				!turn.ended &&
				turn.inputBytes >= TUTOR_INPUT_RATE * 2 * 0.16
			) {
				turn.ended = true;
				return flush();
			}
			fail();
		} catch {
			fail();
		}
	});
	void open().catch(fail);
}
