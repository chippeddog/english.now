import {
	MAX_VOCABULARY_ANSWER_LENGTH,
	type VocabularyAttempt,
	type VocabularyDrill,
	writtenDrill,
} from "@english.now/api/services/vocabulary-drills";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	CheckIcon,
	KeyboardIcon,
	LightbulbIcon,
	LoaderIcon,
	MicIcon,
	StopIcon,
	VolumeIcon,
} from "@/components/ui/icons";
import { useTranscriptionRecorder } from "@/hooks/use-question-recorder";
import { cn } from "@/lib/utils";
import LearningCard, { getCardClip } from "./learning-card";
import type { FlashcardItem } from "./types";
import type { useVocabularyAudio } from "./use-vocabulary-audio";

const link = "min-h-11 rounded-xl px-3 text-cobalt hover:bg-ice";
const promptText =
	"max-w-full text-balance font-geist-serif font-normal text-ink tracking-[-0.03em] [overflow-wrap:anywhere]";

async function transcribe(blob: Blob, signal: AbortSignal) {
	const response = await fetch(
		`${env.VITE_SERVER_URL}/api/pronunciation/spoken-answer`,
		{
			method: "POST",
			credentials: "include",
			body: blob,
			signal,
		},
	);
	if (!response.ok) throw new Error("Transcription failed");
	const result: { transcript: string } = await response.json();
	if (result.transcript.length > MAX_VOCABULARY_ANSWER_LENGTH)
		throw new Error("Transcript too long");
	return result;
}

function SpokenAnswer({
	answer,
	onChange,
	disabled,
}: {
	answer: string;
	onChange: (text: string) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation("app");
	const [error, setError] = useState<string | null>(null);
	const recorder = useTranscriptionRecorder({
		transcribe,
		onTranscript: onChange,
		onError: setError,
		maxRecordingDurationMs: 15_000,
	});
	const recording = recorder.recordingState === "recording";
	const processing =
		recorder.recordingState === "transcribing" ||
		recorder.recordingState === "requesting";
	return (
		<div className="flex w-full flex-col items-center gap-3">
			{error && (
				<p className="text-[#9A4506] text-sm" role="alert">
					{error}
				</p>
			)}
			{answer && (
				<p
					aria-live="polite"
					dir="ltr"
					lang="en"
					className="max-w-full rounded-xl bg-ice px-4 py-2 font-medium text-cobalt text-lg [overflow-wrap:anywhere]"
				>
					{answer}
				</p>
			)}
			<div className="flex flex-wrap items-center justify-center gap-2">
				<Button
					data-focus
					variant="outline"
					size="xl"
					disabled={disabled || processing}
					onClick={() => {
						if (recording) recorder.stopRecording();
						else {
							setError(null);
							onChange("");
							void recorder.startRecording();
						}
					}}
				>
					{processing ? (
						<LoaderIcon className="motion-safe:animate-spin" />
					) : recording ? (
						<StopIcon variant="filled" />
					) : (
						<MicIcon />
					)}
					{recording
						? t("tutor.stopRecording")
						: processing
							? t("vocabulary.session.processing")
							: answer
								? t("vocabulary.session.recordAgain")
								: t("vocabulary.session.record")}
					{recording && (
						<span className="text-slate-ink tabular-nums">
							{Math.ceil(
								(recorder.maxRecordingDurationMs -
									recorder.recordingDurationMs) /
									1000,
							)}
							s
						</span>
					)}
				</Button>
				{recording && (
					<Button
						variant="ghost"
						className={link}
						onClick={recorder.cancelRecording}
					>
						{t("tutor.discard")}
					</Button>
				)}
			</div>
		</div>
	);
}

function Prompt({ drill }: { drill: VocabularyDrill }) {
	const { t } = useTranslation("app");
	return (
		<div className="w-full space-y-3">
			<p id="drill-instruction" className="font-medium text-slate-ink text-sm">
				{t(`vocabulary.session.prompts.${drill.kind}`)}
			</p>
			{drill.kind === "cloze" ? (
				<>
					<h2
						id="drill-prompt"
						dir="ltr"
						lang="en"
						className={cn(
							promptText,
							"text-[26px] leading-[1.35] sm:text-[32px]",
						)}
					>
						{drill.before}
						<span className="inline-block h-[0.92em] w-[3em] rounded-t-md border-cobalt border-b-2 bg-ice align-baseline">
							<span className="sr-only">{t("vocabulary.session.blank")}</span>
						</span>
						{drill.after}
					</h2>
					{drill.meaning && (
						<p
							dir="auto"
							id="drill-meaning"
							className="mx-auto max-w-[42ch] text-pretty text-base text-slate-ink [overflow-wrap:anywhere]"
						>
							{drill.meaning}
						</p>
					)}
				</>
			) : drill.kind === "recall" || drill.kind === "speak" ? (
				<h2
					id="drill-prompt"
					dir="auto"
					className={cn(
						promptText,
						"leading-[1.15]",
						drill.prompt.length > 58
							? "text-2xl sm:text-[28px]"
							: drill.prompt.length > 22
								? "text-[28px] sm:text-4xl"
								: "text-[38px] sm:text-5xl",
					)}
				>
					{drill.prompt}
				</h2>
			) : null}
		</div>
	);
}

export default function DrillQuestion({
	card,
	initial,
	hasNext,
	audio,
	pending,
	failed,
	onSubmit,
	onMute,
	onSkip,
}: {
	card: FlashcardItem;
	initial: VocabularyDrill;
	hasNext: boolean;
	audio: ReturnType<typeof useVocabularyAudio>;
	pending: boolean;
	failed: VocabularyAttempt | null;
	onSubmit: (attempt: VocabularyAttempt) => void;
	onMute: () => void;
	onSkip: () => void;
}) {
	const { t } = useTranslation("app");
	const [drill, setDrill] = useState(initial);
	const [answer, setAnswer] = useState("");
	const [hintOpen, setHintOpen] = useState(false);
	const [usedHint, setUsedHint] = useState(false);
	const [heard, setHeard] = useState(false);
	const [audioError, setAudioError] = useState(false);
	const form = useRef<HTMLFormElement>(null);
	const check = useRef<HTMLButtonElement>(null);
	const listening = drill.kind === "listen" || drill.kind === "dictation";
	const fallback = listening ? writtenDrill(card, "recall") : null;
	const ready = !listening || heard;
	const locked = pending || !!failed;
	const clip = getCardClip(card);
	const active = audio.activeId === clip.id;

	useEffect(() => {
		const target = form.current?.querySelector<HTMLElement>("[data-focus]");
		if (
			target instanceof HTMLInputElement &&
			window.matchMedia("(pointer: coarse)").matches
		)
			return;
		target?.focus({ preventScroll: true });
	}, [drill.kind, ready]);

	useEffect(() => {
		if (answer && (drill.kind === "listen" || drill.kind === "speak")) {
			check.current?.focus({ preventScroll: true });
		}
	}, [answer, drill.kind]);

	async function play() {
		setAudioError(false);
		if (await audio.play({ ...clip, onError: () => setAudioError(true) }))
			setHeard(true);
	}

	function changeDrill(next: VocabularyDrill) {
		audio.stop();
		setAnswer("");
		setDrill(next);
		if (heard) setUsedHint(true);
	}

	return (
		<form
			ref={form}
			className="flex flex-col"
			onSubmit={(event) => {
				event.preventDefault();
				if (ready && !locked && answer.trim()) {
					onSubmit({ drill: drill.kind, answer: answer.trim(), usedHint });
				}
			}}
			onKeyDown={(event) => {
				if (event.nativeEvent.isComposing || event.repeat) {
					if (event.key === "Enter") event.preventDefault();
					return;
				}
				if (
					locked ||
					event.metaKey ||
					event.ctrlKey ||
					event.altKey ||
					event.target instanceof HTMLInputElement
				)
					return;
				if (listening && event.key.toLowerCase() === "r") {
					event.preventDefault();
					void play();
				}
				if (drill.kind === "listen" && heard) {
					const choice = drill.choices[Number(event.key) - 1];
					if (choice) {
						event.preventDefault();
						setAnswer(choice);
					}
				}
			}}
		>
			<LearningCard card={card} hasNext={hasNext}>
				<div className="flex flex-1 flex-col items-center justify-center gap-5 py-2">
					<Prompt drill={drill} />
					{listening && (
						<Button
							data-focus={
								drill.kind === "dictation" && heard ? undefined : true
							}
							variant="ghost"
							size="xl"
							className={cn(
								"rounded-full bg-ice px-6 text-cobalt hover:bg-[#DEEEFF]",
								!heard && "min-h-16 text-lg",
							)}
							onClick={play}
							aria-keyshortcuts="R"
							disabled={locked}
						>
							{audio.loadingId === clip.id ? (
								<LoaderIcon className="size-5 motion-safe:animate-spin" />
							) : active ? (
								<StopIcon variant="filled" />
							) : (
								<VolumeIcon className="size-5" />
							)}
							{active
								? t("vocabulary.detail.stopAudio")
								: heard
									? t("vocabulary.session.again")
									: t("vocabulary.session.replayAudio")}
						</Button>
					)}
					{listening && audioError && (
						<p role="alert" className="text-[#9A4506] text-sm">
							{t("vocabulary.session.audioError")}
						</p>
					)}
					{ready && drill.kind === "listen" && (
						<div
							className={cn(
								"grid w-full gap-2.5",
								drill.choices.length === 4 &&
									drill.choices.every((choice) => choice.length <= 22) &&
									"sm:grid-cols-2",
							)}
							dir="ltr"
							lang="en"
						>
							{drill.choices.map((choice, i) => (
								<button
									key={choice}
									type="button"
									disabled={locked}
									aria-pressed={answer === choice}
									aria-keyshortcuts={String(i + 1)}
									onClick={() => setAnswer(choice)}
									className={cn(
										"flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-start font-medium outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2",
										answer === choice
											? "border-cobalt bg-ice text-cobalt"
											: "border-rule-strong hover:bg-mist",
									)}
								>
									<kbd
										aria-hidden
										className={cn(
											"inline-flex size-6 shrink-0 items-center justify-center rounded-md font-sans text-xs",
											answer === choice
												? "bg-cobalt text-white"
												: "bg-mist text-slate-ink",
										)}
									>
										{i + 1}
									</kbd>
									<span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
										{choice}
									</span>
									{answer === choice && (
										<CheckIcon className="size-4 shrink-0" />
									)}
								</button>
							))}
						</div>
					)}
					{ready && drill.kind !== "listen" && (
						<div className="flex w-full max-w-sm flex-col items-center gap-2">
							{drill.kind === "speak" ? (
								<SpokenAnswer
									answer={answer}
									onChange={setAnswer}
									disabled={locked}
								/>
							) : (
								<div className="relative w-full" dir="ltr">
									<KeyboardIcon
										aria-hidden
										className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-[18px] text-slate-ink"
									/>
									<input
										data-focus
										lang="en"
										type="text"
										maxLength={MAX_VOCABULARY_ANSWER_LENGTH}
										placeholder={t("vocabulary.session.typeAnswer")}
										aria-label={t("vocabulary.session.typeAnswer")}
										aria-describedby="drill-instruction drill-prompt drill-meaning"
										value={answer}
										disabled={locked}
										onChange={(event) => setAnswer(event.target.value)}
										autoCorrect="off"
										autoComplete="off"
										spellCheck={false}
										autoCapitalize="off"
										enterKeyHint="done"
										className="h-12 w-full rounded-xl border border-rule-strong bg-[#FAFBFD] pr-3 pl-11 text-base text-ink outline-none placeholder:text-slate-ink focus:border-cobalt focus:bg-white focus:ring-2 focus:ring-sky-top/20"
									/>
								</div>
							)}
							{(drill.kind === "recall" || drill.kind === "speak") && (
								<>
									<div className="flex flex-wrap items-center justify-center">
										{drill.hint && (
											<Button
												variant="ghost"
												className={link}
												disabled={locked}
												aria-expanded={hintOpen}
												onClick={() => {
													setHintOpen(!hintOpen);
													setUsedHint(true);
												}}
											>
												<LightbulbIcon />
												{hintOpen
													? t("vocabulary.session.hideHint")
													: t("vocabulary.session.showHint")}
											</Button>
										)}
										{(drill.kind === "speak" || !answer) && (
											<Button
												variant="ghost"
												className={link}
												disabled={locked}
												onClick={() =>
													changeDrill({
														...drill,
														kind: drill.kind === "speak" ? "recall" : "speak",
													})
												}
											>
												{drill.kind === "speak" ? (
													<KeyboardIcon />
												) : (
													<MicIcon />
												)}
												{drill.kind === "speak"
													? t("vocabulary.session.typeInstead")
													: t("vocabulary.session.speakInstead")}
											</Button>
										)}
									</div>
									{hintOpen && (
										<p
											dir="ltr"
											lang="en"
											className="text-pretty text-[15px] text-slate-ink leading-relaxed [overflow-wrap:anywhere]"
										>
											{drill.hint}
										</p>
									)}
								</>
							)}
						</div>
					)}
					{listening && (
						<Button
							variant="ghost"
							className={link}
							disabled={locked}
							onClick={() => {
								if (!fallback) return onSkip();
								changeDrill(fallback);
								onMute();
							}}
						>
							{fallback
								? t("vocabulary.session.noAudio")
								: t("vocabulary.session.skip")}
						</Button>
					)}
				</div>
			</LearningCard>
			{ready && (
				<div className="mt-6 flex flex-col items-center gap-1">
					{failed ? (
						<>
							<p role="alert" className="mb-2 text-destructive text-sm">
								{t("vocabulary.session.saveError")}
							</p>
							<Button
								variant="cobalt"
								className="h-13 w-full max-w-sm rounded-2xl text-base"
								onClick={() => onSubmit(failed)}
							>
								{t("vocabulary.retry")}
							</Button>
						</>
					) : (
						<>
							<Button
								ref={check}
								type="submit"
								variant="cobalt"
								className="h-13 w-full max-w-sm rounded-2xl text-base"
								disabled={!answer.trim()}
								loading={pending}
							>
								<CheckIcon />
								{t("vocabulary.session.check")}
								<kbd
									aria-hidden
									className="ms-1 hidden rounded-md border border-white/45 px-1.5 py-0.5 font-sans text-xs sm:inline"
								>
									Enter
								</kbd>
							</Button>
							<Button
								variant="ghost"
								className="min-h-11 rounded-xl px-4 text-slate-ink"
								disabled={locked}
								onClick={() =>
									onSubmit({ drill: drill.kind, answer: null, usedHint })
								}
							>
								{t("vocabulary.session.dontKnow")}
							</Button>
						</>
					)}
				</div>
			)}
		</form>
	);
}
