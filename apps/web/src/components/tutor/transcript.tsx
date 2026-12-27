import { useTranslation } from "@english.now/i18n";
import { useMutation } from "@tanstack/react-query";
import {
	memo,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import ClickableMessage from "@/components/conversation/clickable-message";
import {
	BookmarkIcon,
	LanguagesIcon,
	LoaderIcon,
	PauseIcon,
	VolumeIcon,
} from "@/components/ui/icons";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { useTutorAudio } from "@/hooks/use-tutor-audio";
import type { TutorMessage } from "@/hooks/use-tutor-messages";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

const actionClass =
	"grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg outline-none hover:bg-mist hover:text-cobalt focus-visible:ring-2 focus-visible:ring-signal";

function TutorReply({
	message,
	autoTranslate,
	playing,
	loading,
	onPlay,
	selecting,
	vocabularyButton,
	onToggleVocabulary,
	disabled,
}: {
	message: TutorMessage;
	autoTranslate: boolean;
	playing: boolean;
	loading: boolean;
	onPlay: () => void;
	selecting: boolean;
	vocabularyButton: RefObject<HTMLButtonElement | null>;
	onToggleVocabulary: () => void;
	disabled: boolean;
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
			<div className="mt-1 flex items-center gap-0.5 px-1 text-slate-ink">
				<button
					type="button"
					className={actionClass}
					disabled={disabled}
					onClick={onPlay}
					aria-label={t(playing || loading ? "tutor.stop" : "tutor.listen")}
				>
					{loading ? (
						<LoaderIcon className="size-4 motion-safe:animate-spin" />
					) : playing ? (
						<PauseIcon className="size-4" />
					) : (
						<VolumeIcon className="size-4" />
					)}
				</button>
				<button
					type="button"
					className={cn(actionClass, visible && "text-cobalt")}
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
						<LanguagesIcon className="size-4" />
					)}
				</button>
				<div className="@container flex-1">
					{selecting && (
						<span className="@min-[9rem]:block hidden pe-2 text-end font-medium text-cobalt text-xs">
							{t("tutor.pickWord")}
						</span>
					)}
				</div>
				<Tooltip>
					<TooltipTrigger asChild>
						<button
							ref={vocabularyButton}
							type="button"
							className={cn(
								actionClass,
								selecting && "bg-ice text-cobalt hover:bg-ice",
							)}
							aria-label={t("nav.vocabulary")}
							aria-pressed={selecting}
							disabled={!/\p{L}/u.test(message.content)}
							onClick={onToggleVocabulary}
						>
							<BookmarkIcon
								className="size-4"
								variant={selecting ? "filled" : "outlined"}
							/>
						</button>
					</TooltipTrigger>
					<TooltipContent side="bottom">{t("nav.vocabulary")}</TooltipContent>
				</Tooltip>
			</div>
			{visible && (data || isError) && (
				<p
					dir="auto"
					className="mb-1 max-w-[56ch] px-3 text-[#5B6478] text-[13px] leading-relaxed"
				>
					{data?.translation ?? t("tutor.translationError")}
				</p>
			)}
		</>
	);
}

// A caption update or clock tick must not re-render the whole conversation.
const Message = memo(function Message({
	sessionId,
	message,
	playing,
	loading,
	play,
	stop,
	autoTranslate,
	selecting,
	onSelectMessage,
	disabled,
}: {
	sessionId: string;
	message: TutorMessage;
	playing: boolean;
	loading: boolean;
	play: (message: TutorMessage) => Promise<void>;
	stop: () => void;
	autoTranslate: boolean;
	selecting: boolean;
	onSelectMessage: (id: string | null) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation("app");
	const learner = message.role === "user";
	const vocabularyButton = useRef<HTMLButtonElement>(null);
	return (
		<div
			data-vocabulary-message={selecting || undefined}
			className={cn("w-fit max-w-[85%] sm:max-w-[80%]", learner && "ms-auto")}
		>
			<div
				lang="en"
				dir="ltr"
				className={cn(
					"w-fit max-w-full whitespace-pre-wrap rounded-[18px] px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere] sm:px-4 sm:text-[15px]",
					learner
						? "rounded-br-md bg-[#0062CC] text-white"
						: "rounded-bl-md bg-[#F0F2F6] text-[#172033]",
					selecting && "bg-ice ring-1 ring-cobalt/25",
				)}
			>
				<span className="sr-only">
					{t(learner ? "tutor.you" : "tutor.ai")}{" "}
				</span>
				{message.pending && !message.content ? (
					<LoaderIcon className="size-5 motion-safe:animate-spin" />
				) : selecting ? (
					<ClickableMessage
						sessionId={sessionId}
						content={message.content}
						onExit={() => {
							onSelectMessage(null);
							vocabularyButton.current?.focus();
						}}
					/>
				) : (
					message.content
				)}
			</div>
			{message.pending && playing && (
				<button
					type="button"
					aria-label={t("tutor.stop")}
					onClick={stop}
					className="mt-1 grid size-8 cursor-pointer place-items-center rounded-lg text-cobalt hover:bg-mist"
				>
					<PauseIcon className="size-4" />
				</button>
			)}
			{message.role === "assistant" && !message.pending && (
				<TutorReply
					message={message}
					disabled={disabled}
					autoTranslate={autoTranslate}
					playing={playing}
					loading={loading}
					selecting={selecting}
					vocabularyButton={vocabularyButton}
					onToggleVocabulary={() =>
						onSelectMessage(selecting ? null : message.id)
					}
					onPlay={() => (playing ? stop() : void play(message))}
				/>
			)}
		</div>
	);
});

export function Transcript({
	sessionId,
	messages,
	audio,
	autoTranslate,
	connecting,
	disabled,
}: {
	sessionId: string;
	messages: TutorMessage[];
	audio: ReturnType<typeof useTutorAudio>;
	autoTranslate: boolean;
	/** The tutor is about to speak, so do not invite the learner to start. */
	connecting: boolean;
	disabled: boolean;
}) {
	const { t } = useTranslation("app");
	const [vocabularyId, setVocabularyId] = useState<string | null>(null);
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
	useEffect(() => {
		if (atEnd.current || last?.role === "user") followLatest();
	}, [last, followLatest]);

	// A speaking prompt or a hint can resize the log without adding
	// a message. Keep the newest line visible unless the learner scrolled up.
	useEffect(() => {
		const log = panel.current;
		if (!log) return;
		const observer = new ResizeObserver(() => {
			if (atEnd.current) followLatest();
		});
		observer.observe(log);
		return () => observer.disconnect();
	}, [followLatest]);

	return (
		<div
			ref={panel}
			role="log"
			aria-label={t("tutor.transcript")}
			aria-live="polite"
			className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-1 pt-6 pb-3 sm:pb-4"
			onScroll={(event) => {
				const el = event.currentTarget;
				// A programmatic scroll event may arrive after another resize.
				if (el.scrollTop === pinnedTop.current) return;
				pinnedTop.current = null;
				atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
			}}
		>
			{messages.length === 0
				? !connecting && (
						<p className="mt-10 text-center text-[#5B6478] text-sm">
							{t("tutor.firstMessage")}
						</p>
					)
				: messages.map((message) => {
						const active = audio.active?.id === message.id;
						return (
							<Message
								key={message.id}
								sessionId={sessionId}
								message={message}
								playing={active}
								loading={active && Boolean(audio.active?.loading)}
								play={audio.play}
								stop={audio.stop}
								autoTranslate={autoTranslate && last?.id === message.id}
								selecting={vocabularyId === message.id}
								onSelectMessage={setVocabularyId}
								disabled={disabled}
							/>
						);
					})}
		</div>
	);
}
