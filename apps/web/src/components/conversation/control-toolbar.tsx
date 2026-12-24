import { useTranslation } from "@english.now/i18n";
import { useMutation } from "@tanstack/react-query";
import { type RefObject, useEffect, useRef, useState } from "react";
import {
	HandsFreeStatus,
	HoldToTalk,
	SideButton,
} from "@/components/tutor/voice-controls";
import { Button } from "@/components/ui/button";
import {
	ArrowUpIcon,
	KeyboardIcon,
	LightbulbIcon,
	LoaderIcon,
	MicIcon,
	MicOffIcon,
	RefreshIcon,
	XIcon,
} from "@/components/ui/icons";
import type { useTutorMessages } from "@/hooks/use-tutor-messages";
import type { useTutorVoice } from "@/hooks/use-tutor-voice";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { VoiceGlow } from "./voice-glow";

export function ControlToolbar({
	sessionId,
	name,
	chat,
	composer,
	typing,
	onTypingChange,
	mic,
	prompt,
	onDismissPrompt,
}: {
	sessionId: string;
	name: string;
	chat: ReturnType<typeof useTutorMessages>;
	composer: RefObject<HTMLInputElement | null>;
	typing: boolean;
	onTypingChange: (typing: boolean) => void;
	mic: ReturnType<typeof useTutorVoice>;
	prompt?: string;
	onDismissPrompt: () => void;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const hint = useMutation(trpc.conversation.hint.mutationOptions());
	const [hintFor, setHintFor] = useState<string>();
	const [canceling, setCanceling] = useState(false);
	const last = chat.messages.at(-1);
	const lastId = last?.id ?? "start";
	const showHint = hintFor === lastId;
	const getHint = () => {
		setHintFor(lastId);
		hint.mutate({ sessionId });
	};
	const { busy, recording, waiting } = mic;
	const hasText = Boolean(chat.draft.trim());
	const thinking =
		waiting ||
		(last?.role === "assistant" && last.pending === true && !last.content);
	const listening =
		mic.handsFree &&
		!mic.muted &&
		!mic.paused &&
		!mic.opening &&
		!mic.audio.active;
	const glow = canceling
		? "off"
		: mic.holding || recording
			? "listen"
			: thinking
				? "think"
				: listening
					? "listen"
					: "off";
	const prevDraft = useRef(chat.draft);

	// Open the typing composer automatically when a failed reply restores a draft
	// or AskTutor inserts text into the draft.
	useEffect(() => {
		if (!prevDraft.current.trim() && chat.draft.trim()) {
			onTypingChange(true);
		}
		prevDraft.current = chat.draft;
	}, [chat.draft, onTypingChange]);

	useEffect(() => {
		if (typing) {
			composer.current?.focus();
		}
	}, [typing, composer]);

	const handsFreeLabel = t(mic.muted ? "call.unmute" : "call.mute");

	const typeButton = (
		<SideButton
			icon={KeyboardIcon}
			label={t("tutorMic.typeButton")}
			onClick={() => onTypingChange(true)}
		/>
	);
	const hintButton = (
		<SideButton
			icon={LightbulbIcon}
			label={t("tutor.hint")}
			tone={showHint ? "active" : "neutral"}
			disabled={busy}
			aria-expanded={showHint}
			aria-pressed={showHint}
			onClick={() => (showHint ? setHintFor(undefined) : getHint())}
		/>
	);

	return (
		<>
			<VoiceGlow mode={glow} level={mic.level} />
			{prompt && !showHint && (
				<div className="mb-2 flex max-h-[18dvh] items-start gap-2 overflow-auto rounded-2xl bg-[#EEF7FF] py-2 ps-3.5 pe-2">
					<p
						lang="en"
						dir="ltr"
						className="min-w-0 flex-1 py-1 text-sm leading-relaxed [overflow-wrap:anywhere] sm:text-[15px]"
					>
						{prompt}
					</p>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("tutor.dismiss")}
						onClick={onDismissPrompt}
					>
						<XIcon className="size-4" />
					</Button>
				</div>
			)}
			{showHint && (
				<div className="mb-2 max-h-[24dvh] overflow-auto rounded-2xl bg-[#EEF7FF] p-3.5 text-sm">
					<div className="flex items-center gap-1.5 text-[#0062CC]">
						<LightbulbIcon className="size-4" />
						<span className="flex-1 font-semibold text-[13px]">
							{t("tutor.try")}
						</span>
						<Button
							variant="ghost"
							size="icon-sm"
							disabled={hint.isPending}
							aria-label={t("tutor.newHint")}
							onClick={getHint}
						>
							<RefreshIcon
								className={cn(
									"size-4",
									hint.isPending && "motion-safe:animate-spin",
								)}
							/>
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label={t("tutor.dismiss")}
							onClick={() => setHintFor(undefined)}
						>
							<XIcon className="size-4" />
						</Button>
					</div>
					{hint.data && (
						<>
							<p lang="en" dir="ltr" className="mt-1 text-sm sm:text-[15px]">
								{hint.data.suggestion.text}
							</p>
							<p dir="auto" className="mt-1 text-[#5B6478] text-[13px]">
								{hint.data.suggestion.translation}
							</p>
						</>
					)}
					{hint.isError && <p role="alert">{t("tutor.hintError")}</p>}
				</div>
			)}
			{mic.handsFree && <HandsFreeStatus name={name} mic={mic} />}
			{!typing && mic.holding && mic.full && (
				<output className="mx-auto mb-2 block w-fit rounded-full bg-[#F5F7FA] px-3 py-1 font-medium text-xs ring-1 ring-[#172033]/[0.06]">
					{t("tutorMic.full")}
				</output>
			)}
			{typing ? (
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (!waiting && !recording && hasText) mic.sendText();
					}}
					className="flex items-center gap-1.5 rounded-full border border-[#172033]/18 bg-white p-1.5 ps-2 shadow-[0_1px_2px_rgba(23,32,51,0.04)] focus-within:border-signal focus-within:ring-2 focus-within:ring-signal/15"
				>
					<button
						type="button"
						aria-label={t("tutorMic.voiceButton")}
						title={t("tutorMic.voiceButton")}
						onClick={() => onTypingChange(false)}
						className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#EEF1F5] text-[#172033] transition-colors hover:bg-[#E5EAF2] focus-visible:ring-2 focus-visible:ring-signal"
					>
						<MicIcon className="size-4" />
					</button>
					<input
						ref={composer}
						value={chat.draft}
						maxLength={2000}
						disabled={mic.holding}
						onChange={(event) => chat.setDraft(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Escape" && !chat.draft.trim()) {
								onTypingChange(false);
							}
						}}
						aria-label={t("tutor.message", { name })}
						placeholder={t("tutorMic.type")}
						className="h-9 min-w-0 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-[#5B6478] sm:text-[15px]"
					/>
					<button
						type="button"
						disabled={busy}
						aria-label={t("tutor.hint")}
						aria-expanded={showHint}
						onClick={() => (showHint ? setHintFor(undefined) : getHint())}
						className={cn(
							"grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#5B6478] transition-colors hover:bg-[#EEF1F5] hover:text-[#172033] focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-50",
							showHint &&
								"bg-cobalt text-white hover:bg-cobalt-hover hover:text-white",
						)}
					>
						<LightbulbIcon className="size-4" />
					</button>
					<Button
						type="submit"
						aria-label={t("tutor.send")}
						variant="cobalt"
						size="icon"
						disabled={waiting || recording || !hasText}
						className="size-9 rounded-full"
					>
						<ArrowUpIcon className="size-4" />
					</Button>
				</form>
			) : (
				<div className="mx-auto grid max-w-xs grid-cols-3 place-items-center gap-2 pt-1">
					{mic.handsFree ? (
						<>
							{typeButton}
							<button
								type="button"
								aria-label={handsFreeLabel}
								title={handsFreeLabel}
								onClick={mic.toggleMute}
								className={cn(
									"grid size-[72px] cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,box-shadow,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 motion-safe:active:scale-[0.97] sm:size-[76px]",
									mic.muted
										? "bg-ink text-white hover:bg-ink/90"
										: "bg-cobalt text-white hover:bg-cobalt-hover",
									recording && !mic.muted && "ring-[6px] ring-cobalt/15",
								)}
							>
								{mic.muted ? (
									<MicOffIcon className="size-7" />
								) : mic.opening ? (
									<LoaderIcon className="size-7 motion-safe:animate-spin" />
								) : (
									<MicIcon className="size-7" />
								)}
							</button>
							{hintButton}
						</>
					) : (
						<HoldToTalk
							mic={mic}
							start={typeButton}
							end={hintButton}
							onCancelChange={setCanceling}
						/>
					)}
				</div>
			)}
		</>
	);
}
