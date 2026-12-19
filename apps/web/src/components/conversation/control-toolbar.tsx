import { useTranslation } from "@english.now/i18n";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode, type Ref, useState } from "react";
import type { VocabularyMode } from "@/components/tutor/transcript";
import { duration } from "@/components/tutor/voice-controls";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	ArrowUpIcon,
	BookmarkIcon,
	LightbulbIcon,
	LoaderIcon,
	MicIcon,
	RefreshIcon,
	TrashIcon,
	XIcon,
} from "@/components/ui/icons";
import type useAudioRecorder from "@/hooks/use-audio-recoder";
import type { useTutorMessages } from "@/hooks/use-tutor-messages";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

export function ControlToolbar({
	sessionId,
	name,
	chat,
	askTutor,
	composer,
	recorder,
	vocabMode,
	setVocabMode,
}: {
	sessionId: string;
	name: string;
	chat: ReturnType<typeof useTutorMessages>;
	askTutor: ReactNode;
	composer: Ref<HTMLInputElement>;
	recorder: ReturnType<typeof useAudioRecorder>;
	vocabMode: VocabularyMode;
	setVocabMode: (mode: VocabularyMode) => void;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const hint = useMutation(trpc.conversation.hint.mutationOptions());
	const [hintFor, setHintFor] = useState<string>();
	const lastId = chat.messages.at(-1)?.id ?? "start";
	const showHint = hintFor === lastId;
	const getHint = () => {
		setHintFor(lastId);
		hint.mutate({ sessionId });
	};
	const recording = recorder.recordingState === "recording";
	const busy =
		chat.sending ||
		recorder.recordingState === "transcribing" ||
		recorder.recordingState === "requesting";
	const hasText = Boolean(chat.draft.trim());
	return (
		<>
			{showHint && (
				<div className="mb-2 max-h-[24dvh] overflow-auto rounded-2xl bg-[#EEF7FF] p-4 text-sm">
					<div className="flex items-center gap-2 text-[#0062CC]">
						<LightbulbIcon className="size-4" />
						<span className="flex-1 font-semibold">{t("tutor.try")}</span>
						<Button
							variant="ghost"
							size="icon"
							disabled={hint.isPending}
							aria-label={t("tutor.newHint")}
							onClick={getHint}
						>
							<RefreshIcon
								className={cn(hint.isPending && "motion-safe:animate-spin")}
							/>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							aria-label={t("tutor.dismiss")}
							onClick={() => setHintFor(undefined)}
						>
							<XIcon />
						</Button>
					</div>
					{hint.data && (
						<>
							<p lang="en" dir="ltr" className="text-base">
								{hint.data.suggestion.text}
							</p>
							<p dir="auto" className="mt-1 text-[#5B6478]">
								{hint.data.suggestion.translation}
							</p>
						</>
					)}
					{hint.isError && <p role="alert">{t("tutor.hintError")}</p>}
				</div>
			)}
			<div className="mb-2 flex flex-wrap items-center gap-x-2 font-medium text-[#0062CC] text-sm sm:gap-x-3 sm:text-[15px] xl:mb-4 xl:gap-x-6 xl:text-xl">
				<button
					type="button"
					onClick={() => (showHint ? setHintFor(undefined) : getHint())}
					disabled={chat.sending}
					aria-label={t("tutor.hint")}
					aria-expanded={showHint}
					className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-1 hover:bg-[#EEF7FF] disabled:opacity-50"
				>
					<LightbulbIcon className="size-[18px] xl:size-6" />
					<span className="max-[364px]:sr-only">{t("tutor.hint")}</span>
				</button>
				{askTutor}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<button
							type="button"
							aria-label={
								vocabMode === "off"
									? t("nav.vocabulary")
									: t(`tutor.${vocabMode}`)
							}
							className="ms-auto flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-1 hover:bg-[#EEF7FF] sm:ms-0"
						>
							<BookmarkIcon
								variant={vocabMode !== "off" ? "filled" : "outlined"}
								className="size-[18px] xl:size-6"
							/>
							<span className="hidden sm:inline">
								{vocabMode === "off"
									? t("nav.vocabulary")
									: t(`tutor.${vocabMode}`)}
							</span>
						</button>
					</DropdownMenuTrigger>
					<DropdownMenuContent side="top">
						<DropdownMenuRadioGroup
							value={vocabMode}
							onValueChange={(value) => setVocabMode(value as VocabularyMode)}
						>
							{(["off", "word", "phrase"] as const).map((mode) => (
								<DropdownMenuRadioItem key={mode} value={mode}>
									{t(`tutor.${mode}`)}
								</DropdownMenuRadioItem>
							))}
						</DropdownMenuRadioGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					if (!busy && !recording && hasText) void chat.sendMessage(chat.draft);
				}}
				className="flex items-center gap-2 rounded-2xl border border-[#172033]/25 bg-white p-2 ps-4 focus-within:border-[#007AFF] focus-within:ring-2 focus-within:ring-[#007AFF]/15 sm:p-3 sm:ps-5 xl:rounded-3xl"
			>
				{recording ? (
					<>
						<span className="size-2 rounded-full bg-red-600" />
						<span className="flex-1 text-sm tabular-nums">
							{duration(Math.floor(recorder.recordingDurationMs / 1000))} /{" "}
							{duration(recorder.maxRecordingDurationMs / 1000)}
						</span>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							aria-label={t("tutor.discard")}
							onClick={recorder.cancelRecording}
						>
							<TrashIcon />
						</Button>
					</>
				) : (
					<input
						ref={composer}
						value={chat.draft}
						maxLength={2000}
						disabled={busy}
						onChange={(event) => chat.setDraft(event.target.value)}
						aria-label={t("tutor.message", { name })}
						placeholder={t("tutor.message", { name })}
						className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#5B6478] xl:text-xl"
					/>
				)}
				{hasText && !recording ? (
					<Button
						type="submit"
						aria-label={t("tutor.send")}
						size="icon"
						disabled={busy}
						className="size-11 rounded-full bg-[#0062CC] hover:bg-[#0056B3] xl:size-[60px]"
					>
						<ArrowUpIcon className="size-5 xl:size-6" />
					</Button>
				) : (
					<Button
						type="button"
						size="icon"
						disabled={busy}
						onClick={
							recording
								? recorder.stopRecording
								: () => void recorder.startRecording()
						}
						aria-label={t(recording ? "tutor.sendRecording" : "tutor.record")}
						className="size-11 rounded-full bg-[#0062CC] hover:bg-[#0056B3] xl:size-[60px]"
					>
						{busy ? (
							<LoaderIcon className="size-5 motion-safe:animate-spin" />
						) : recording ? (
							<ArrowUpIcon className="size-5 xl:size-6" />
						) : (
							<MicIcon className="size-5 xl:size-6" />
						)}
					</Button>
				)}
			</form>
		</>
	);
}
