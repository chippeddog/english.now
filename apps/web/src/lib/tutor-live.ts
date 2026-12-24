import type { TutorLiveEvent } from "@english.now/api/services/tutor-live";
import { env } from "@english.now/env/client";

// One authenticated connection for the whole session. It opens with the page,
// so speech streams to Gemini from the first word instead of waiting in a queue.
export class TutorLiveClient {
	private socket?: WebSocket;
	private queue: (ArrayBuffer | string)[] = [];
	private timeout?: ReturnType<typeof setTimeout>;
	private retry?: ReturnType<typeof setTimeout>;
	private attempts = 0;
	private awaitingReply = false;
	private activeTurn = 0;
	private streaming = false;

	constructor(
		private sessionId: string,
		private handsFree: boolean,
		private receive: (event: TutorLiveEvent | ArrayBuffer) => void,
	) {}

	close() {
		clearTimeout(this.timeout);
		clearTimeout(this.retry);
		this.retry = undefined;
		this.awaitingReply = false;
		this.activeTurn = 0;
		this.streaming = false;
		this.queue = [];
		const { socket } = this;
		this.socket = undefined;
		socket?.close();
	}

	private fail(code: "limit" | "speech" | "unavailable") {
		this.close();
		if (code !== "limit") {
			const delay = Math.min(1000 * 2 ** this.attempts++, 15_000);
			this.retry = setTimeout(() => this.connect(), delay);
		}
		this.receive({ type: "error", code });
	}

	private expect(ms: number) {
		clearTimeout(this.timeout);
		this.timeout = setTimeout(() => this.fail("unavailable"), ms);
	}

	connect() {
		if (this.socket) return;
		clearTimeout(this.retry);
		this.retry = undefined;
		const url = new URL("/ws/tutor", env.VITE_SERVER_URL);
		url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
		url.searchParams.set("sessionId", this.sessionId);
		if (this.handsFree) url.searchParams.set("handsFree", "1");
		const ws = new WebSocket(url);
		this.socket = ws;
		ws.binaryType = "arraybuffer";
		this.expect(12_000);
		ws.onopen = () => {
			if (this.socket !== ws) return;
			clearTimeout(this.timeout);
			if (this.awaitingReply) this.expect(50_000);
			for (const packet of this.queue) ws.send(packet);
			this.queue = [];
		};
		ws.onmessage = ({ data }) => {
			if (this.socket !== ws) return;
			if (this.awaitingReply) this.expect(50_000);
			if (data instanceof ArrayBuffer) return this.receive(data);
			const event: TutorLiveEvent = JSON.parse(data);
			if (event.type === "error") return this.fail(event.code);
			if (event.type === "ready") this.attempts = 0;
			else if (event.type === "complete" || event.type === "discarded") {
				if (event.turn >= this.activeTurn) {
					clearTimeout(this.timeout);
					this.awaitingReply = false;
				}
			} else {
				// The reply after an interrupted one is still on its way.
				this.activeTurn = event.turn;
				this.awaitingReply = true;
				this.expect(
					event.type === "activity" && event.active ? 135_000 : 50_000,
				);
			}
			this.receive(event);
		};
		ws.onclose = ({ code }) => {
			if (this.socket !== ws) return;
			// The server closes a connection nobody has used for a while. The next
			// message opens a new one.
			if (code === 1000 && !this.awaitingReply) this.close();
			else this.fail("unavailable");
		};
	}

	pauseMic() {
		if (!this.streaming) return;
		this.streaming = false;
		this.send(JSON.stringify({ pause: true }));
	}

	send(packet: ArrayBuffer | string, awaitReply = false) {
		// Resuming after a long pause can release many held frames at once.
		if (packet instanceof ArrayBuffer && packet.byteLength > 8_000) {
			for (let offset = 0; offset < packet.byteLength; offset += 8_000)
				this.send(packet.slice(offset, offset + 8_000));
			return;
		}
		if (this.socket && this.socket.readyState >= WebSocket.CLOSING)
			this.close();
		if (this.handsFree && packet instanceof ArrayBuffer) {
			if (this.retry) return;
			this.streaming = true;
		}
		this.connect();
		const ws = this.socket;
		if (!ws) return;
		const opened = ws.readyState === WebSocket.OPEN;
		if (awaitReply) {
			this.awaitingReply = true;
			if (opened) this.expect(50_000);
		}
		if (!opened) this.queue.push(packet);
		else if (ws.bufferedAmount > 1024 * 1024) this.fail("unavailable");
		else ws.send(packet);
	}
}
