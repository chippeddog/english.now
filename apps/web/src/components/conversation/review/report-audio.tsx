import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { LoaderIcon, StopIcon, VolumeIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

type Clip = {
	id: string;
	text: string;
	url?: string | null;
	/** Play only this part of the recording, in seconds. */
	part?: { start: number; end: number };
};
const AudioContext = createContext<{
	active?: string;
	loading: boolean;
	recording: boolean;
	setRecording: (recording: boolean) => void;
	play: (clip: Clip) => void;
	stop: () => void;
} | null>(null);

export function ReportAudio({ children }: { children: ReactNode }) {
	const { t } = useTranslation("app");
	const request = useRef<AbortController | null>(null);
	const audio = useRef<HTMLAudioElement | null>(null);
	const timer = useRef<number | undefined>(undefined);
	const cache = useRef(new Map<string, string>());
	const [active, setActive] = useState<string>();
	const [loading, setLoading] = useState(false);
	const [recording, setRecording] = useState(false);

	const stop = useCallback(() => {
		request.current?.abort();
		window.clearTimeout(timer.current);
		audio.current?.pause();
		audio.current = null;
		setActive(undefined);
		setLoading(false);
	}, []);
	useEffect(() => {
		const clips = cache.current;
		return () => {
			stop();
			for (const url of clips.values()) URL.revokeObjectURL(url);
			clips.clear();
		};
	}, [stop]);

	async function play({ id, text, url, part }: Clip) {
		stop();
		if (id === active) return;
		const controller = new AbortController();
		request.current = controller;
		setActive(id);
		setLoading(true);
		function fail() {
			if (controller.signal.aborted) return;
			stop();
			toast.error(t("tutor.audioError"));
		}
		function finish() {
			if (!controller.signal.aborted) stop();
		}
		try {
			let src = url || cache.current.get(text);
			if (!src) {
				const response = await fetch(
					`${env.VITE_SERVER_URL}/api/pronunciation/tts`,
					{
						method: "POST",
						credentials: "include",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ text }),
						signal: controller.signal,
					},
				);
				if (!response.ok) throw new Error();
				const blob = await response.blob();
				if (controller.signal.aborted) return;
				if (!blob.size) throw new Error("Empty audio response");
				src = URL.createObjectURL(blob);
				cache.current.set(text, src);
			}
			const player = new Audio(src);
			audio.current = player;
			player.onended = finish;
			player.onerror = fail;
			if (part) {
				player.currentTime = part.start;
				// Time events are too far apart to stop on a single word.
				player.onplaying = () => {
					window.clearTimeout(timer.current);
					timer.current = window.setTimeout(
						finish,
						Math.max(0, part.end - player.currentTime) * 1000,
					);
				};
			}
			await player.play();
			if (!controller.signal.aborted) setLoading(false);
		} catch {
			fail();
		}
	}
	return (
		<AudioContext.Provider
			value={{ active, loading, play, stop, recording, setRecording }}
		>
			{children}
		</AudioContext.Provider>
	);
}

export function useReportAudio() {
	const value = useContext(AudioContext);
	if (!value) throw new Error("ReportAudio provider required");
	return value;
}

export function Listen({
	id,
	text,
	url,
	part,
	label,
	children,
	className,
}: Clip & { label: string; children?: ReactNode; className?: string }) {
	const { t } = useTranslation("app");
	const { active, loading, play, recording } = useReportAudio();
	const playing = id === active;
	return (
		<button
			type="button"
			aria-label={playing ? t("tutor.stop") : label}
			title={playing ? t("tutor.stop") : label}
			aria-pressed={playing}
			disabled={recording}
			onClick={() => play({ id, text, url, part })}
			className={cn(
				"inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EEF7FF] font-medium text-[#0062CC] text-sm outline-none hover:bg-[#DEEEFF] focus-visible:ring-[3px] focus-visible:ring-signal/40 disabled:cursor-default disabled:opacity-50",
				className,
			)}
		>
			{playing ? (
				loading ? (
					<LoaderIcon className="size-4 motion-safe:animate-spin" />
				) : (
					<StopIcon variant="filled" className="size-3.5" />
				)
			) : (
				<VolumeIcon className="size-[18px]" />
			)}
			{children}
		</button>
	);
}
