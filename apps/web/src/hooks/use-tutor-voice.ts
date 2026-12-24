import { TutorSpeech } from "@english.now/api/services/tutor-speech";
import { useTranslation } from "@english.now/i18n";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import {
	captureMicrophone,
	loadRecorder,
	loudness,
	speechPcm,
} from "@/lib/tutor-recorder";
import type { useTutorMessages } from "./use-tutor-messages";

// "locked" is a hold that goes on after the learner lets go of the button.
type Grip = "off" | "hold" | "locked";

const MIC_IDLE_MS = 60_000;

export function useTutorVoice({
	available,
	deviceId,
	chat,
	paused,
	typing,
}: {
	available: boolean;
	deviceId: string;
	chat: ReturnType<typeof useTutorMessages>;
	paused: boolean;
	typing: boolean;
}) {
	const { t } = useTranslation("app");
	const {
		audio,
		pushAudio,
		pauseMic,
		handsFree,
		discard: cancelSpeech,
		canSpeak,
	} = chat;
	const { prepare, stop } = audio;
	const { openDialog } = useUpgradeDialog();
	const [grip, setGrip] = useState<Grip>("off");
	const [full, setFull] = useState(false);
	const [open, setOpen] = useState(false);
	const [input, setInput] = useState<{
		stream: MediaStream;
		deviceId: string;
	}>();
	const turn = useRef<TutorSpeech | null>(null);
	/** How loud the learner is right now, from 0 to 1, for the glow. */
	const level = useRef(0);
	const holding = grip !== "off";
	const recording = handsFree
		? chat.learnerSpeaking
		: holding && Boolean(input);
	const suspended =
		!open ||
		paused ||
		!canSpeak ||
		(Boolean(audio.active) && !audio.active?.live) ||
		(handsFree ? typing : !holding || full);

	// The worklet outlives individual renders. Never restart it for a caption or
	// a change between learner and tutor speech.
	const latest = useRef({ suspended, discard, t });
	useLayoutEffect(() => {
		latest.current = { suspended, discard, t };
	});

	const closeMic = useCallback(() => {
		pauseMic();
		cancelSpeech();
		turn.current = null;
		setGrip("off");
		setOpen(false);
	}, [cancelSpeech, pauseMic]);

	useEffect(() => {
		const hide = () => {
			closeMic();
			stop();
		};
		const visibility = () => {
			if (document.hidden) hide();
		};
		window.addEventListener("pagehide", hide);
		document.addEventListener("visibilitychange", visibility);
		return () => {
			window.removeEventListener("pagehide", hide);
			document.removeEventListener("visibilitychange", visibility);
		};
	}, [closeMic, stop]);

	useEffect(() => {
		if (grip !== "hold") return;
		const blur = () => latest.current.discard();
		window.addEventListener("blur", blur);
		return () => window.removeEventListener("blur", blur);
	}, [grip]);

	// After a hold, keep the muted track warm for the next press.
	useEffect(() => {
		if (!open || handsFree || holding) return;
		const timer = setTimeout(() => setOpen(false), MIC_IDLE_MS);
		return () => clearTimeout(timer);
	}, [open, handsFree, holding]);

	useEffect(() => {
		if (!available || chat.reachedLimit) closeMic();
	}, [available, chat.reachedLimit, closeMic]);

	const failures = useRef(chat.failures);
	useEffect(() => {
		if (chat.failures !== failures.current) closeMic();
		failures.current = chat.failures;
	}, [chat.failures, closeMic]);

	useEffect(() => {
		if (paused) stop();
	}, [paused, stop]);

	useEffect(() => {
		if (!chat.connected) return;
		try {
			loadRecorder(prepare()).catch(() => {});
		} catch {
			// Recording reports its own error when the learner starts it.
		}
	}, [chat.connected, prepare]);

	function start(automatic: boolean) {
		if (!available || (!automatic && paused)) return;
		if (!canSpeak) return openDialog();
		if (!automatic || !audio.active?.live) stop();
		try {
			prepare();
		} catch {
			toast.error(t("tutor.recordError"));
			return;
		}
		if (automatic) chat.setHandsFree(true);
		else {
			turn.current = new TutorSpeech();
			setGrip("hold");
			setFull(false);
		}
		setOpen(true);
	}

	function discard() {
		cancelSpeech();
		turn.current = null;
		setGrip("off");
	}

	function finish() {
		const current = turn.current;
		if (!current) return;
		prepare();
		const { durationMs } = current;
		const tail = current.take();
		if (tail) {
			pushAudio(speechPcm(tail));
			chat.sendMessage();
		} else if (durationMs >= 160) toast.error(t("tutor.transcribeError"));
		else if (input) toast(t("tutorMic.hold"), { id: "hold-to-talk" });
		discard();
	}

	useLayoutEffect(() => {
		// Suspend the physical track too. Flush speech when the mic is muted,
		// settings or private help opens, or the learner switches to typing.
		if (suspended) pauseMic();
		for (const track of input?.stream.getAudioTracks() ?? [])
			track.enabled = !suspended;
	}, [input, suspended, pauseMic]);

	const capturing = open && !(paused && input?.deviceId !== deviceId);
	useEffect(() => {
		if (!capturing) return;
		const controller = new AbortController();
		const { signal } = controller;
		let stream: MediaStream | undefined;
		let started = false;
		const fail = () => {
			if (signal.aborted) return;
			closeMic();
			toast.error(latest.current.t("tutor.recordError"));
		};
		const ctx = prepare();
		const frame = (data: Float32Array) => {
			if (!stream || signal.aborted) return;
			if (!started) {
				started = true;
				setInput({ stream, deviceId });
			}
			const silent = latest.current.suspended || document.hidden;
			level.current = silent ? 0 : loudness(data);
			if (silent) return;
			// Keep sending while the tutor speaks. Gemini needs the whole
			// waveform, including quiet syllables and pauses, to detect turns.
			if (handsFree) return pushAudio(speechPcm(data));
			const current = turn.current;
			if (!current) return;
			if (current.push(data) === "full") setFull(true);
			const chunk = current.drain();
			if (chunk) pushAudio(speechPcm(chunk));
		};
		captureMicrophone(ctx, deviceId, signal, frame, fail)
			.then((media) => {
				stream = media;
			})
			.catch(fail);
		return () => {
			controller.abort();
			level.current = 0;
			setInput(undefined);
		};
	}, [capturing, deviceId, closeMic, prepare, pushAudio, handsFree]);

	return {
		available,
		audio,
		handsFree,
		muted: handsFree && !open,
		toggleMute: () => (open ? closeMic() : start(true)),
		holding,
		locked: grip === "locked",
		full,
		opening: open && !input,
		level,
		recording,
		busy: chat.sending,
		waiting: chat.waiting,
		paused: paused || typing,
		setHandsFree: (enabled: boolean) => {
			if (enabled) return start(true);
			closeMic();
			chat.setHandsFree(false);
		},
		hold: () => start(false),
		lock: () => setGrip((grip) => (grip === "hold" ? "locked" : grip)),
		discard,
		finish,
		sendText: () => chat.sendMessage(chat.draft),
	};
}
