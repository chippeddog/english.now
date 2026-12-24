import { MAX_TUTOR_QUESTION } from "@english.now/api/prompts/conversation/ask";
import { useTranslation } from "@english.now/i18n";
import { useMutation } from "@tanstack/react-query";
import { type RefObject, useId, useRef, useState } from "react";
import {
	Listen,
	ReportAudio,
} from "@/components/conversation/review/report-audio";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	LanguagesIcon,
	LoaderIcon,
	MicIcon,
	StopIcon,
	TrashIcon,
} from "@/components/ui/icons";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import useQuestionRecorder from "@/hooks/use-question-recorder";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { duration } from "./voice-controls";

type QuestionProps = {
	sessionId: string;
	deviceId: string;
	draft?: string;
	composer: RefObject<HTMLInputElement | null>;
	onUse: (text: string) => void;
};

export function AskTutor({
	open,
	onOpenChange,
	disabled,
	...props
}: QuestionProps & {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation("app");
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<Tooltip>
				<TooltipTrigger asChild>
					<DialogTrigger asChild>
						<button
							type="button"
							aria-label={t("tutorHelp.ask")}
							disabled={disabled}
							className={cn(
								"grid size-9 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.97] sm:size-10",
								open
									? "bg-cobalt text-white hover:bg-cobalt-hover"
									: "bg-[#EEF1F5] text-[#172033] hover:bg-[#E5EAF2]",
							)}
						>
							<LanguagesIcon className="size-[18px]" />
						</button>
					</DialogTrigger>
				</TooltipTrigger>
				<TooltipContent side="bottom">{t("tutorHelp.ask")}</TooltipContent>
			</Tooltip>
			{open && <Question {...props} />}
		</Dialog>
	);
}

function Question({
	sessionId,
	deviceId,
	draft,
	composer,
	onUse,
}: QuestionProps) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const ask = useMutation(trpc.conversation.ask.mutationOptions({ gcTime: 0 }));
	const [question, setQuestion] = useState("");
	const field = useRef<HTMLTextAreaElement>(null);
	const inserted = useRef(false);
	const errorId = useId();
	function edit(text: string) {
		ask.reset();
		setQuestion(text);
	}
	const recorder = useQuestionRecorder(
		sessionId,
		(text) => {
			edit([question.trimEnd(), text.trim()].filter(Boolean).join(" "));
		},
		deviceId,
	);
	const recording = recorder.recordingState === "recording";
	const processing =
		recorder.recordingState === "transcribing" ||
		recorder.recordingState === "requesting";
	const busy = recording || processing || ask.isPending;
	const tooLong = question.length > MAX_TUTOR_QUESTION;
	const canAsk = !busy && !tooLong && Boolean(question.trim());
	const answer = ask.data;
	const reply = [draft?.trimEnd(), answer?.english].filter(Boolean).join(" ");
	const full = reply.length > 2000;

	return (
		<DialogContent
			onCloseAutoFocus={(event) => {
				if (inserted.current && composer.current) {
					event.preventDefault();
					composer.current.focus();
				}
			}}
			className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto overscroll-contain bg-white p-5 text-[#172033] sm:p-6 rtl:[&>button]:right-auto rtl:[&>button]:left-4"
		>
			<DialogHeader className="text-start sm:text-start">
				<DialogTitle className="pe-8 font-semibold text-xl tracking-tight sm:text-2xl">
					{t("tutorHelp.title")}
				</DialogTitle>
				<DialogDescription className="text-[#5B6478] text-sm leading-relaxed">
					{t("tutorHelp.description")}
				</DialogDescription>
			</DialogHeader>
			<form
				className="grid min-w-0 gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					if (canAsk && !answer) ask.mutate({ sessionId, question });
				}}
			>
				<div className="rounded-2xl border border-[#172033]/25 p-2 focus-within:border-[#0062CC] focus-within:ring-2 focus-within:ring-[#0062CC]/15">
					<textarea
						ref={field}
						rows={2}
						dir="auto"
						aria-label={t("tutorHelp.placeholder")}
						aria-invalid={tooLong}
						aria-describedby={tooLong ? errorId : undefined}
						placeholder={t("tutorHelp.placeholder")}
						className="block w-full resize-none bg-transparent px-1.5 pt-1 text-base outline-none placeholder:text-[#5B6478]"
						readOnly={busy}
						value={question}
						onChange={(event) => edit(event.target.value)}
						onKeyDown={(event) => {
							if (
								event.key !== "Enter" ||
								event.shiftKey ||
								event.nativeEvent.isComposing
							)
								return;
							event.preventDefault();
							event.currentTarget.form?.requestSubmit();
						}}
					/>
					<div className="flex flex-wrap items-center gap-2">
						{recording ? (
							<>
								<Button
									type="button"
									size="icon"
									variant="ghost"
									aria-label={t("tutor.discard")}
									onClick={recorder.cancelRecording}
								>
									<TrashIcon />
								</Button>
								<span className="size-2 rounded-full bg-red-600" />
								<span className="flex-1 text-sm tabular-nums">
									{duration(Math.floor(recorder.recordingDurationMs / 1000))} /{" "}
									{duration(recorder.maxRecordingDurationMs / 1000)}
								</span>
								<Button
									type="button"
									variant="cobalt"
									className="h-10 rounded-xl"
									onClick={recorder.stopRecording}
								>
									<StopIcon variant="filled" className="size-3.5" />
									{t("tutor.stopRecording")}
								</Button>
							</>
						) : (
							<>
								<Button
									type="button"
									variant="ghost"
									disabled={busy}
									className="h-11 rounded-xl px-2 text-[#0062CC] hover:bg-[#EEF7FF]"
									onClick={() => {
										ask.reset();
										void recorder.startRecording();
									}}
								>
									{processing ? (
										<LoaderIcon className="motion-safe:animate-spin" />
									) : (
										<MicIcon />
									)}
									{t("tutorHelp.record")}
								</Button>
								{!answer && (
									<Button
										type="submit"
										variant="cobalt"
										disabled={!canAsk}
										className="ms-auto h-11 rounded-xl"
									>
										{ask.isPending && (
											<LoaderIcon className="motion-safe:animate-spin" />
										)}
										{t(ask.isError ? "tutor.retry" : "tutorHelp.submit")}
									</Button>
								)}
							</>
						)}
					</div>
				</div>
				{tooLong && (
					<p id={errorId} role="alert" className="text-destructive text-sm">
						{t("tutorHelp.limit", { count: MAX_TUTOR_QUESTION })}
					</p>
				)}
				{ask.isError && (
					<p role="alert" className="text-destructive text-sm">
						{t("tutorHelp.error")}
					</p>
				)}
			</form>
			<div
				aria-live="polite"
				aria-busy={ask.isPending}
				className="grid min-w-0 gap-4 empty:hidden"
			>
				{answer && (
					<>
						<div className="flex items-start gap-2 rounded-2xl bg-[#EEF7FF] p-4">
							<div className="min-w-0 flex-1">
								<p className="font-medium text-[#0062CC] text-sm">
									{t("tutor.try")}
								</p>
								<p
									lang="en"
									dir="ltr"
									className="mt-1 text-lg leading-snug [overflow-wrap:anywhere]"
								>
									{answer.english}
								</p>
							</div>
							<ReportAudio>
								<Listen
									id="suggestion"
									text={answer.english}
									label={t("tutor.listen")}
									className="bg-white"
								/>
							</ReportAudio>
						</div>
						<p
							dir="auto"
							className="text-[15px] leading-relaxed [overflow-wrap:anywhere]"
						>
							{answer.explanation}
						</p>
						{full && (
							<p role="alert" className="text-destructive text-sm">
								{t("tutorHelp.draftFull")}
							</p>
						)}
						<div className="flex flex-wrap items-center justify-end gap-2">
							<Button
								variant="ghost"
								className="h-11 rounded-xl"
								onClick={() => {
									edit("");
									field.current?.focus();
								}}
							>
								{t("tutorHelp.again")}
							</Button>
							<Button
								variant="cobalt"
								disabled={full}
								className="h-11 rounded-xl"
								onClick={() => {
									inserted.current = draft !== undefined;
									onUse(reply);
								}}
							>
								{t(
									draft === undefined
										? "tutorHelp.practice"
										: "tutorHelp.insert",
								)}
							</Button>
						</div>
					</>
				)}
			</div>
		</DialogContent>
	);
}
