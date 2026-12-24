import {
	OPENING_TURN,
	type TutorLiveEvent,
} from "@english.now/api/services/tutor-live";
import { useTranslation } from "@english.now/i18n";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { TutorLiveClient } from "@/lib/tutor-live";
import { LIVE_REPLY, useTutorAudio } from "./use-tutor-audio";

export type TutorMessage = {
	id: string;
	role: string;
	content: string;
	audioUrl?: string | null;
	metadata?: { voiceReplyId?: string } | null;
	pending?: boolean;
};

// Exchanges that are not saved yet. An interrupted reply can still be saving
// while the learner starts the next one.
type Live = {
	/** Gemini has detected learner speech and is still listening. */
	activity?: number;
	/** The learner's message was sent and the reply has not started. */
	waiting: boolean;
	/** Typed text to show until the server confirms the message. */
	text: string;
	exchanges: { turn: number; input: string; output: string }[];
};

const IDLE: Live = {
	activity: undefined,
	waiting: false,
	text: "",
	exchanges: [],
};

export function useTutorMessages({
	sessionId,
	history,
	remaining,
	tutorId,
	autoPlay,
	available,
	paused,
}: {
	sessionId: string;
	history: TutorMessage[];
	remaining: number | null;
	tutorId: string;
	autoPlay: boolean;
	available: boolean;
	paused: boolean;
}) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	const audio = useTutorAudio(tutorId);
	const [draft, setDraft] = useState("");
	const [saved, setSaved] = useState(history);
	const [connected, setConnected] = useState(false);
	const [handsFree, setHandsFree] = useState(false);
	const [failures, setFailures] = useState(0);
	const [sent, setSent] = useState(0);
	// Socket events can arrive faster than React renders.
	const live = useRef(IDLE);
	const [{ waiting, text, exchanges, activity }, render] = useState(IDLE);
	const speaking = useRef(false);
	const update = useCallback((next: Partial<Live>) => {
		live.current = { ...live.current, ...next };
		render(live.current);
	}, []);
	const sending = waiting || exchanges.length > 0 || activity !== undefined;
	const reachedLimit = remaining !== null && sent >= remaining;
	// Adding to a message before its reply does not use another reply.
	const canSpeak =
		waiting ||
		activity !== undefined ||
		remaining === null ||
		sent + exchanges.length < remaining;

	function receive(event: TutorLiveEvent | ArrayBuffer) {
		if (event instanceof ArrayBuffer) {
			if (!document.hidden) audio.enqueue(event);
			return;
		}
		const { waiting, exchanges, text, activity } = live.current;
		if (event.type === "ready") {
			setConnected(true);
			// The tutor speaks first in a new conversation, once per visit.
			if (
				connected ||
				saved.length ||
				speaking.current ||
				waiting ||
				activity !== undefined
			)
				return;
			update({ exchanges: [{ turn: OPENING_TURN, input: "", output: "" }] });
			audio.startStream(autoPlay && !paused);
			client.send(JSON.stringify({ start: true }), true);
			return;
		}
		if (event.type === "error") {
			// The connection is restored in the background while nobody uses it.
			// Without an opening, the learner can still start the conversation.
			if (
				!handsFree &&
				!speaking.current &&
				!waiting &&
				exchanges.every(({ turn }) => turn === OPENING_TURN)
			) {
				if (exchanges.length) {
					update(IDLE);
					audio.stop();
				}
				return;
			}
			const unsent = (exchanges.at(-1)?.input || text).trim();
			if (!speaking.current && unsent) setDraft(unsent);
			speaking.current = false;
			update(IDLE);
			audio.stop();
			setFailures((n) => n + 1);
			if (event.code === "limit") openDialog();
			else
				toast.error(
					t(
						event.code === "speech"
							? "tutor.transcribeError"
							: "tutor.sendError",
					),
				);
			return;
		}
		if (event.type === "activity") {
			if (event.active) {
				// Clear every queued sample, including speech already generated
				// but still playing at the learner's chosen speed.
				audio.stop();
				skipOpening();
				update({ activity: event.turn, waiting: false, text: "" });
			} else {
				update({ activity: undefined, waiting: true });
				audio.startStream(autoPlay && !paused && !document.hidden);
			}
			return;
		}
		if (event.type === "discarded") {
			audio.stop();
			update({
				activity: undefined,
				waiting: false,
				text: "",
				exchanges: exchanges.filter(({ turn }) => turn !== event.turn),
			});
			return;
		}
		if (event.type === "complete") {
			const newer = exchanges.filter(({ turn }) => turn > event.turn);
			if (
				!speaking.current &&
				activity === undefined &&
				!waiting &&
				!newer.length
			)
				audio.endStream(event.reply.id);
			const { user, reply } = event;
			setSaved((prev) => [...prev, ...(user ? [user] : []), reply]);
			setSent((n) => n + 1);
			update({ exchanges: newer });
			return;
		}
		const current = exchanges.find(({ turn }) => turn === event.turn) ?? {
			turn: event.turn,
			input: "",
			output: "",
		};
		update({
			waiting: waiting && event.type === "input",
			exchanges: [
				...exchanges.filter((exchange) => exchange !== current),
				{ ...current, [event.type]: event.text },
			],
		});
	}

	const listener = useRef(receive);
	useLayoutEffect(() => {
		listener.current = receive;
	});
	const client = useMemo(
		() =>
			new TutorLiveClient(sessionId, handsFree, (event) =>
				listener.current(event),
			),
		[sessionId, handsFree],
	);
	// Connect with the page, before the learner's first word.
	useEffect(() => {
		if (!available || reachedLimit) return;
		const connect = () => {
			if (!document.hidden) client.connect();
		};
		// Strict Mode remounts once in development. Skip the discarded connection.
		const timer = setTimeout(connect);
		document.addEventListener("visibilitychange", connect);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", connect);
			client.close();
		};
	}, [client, available, reachedLimit]);

	const discard = useCallback(() => {
		if (!speaking.current) return;
		speaking.current = false;
		client.send(JSON.stringify({ cancel: true }));
	}, [client]);

	// A learner who speaks before the tutor does starts the conversation.
	const skipOpening = useCallback(() => {
		const { exchanges } = live.current;
		if (exchanges[0]?.turn === OPENING_TURN && !exchanges[0].output)
			update({ exchanges: exchanges.slice(1) });
	}, [update]);

	const pushAudio = useCallback(
		(pcm: ArrayBuffer) => {
			if (!pcm.byteLength) return;
			if (handsFree) return client.send(pcm);
			skipOpening();
			speaking.current = true;
			client.send(pcm);
		},
		[client, skipOpening, handsFree],
	);
	const pauseMic = useCallback(() => client.pauseMic(), [client]);

	// Speech was already streamed, so sending it only marks its end.
	function sendMessage(message?: string) {
		const typed = message?.trim();
		if (
			message === undefined
				? !speaking.current
				: !typed || waiting || activity !== undefined
		)
			return;
		if (!canSpeak) {
			discard();
			openDialog();
			return;
		}
		speaking.current = false;
		skipOpening();
		if (typed) setDraft("");
		update({ waiting: true, text: typed ?? "" });
		audio.startStream(autoPlay);
		client.send(JSON.stringify(typed ? { text: typed } : { end: true }), true);
	}

	const messages = useMemo(() => {
		const list = [...saved];
		for (const { turn, input, output } of exchanges) {
			const opening = turn === OPENING_TURN;
			if (!opening)
				list.push({
					id: `live-user-${turn}`,
					role: "user",
					content: input,
					pending: true,
				});
			if (opening || (input && activity !== turn) || output)
				list.push({
					id:
						turn === exchanges.at(-1)?.turn ? LIVE_REPLY : `live-reply-${turn}`,
					role: "assistant",
					content: output,
					pending: true,
				});
		}
		if (waiting && exchanges.every(({ output }) => output))
			list.push({
				id: "live-user",
				role: "user",
				content: text,
				pending: true,
			});
		return list;
	}, [saved, exchanges, activity, waiting, text]);

	return {
		messages,
		draft,
		setDraft,
		connected,
		sending,
		waiting,
		sendMessage,
		reachedLimit,
		canSpeak,
		audio,
		pushAudio,
		pauseMic,
		handsFree,
		setHandsFree,
		learnerSpeaking: activity !== undefined,
		discard,
		failures,
	};
}
