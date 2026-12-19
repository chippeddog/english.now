import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import ClickableMessage from "@/components/conversation/clickable-message";
import {
	LanguagesIcon,
	LoaderIcon,
	PauseIcon,
	VolumeIcon,
} from "@/components/ui/icons";
import useAudioPlayback from "@/hooks/use-audio-playback";
import type { TutorMessage } from "@/hooks/use-tutor-messages";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

export type VocabularyMode = "off" | "word" | "phrase";

function TutorReply({
	message,
	autoTranslate,
	playing,
	loading,
	onPlay,
	live,
}: {
	message: TutorMessage;
	autoTranslate: boolean;
	playing: boolean;
	loading: boolean;
	onPlay: () => void;
	live: boolean;
}) {
	const trpc = useTRPC();
	const { t } = useTranslation("app");
	const [visible, setVisible] = useState(false);
	const { mutate, data, isPending, isError } = useMutation(
		trpc.conversation.translate.mutationOptions(),
	);
	const requested = useRef(false);
	useEffect(() => {
		if (autoTranslate && !requested.current) {
			requested.current = true;
			setVisible(true);
			mutate({ text: message.content });
		}
	}, [autoTranslate, mutate, message.content]);
	return (
		<>
			<div className="mt-1 flex items-center gap-1 ps-1 text-[#5B6478]">
				{!live && (
					<button
						type="button"
						className="grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-[#F5F7FA] hover:text-[#0062CC]"
						disabled={loading}
						onClick={onPlay}
						aria-label={t(playing ? "tutor.stop" : "tutor.listen")}
					>
						{loading ? (
							<LoaderIcon className="size-[18px] motion-safe:animate-spin" />
						) : playing ? (
							<PauseIcon className="size-[18px]" />
						) : (
							<VolumeIcon className="size-[19px] xl:size-6" />
						)}
					</button>
				)}
				<button
					type="button"
					className={cn(
						"grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-[#F5F7FA] hover:text-[#0062CC]",
						visible && "text-[#0062CC]",
					)}
					aria-label={t("tutor.translate")}
					aria-pressed={visible}
					disabled={isPending}
					onClick={() => {
						if (!data) {
							mutate({ text: message.content });
							setVisible(true);
						} else setVisible(!visible);
					}}
				>
					{isPending ? (
						<LoaderIcon className="size-4 motion-safe:animate-spin" />
					) : (
						<LanguagesIcon className="size-[19px] xl:size-6" />
					)}
				</button>
			</div>
			{visible && (data || isError) && (
				<p
					dir="auto"
					className="mb-2 max-w-[56ch] px-3 text-[#5B6478] text-sm leading-relaxed"
				>
					{data?.translation ?? t("tutor.translationError")}
				</p>
			)}
		</>
	);
}

export function Transcript({
	sessionId,
	messages,
	voice,
	autoPlay,
	autoTranslate,
	vocabMode,
	live,
	hidden,
}: {
	sessionId: string;
	messages: TutorMessage[];
	voice: string;
	autoPlay: boolean;
	autoTranslate: boolean;
	vocabMode: VocabularyMode;
	live: boolean;
	hidden: boolean;
}) {
	const { t } = useTranslation("app");
	const panel = useRef<HTMLDivElement>(null);
	const atEnd = useRef(true);
	const pinnedTop = useRef<number | null>(null);
	const followLatest = useCallback(() => {
		const log = panel.current;
		if (!log) return;
		log.scrollTop = log.scrollHeight;
		pinnedTop.current = log.scrollTop;
		atEnd.current = true;
	}, []);
	const last = messages.at(-1);
	const { playAudio, stopAudio, isPlaying } = useAudioPlayback(voice);
	const [loading, setLoading] = useState<string>();
	const request = useRef<AbortController | null>(null);
	const audio = useRef(new Map<string, string>());
	const stop = useCallback(() => {
		request.current?.abort();
		setLoading(undefined);
		stopAudio();
	}, [stopAudio]);
	const play = useCallback(
		async (message: TutorMessage) => {
			stop();
			const controller = new AbortController();
			request.current = controller;
			const key = `${message.id}:${voice}`;
			try {
				let sound = audio.current.get(key);
				if (!sound) {
					setLoading(message.id);
					const response = await fetch(
						`${env.VITE_SERVER_URL}/api/conversation/speak`,
						{
							method: "POST",
							headers: { "Content-Type": "application/json" },
							credentials: "include",
							body: JSON.stringify({ text: message.content, voice }),
							signal: controller.signal,
						},
					);
					if (!response.ok) throw new Error();
					const result: { audio: string } = await response.json();
					sound = result.audio;
					audio.current.set(key, sound);
				}
				if (!controller.signal.aborted) playAudio(sound, message.id);
			} catch {
				if (!controller.signal.aborted) toast.error(t("tutor.audioError"));
			} finally {
				if (!controller.signal.aborted) setLoading(undefined);
			}
		},
		[playAudio, stop, t, voice],
	);

	useEffect(() => stop, [stop]);
	const autoplayed = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (!autoPlay || live || last?.role === "user") {
			stop();
			return;
		}
		if (last && !last.pending && last.id !== autoplayed.current) {
			autoplayed.current = last.id;
			void play(last);
		}
	}, [autoPlay, live, last, play, stop]);

	useEffect(() => {
		if (!hidden && (atEnd.current || last?.role === "user")) followLatest();
	}, [last, hidden, followLatest]);

	// A speaking prompt or No rush controls can resize the log without adding
	// a message. Keep the newest line visible unless the learner scrolled up.
	useEffect(() => {
		const log = panel.current;
		if (!log || hidden) return;
		const observer = new ResizeObserver(() => {
			if (atEnd.current) followLatest();
		});
		observer.observe(log);
		return () => observer.disconnect();
	}, [hidden, followLatest]);

	return (
		<div
			ref={panel}
			role="log"
			aria-label={t("tutor.transcript")}
			aria-live="polite"
			className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-1 py-4 sm:py-6 xl:space-y-7 xl:py-8"
			onScroll={(event) => {
				const el = event.currentTarget;
				// A programmatic scroll event may arrive after another resize.
				if (el.scrollTop === pinnedTop.current) return;
				pinnedTop.current = null;
				atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
			}}
		>
			{hidden ? (
				<p className="mt-10 text-center text-[#5B6478] text-sm">
					{t("tutor.captionsOff")}
				</p>
			) : messages.length === 0 ? (
				<p className="mt-10 text-center text-[#5B6478] text-sm">
					{t(live ? "call.captionsEmpty" : "tutor.firstMessage")}
				</p>
			) : (
				messages.map((message) => {
					const learner = message.role === "user";
					return (
						<div
							key={message.id}
							className={cn(
								"flex flex-col items-start",
								learner && "items-end",
							)}
						>
							<div
								lang="en"
								dir="ltr"
								className={cn(
									"max-w-[90%] whitespace-pre-wrap rounded-[18px] px-4 py-3 text-[16px] leading-relaxed [overflow-wrap:anywhere] sm:text-[17px] xl:max-w-[85%] xl:px-5 xl:py-3.5 xl:text-[clamp(1.25rem,1.64vw,1.625rem)] xl:leading-[1.3]",
									learner
										? "rounded-br-md bg-[#0062CC] text-white"
										: "rounded-bl-md bg-[#F0F2F6] text-[#172033]",
								)}
							>
								<span className="sr-only">
									{t(learner ? "tutor.you" : "tutor.ai")}{" "}
								</span>
								{message.pending && !message.content ? (
									<LoaderIcon className="size-5 motion-safe:animate-spin" />
								) : (
									<ClickableMessage
										sessionId={sessionId}
										content={message.content}
										vocabMode={vocabMode}
										disabled={message.pending}
									/>
								)}
							</div>
							{!learner && !message.pending && (
								<TutorReply
									message={message}
									live={live}
									autoTranslate={autoTranslate && last?.id === message.id}
									playing={isPlaying === message.id}
									loading={loading === message.id}
									onPlay={() =>
										isPlaying === message.id ? stop() : void play(message)
									}
								/>
							)}
						</div>
					);
				})
			)}
		</div>
	);
}
