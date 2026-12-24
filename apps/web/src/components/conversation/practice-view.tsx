import type { AppRouter } from "@english.now/api/routers/index";
import {
	countLearnerReplies,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { getConversationSessionMeta } from "@english.now/api/services/conversation-mode";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { inferRouterOutputs } from "@trpc/server";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AskTutor } from "@/components/tutor/ask-tutor";
import { Transcript, type VocabularyMode } from "@/components/tutor/transcript";
import { duration } from "@/components/tutor/voice-controls";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	BookmarkIcon,
	ClockIcon,
	LoaderIcon,
	PhoneIcon,
} from "@/components/ui/icons";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import useAudioDevices from "@/hooks/use-audio-devices";
import { usePracticeTimer } from "@/hooks/use-practice-timer";
import { useTutorMessages } from "@/hooks/use-tutor-messages";
import { useTutorVoice } from "@/hooks/use-tutor-voice";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { ControlToolbar } from "./control-toolbar";
import ConversationSettingsDrawer from "./settings-drawer";

type SessionData = inferRouterOutputs<AppRouter>["conversation"]["getSession"];

function usePreference(key: string, fallback = false) {
	const [value, setValue] = useState(false);
	useEffect(() => {
		const value = localStorage.getItem(key);
		setValue(value === null ? fallback : value === "true");
	}, [key, fallback]);
	return [
		value,
		(next: boolean) => {
			setValue(next);
			localStorage.setItem(key, String(next));
		},
	] as const;
}

/** The server prepares feedback from this many replies. */
const FEEDBACK_REPLIES = 3;

/** Ticks on its own so the transcript does not re-render every second. */
function PracticeClock({ getSeconds }: { getSeconds: () => number }) {
	const [seconds, setSeconds] = useState(getSeconds);
	useEffect(() => {
		const timer = setInterval(() => setSeconds(getSeconds()), 1000);
		return () => clearInterval(timer);
	}, [getSeconds]);
	return (
		<span className="flex items-center gap-1 tabular-nums" dir="ltr">
			<ClockIcon className="size-3.5" />
			{duration(seconds)}
		</span>
	);
}

export default function PracticeView({ data }: { data: SessionData }) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { session } = data;
	const sessionId = session.id;
	const tutor = getCallTutor(session.tutorId);
	const meta = getConversationSessionMeta(session);
	const portrait = `/images/home/tutor-${tutor.id}.jpg`;
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [asking, setAsking] = useState(false);
	const [typing, setTyping] = useState(false);
	const [speakingPrompt, setSpeakingPrompt] = useState<{
		text: string;
		turn?: string;
	}>();
	const composer = useRef<HTMLInputElement>(null);
	const [finishing, setFinishing] = useState(false);
	const [saving, setSaving] = useState(false);
	const [vocabMode, setVocabMode] = useState<VocabularyMode>("off");
	const [autoPlay, setAutoPlay] = usePreference("conversation:autoPlay", true);
	const [autoTranslate, setAutoTranslate] = usePreference(
		"conversation:autoTranslate",
	);
	const { audioDevices, selectedDevice, setSelectedDevice } = useAudioDevices(
		settingsOpen,
		{ requestAccess: false },
	);
	const paused = finishing || settingsOpen || asking || saving;
	const chat = useTutorMessages({
		sessionId,
		history: data.messages,
		remaining: data.replyAccess.remaining,
		tutorId: tutor.id,
		autoPlay,
		paused,
		available: data.liveAvailable,
	});
	// Practice time starts once the tutor is connected.
	const { getElapsedSeconds } = usePracticeTimer(chat.connected);
	const connecting = data.liveAvailable && !chat.connected && chat.canSpeak;
	const getTalkSeconds = useCallback(
		() => Math.min(14400, (session.durationSeconds ?? 0) + getElapsedSeconds()),
		[getElapsedSeconds, session.durationSeconds],
	);
	const progress = useCallback(
		() => JSON.stringify({ sessionId, durationSeconds: getTalkSeconds() }),
		[getTalkSeconds, sessionId],
	);
	const saveProgress = useCallback(
		() =>
			fetch(`${env.VITE_SERVER_URL}/api/conversation/progress`, {
				method: "POST",
				credentials: "include",
				headers: { "Content-Type": "application/json" },
				keepalive: true,
				body: progress(),
			}),
		[progress],
	);
	useEffect(() => {
		const onPageHide = () => {
			void saveProgress().catch(() => {});
		};
		window.addEventListener("pagehide", onPageHide);
		return () => window.removeEventListener("pagehide", onPageHide);
	}, [saveProgress]);
	const mic = useTutorVoice({
		available: data.liveAvailable,
		deviceId: selectedDevice,
		chat,
		paused,
		typing,
	});
	// Keep the suggested line in sight while the learner reads it aloud.
	const lastTutorId = chat.messages
		.filter((message) => message.role === "assistant")
		.at(-1)?.id;
	const busy = saving || mic.busy || mic.holding;
	// Includes a reply still on its way. Finishing waits until it is saved.
	const replies = countLearnerReplies(
		chat.messages.filter((message) => message.role === "user"),
	);
	const canFinish = replies >= FEEDBACK_REPLIES;
	const canSpeak = mic.handsFree && !chat.draft.trim();
	const askTutor = (
		<AskTutor
			sessionId={sessionId}
			deviceId={selectedDevice}
			open={asking}
			onOpenChange={setAsking}
			disabled={busy}
			draft={canSpeak ? undefined : chat.draft}
			composer={composer}
			onUse={(text) => {
				if (canSpeak) {
					setSpeakingPrompt({ text, turn: lastTutorId });
				} else {
					setTyping(true);
					chat.setDraft(text);
				}
				setAsking(false);
			}}
		/>
	);

	// Messages are already saved and the conversation can be resumed, so leaving
	// needs no confirmation and does not wait for the practice time.
	function leave() {
		saveProgress()
			.then(({ ok }) => {
				if (!ok) throw new Error();
				return queryClient.invalidateQueries({
					queryKey: trpc.practice.getRecentSessions.pathKey(),
				});
			})
			.catch(() => toast.error(t("tutor.leaveError")));
		void navigate({ to: "/practice/tutor", replace: true });
	}

	async function finish() {
		if (saving || chat.sending) return;
		setSaving(true);
		try {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/conversation/finish`,
				{
					method: "POST",
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					body: progress(),
				},
			);
			if (!response.ok) throw new Error();
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: trpc.conversation.getSession.queryKey({ sessionId }),
				}),
				queryClient.invalidateQueries({
					queryKey: trpc.conversation.getReview.queryKey({ sessionId }),
				}),
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getRecentSessions.pathKey(),
				}),
				queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				}),
			]);
		} catch {
			toast.error(t("tutor.finishError"));
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="isolate flex h-dvh min-h-0 flex-col bg-white">
			<div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
				{/* Messages fade out as they scroll under the header. */}
				<header className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 bg-white px-1 pt-[max(0.75rem,env(safe-area-inset-top))] pb-1 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-6 after:bg-linear-to-b after:from-white after:to-transparent sm:pt-4">
					<h1 className="sr-only">{meta.title}</h1>
					<div className="flex min-w-0 items-center gap-2.5">
						<img
							src={portrait}
							alt=""
							className="size-10 shrink-0 rounded-full object-cover object-top sm:size-11"
						/>
						<div className="min-w-0">
							<p className="font-semibold text-[15px] leading-tight sm:text-base">
								{tutor.name}
							</p>
							<div className="mt-0.5 text-[#5B6478] text-xs">
								{connecting ? (
									<output className="flex items-center gap-1">
										<LoaderIcon className="size-3.5 motion-safe:animate-spin" />
										{t("tutorMic.connecting")}
									</output>
								) : (
									<PracticeClock getSeconds={getTalkSeconds} />
								)}
							</div>
						</div>
					</div>
					<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
						{askTutor}
						<DropdownMenu>
							<Tooltip>
								<TooltipTrigger asChild>
									<DropdownMenuTrigger asChild>
										<button
											type="button"
											aria-label={
												vocabMode === "off"
													? t("nav.vocabulary")
													: t(`tutor.${vocabMode}`)
											}
											className={cn(
												"grid size-9 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 motion-safe:active:scale-[0.97] sm:size-10",
												vocabMode !== "off"
													? "bg-cobalt text-white hover:bg-cobalt-hover"
													: "bg-[#EEF1F5] text-[#172033] hover:bg-[#E5EAF2]",
											)}
										>
											<BookmarkIcon className="size-[18px]" />
										</button>
									</DropdownMenuTrigger>
								</TooltipTrigger>
								<TooltipContent side="bottom">
									{vocabMode === "off"
										? t("nav.vocabulary")
										: t(`tutor.${vocabMode}`)}
								</TooltipContent>
							</Tooltip>
							<DropdownMenuContent side="bottom" align="end">
								<DropdownMenuRadioGroup
									value={vocabMode}
									onValueChange={(value) =>
										setVocabMode(value as VocabularyMode)
									}
								>
									{(["off", "word", "phrase"] as const).map((mode) => (
										<DropdownMenuRadioItem key={mode} value={mode}>
											{t(`tutor.${mode}`)}
										</DropdownMenuRadioItem>
									))}
								</DropdownMenuRadioGroup>
							</DropdownMenuContent>
						</DropdownMenu>
						<ConversationSettingsDrawer
							open={settingsOpen}
							mic={mic}
							onOpenChange={setSettingsOpen}
							audioDevices={audioDevices}
							selectedDevice={selectedDevice}
							setSelectedDevice={setSelectedDevice}
							autoTranslate={autoTranslate}
							onAutoTranslateChange={setAutoTranslate}
							autoPlay={autoPlay}
							onAutoPlayChange={setAutoPlay}
						/>
						<Button
							disabled={saving || mic.holding}
							size="default"
							variant="destructive"
							className="min-h-9 rounded-full px-3.5 text-sm max-[430px]:size-10 max-[430px]:p-0 sm:min-h-10 sm:px-4"
							onClick={() => setFinishing(true)}
						>
							<PhoneIcon
								variant="filled"
								className="size-4 rotate-135 max-[430px]:size-5"
							/>
							<span className="max-[430px]:sr-only">{t("tutor.finish")}</span>
						</Button>
					</div>
				</header>
				<Transcript
					sessionId={sessionId}
					messages={chat.messages}
					audio={mic.audio}
					disabled={busy || mic.recording}
					autoTranslate={autoTranslate}
					vocabMode={vocabMode}
					connecting={connecting}
				/>
				<div className="shrink-0 pt-2">
					{!data.liveAvailable ? (
						<p role="alert" className="py-5 text-center text-sm">
							{t("tutor.startError")}
						</p>
					) : (
						<ControlToolbar
							sessionId={sessionId}
							name={tutor.name}
							chat={chat}
							composer={composer}
							typing={typing}
							onTypingChange={setTyping}
							mic={mic}
							prompt={
								speakingPrompt?.turn === lastTutorId
									? speakingPrompt?.text
									: undefined
							}
							onDismissPrompt={() => setSpeakingPrompt(undefined)}
						/>
					)}
				</div>
			</div>
			<AlertDialog
				open={finishing}
				onOpenChange={(open) => {
					if (!open && !saving) setFinishing(false);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							{t(canFinish ? "tutor.finishTitle" : "tutor.shortTitle")}
						</AlertDialogTitle>
						<AlertDialogDescription>
							{canFinish
								? t("tutor.finishBody")
								: t("tutor.short", { sent: replies, needed: FEEDBACK_REPLIES })}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						{!canFinish && (
							<Button size="lg" variant="outline" onClick={leave}>
								{t("tutor.leave")}
							</Button>
						)}
						<AlertDialogCancel
							variant={canFinish ? "outline" : "cobalt"}
							disabled={saving}
						>
							{t("practice.continue")}
						</AlertDialogCancel>
						{canFinish && (
							<Button
								size="lg"
								disabled={saving || chat.sending}
								onClick={() => void finish()}
							>
								{(saving || chat.sending) && (
									<LoaderIcon className="motion-safe:animate-spin" />
								)}
								{t("tutor.review")}
							</Button>
						)}
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
