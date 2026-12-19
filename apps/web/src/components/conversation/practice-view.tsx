import type { AppRouter } from "@english.now/api/routers/index";
import {
	countLearnerReplies,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { getConversationSessionMeta } from "@english.now/api/services/conversation-mode";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { inferRouterOutputs } from "@trpc/server";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import ReportIssueDialog from "@/components/session/report-issue-dialog";
import { AskTutor } from "@/components/tutor/ask-tutor";
import {
	ChannelSwitch,
	type TutorChannel,
} from "@/components/tutor/channel-switch";
import { Transcript, type VocabularyMode } from "@/components/tutor/transcript";
import { VoiceControls } from "@/components/tutor/voice-controls";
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
	ChevronLeftIcon,
	LoaderIcon,
	SettingsIcon,
	TargetIcon,
} from "@/components/ui/icons";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import useAudioDevices from "@/hooks/use-audio-devices";
import useAudioRecorder from "@/hooks/use-audio-recoder";
import { usePracticeTimer } from "@/hooks/use-practice-timer";
import { useRealtimeCall } from "@/hooks/use-realtime-call";
import { useTutorMessages } from "@/hooks/use-tutor-messages";
import { consumeVoiceStart } from "@/lib/tutor-voice-start";
import { useTRPC } from "@/utils/trpc";
import { ControlToolbar } from "./control-toolbar";
import ConversationSettingsDrawer from "./settings-drawer";

type SessionData = inferRouterOutputs<AppRouter>["conversation"]["getSession"];

function usePreference(key: string) {
	const [value, setValue] = useState(false);
	useEffect(() => {
		setValue(localStorage.getItem(key) === "true");
	}, [key]);
	return [
		value,
		(next: boolean) => {
			setValue(next);
			localStorage.setItem(key, String(next));
		},
	] as const;
}

export default function PracticeView({
	data,
	initialVoice,
}: {
	data: SessionData;
	initialVoice: boolean;
}) {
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
	const [noRush, setNoRush] = usePreference("conversation:noRush");
	const [speakingPrompt, setSpeakingPrompt] = useState<{
		text: string;
		turn?: string;
	}>();
	const composer = useRef<HTMLInputElement>(null);
	const [dialog, setDialog] = useState<"leave" | "finish" | null>(null);
	const [saving, setSaving] = useState(false);
	const [channel, setChannel] = useState<TutorChannel>(
		initialVoice ? "live" : "messages",
	);
	const [captions, setCaptions] = useState(true);
	const [vocabMode, setVocabMode] = useState<VocabularyMode>("off");
	const [autoPlay, setAutoPlay] = usePreference("conversation:autoPlay");
	const [autoTranslate, setAutoTranslate] = usePreference(
		"conversation:autoTranslate",
	);
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const { audioDevices, selectedDevice, setSelectedDevice } =
		useAudioDevices(settingsOpen);
	const { getElapsedSeconds } = usePracticeTimer();
	const progress = useCallback(
		() =>
			JSON.stringify({
				sessionId,
				durationSeconds: Math.min(
					14400,
					(session.durationSeconds ?? 0) + getElapsedSeconds(),
				),
			}),
		[getElapsedSeconds, session.durationSeconds, sessionId],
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
	const call = useRealtimeCall(
		sessionId,
		selectedDevice,
		Boolean(dialog) || settingsOpen || asking,
		noRush,
	);
	const chat = useTutorMessages(sessionId, data.messages, call.captions);
	const recorder = useAudioRecorder(
		sessionId,
		chat.sendMessage,
		selectedDevice,
	);
	const live = channel === "live";
	// Keep the suggested line in sight while the learner reads it aloud.
	const lastTutorId = chat.messages
		.filter((message) => message.role === "assistant")
		.at(-1)?.id;
	const busy =
		saving ||
		call.status === "ending" ||
		chat.sending ||
		recorder.recordingState !== "idle";
	const replies = countLearnerReplies(
		chat.messages.filter(
			(message) => message.role === "user" && !message.pending,
		),
	);
	const { start } = call;
	const joined = useRef(false);

	useEffect(() => {
		if (!initialVoice || joined.current) return;
		joined.current = true;
		if (consumeVoiceStart(sessionId)) void start();
		void navigate({
			to: "/conversation/$sessionId",
			params: { sessionId },
			search: {},
			replace: true,
		});
	}, [initialVoice, start, navigate, sessionId]);

	useEffect(() => {
		if (call.error === "CALL_ENDED") {
			void queryClient.invalidateQueries({
				queryKey: trpc.conversation.getSession.queryKey({ sessionId }),
			});
		}
	}, [call.error, queryClient, sessionId, trpc]);

	async function switchChannel(next: TutorChannel) {
		if (busy || next === channel) return;
		setSpeakingPrompt(undefined);
		if (next === "messages") await call.disconnect();
		setChannel(next);
		if (next === "live") void call.start();
	}

	const canSpeak = live && call.status === "live";
	const askTutor = (
		<AskTutor
			sessionId={sessionId}
			deviceId={selectedDevice}
			open={asking}
			onOpenChange={setAsking}
			disabled={busy || call.status === "ringing"}
			draft={canSpeak ? undefined : chat.draft}
			composer={composer}
			onUse={(text) => {
				if (canSpeak) {
					call.continueTurn();
					setSpeakingPrompt({ text, turn: lastTutorId });
				} else {
					setChannel("messages");
					chat.setDraft(text);
				}
				setAsking(false);
			}}
		/>
	);

	async function exit() {
		if (saving || !dialog) return;
		setSaving(true);
		try {
			await call.disconnect();
			if (!call.saveFailed && !(await call.retrySaves())) {
				setDialog(null);
				return;
			}
			if (dialog === "leave") {
				const saved = await saveProgress().catch(() => null);
				if (!saved?.ok) toast.error(t("tutor.leaveError"));
				await navigate({ to: "/practice/tutor", replace: true });
				return;
			}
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
			toast.error(
				t(dialog === "leave" ? "tutor.leaveError" : "tutor.finishError"),
			);
		} finally {
			setSaving(false);
		}
	}

	const goal = (
		<div className="flex items-start gap-3 text-start">
			<TargetIcon className="mt-0.5 size-6 shrink-0 text-[#0062CC] xl:size-8" />
			<div className="min-w-0">
				<h2 className="font-semibold text-[17px] xl:text-2xl">
					{t("tutor.goal")}
				</h2>
				<p className="mt-1 text-[#5B6478] text-[15px] leading-relaxed [overflow-wrap:anywhere] xl:max-w-[34ch] xl:text-xl">
					{meta.mode === "phone-call"
						? meta.goals[0]
						: meta.subtitle || meta.goals[0]}
				</p>
				{meta.mode === "roleplay" && (
					<p className="mt-1 text-sm">
						{t("tutor.role", {
							name: tutor.name,
							role: meta.participants.aiRole,
						})}
					</p>
				)}
			</div>
		</div>
	);

	return (
		<div className="flex h-dvh min-h-0 flex-col bg-white text-[#172033]">
			<header className="shrink-0 border-[#172033]/10 border-b">
				<nav className="mx-auto flex h-16 w-full items-center justify-between gap-2 px-3 sm:grid sm:h-[72px] sm:grid-cols-[minmax(max-content,1fr)_minmax(0,2fr)_minmax(max-content,1fr)] sm:px-8">
					<button
						type="button"
						aria-label={t("practice.title")}
						onClick={() => setDialog("leave")}
						disabled={busy}
						className="flex min-h-10 min-w-9 cursor-pointer items-center gap-1 rounded-lg font-medium text-[17px] hover:text-[#0062CC] disabled:opacity-60 sm:justify-self-start xl:text-xl"
					>
						<ChevronLeftIcon className="size-6 rtl:rotate-180" />
						<span className="hidden sm:inline">{t("practice.title")}</span>
					</button>
					<h1
						className="min-w-0 flex-1 truncate font-semibold text-base tracking-tight sm:text-center sm:text-xl xl:text-2xl"
						title={meta.title}
					>
						{meta.title}
					</h1>
					<div className="flex items-center gap-1 sm:gap-2 sm:justify-self-end">
						<ReportIssueDialog
							sessionType="conversation"
							sessionId={sessionId}
						/>
						<Button
							aria-label={t("tutor.settings")}
							variant="ghost"
							size="icon"
							className="rounded-xl xl:size-11"
							onClick={() => setSettingsOpen(true)}
						>
							<SettingsIcon className="size-4 xl:size-5" />
						</Button>
						<Button
							disabled={busy}
							className="rounded-[10px] bg-[#172033] px-4 text-white hover:bg-[#293650] sm:h-10 sm:px-6 sm:text-base xl:h-11 xl:text-lg"
							onClick={() => setDialog("finish")}
						>
							{t("tutor.finish")}
						</Button>
					</div>
				</nav>
			</header>

			<div className="mx-auto flex min-h-0 w-full max-w-[1480px] flex-1 flex-col gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:grid md:grid-cols-[34%_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] md:gap-8 md:px-10 md:py-[clamp(1.5rem,5.4dvh,4rem)] xl:gap-12 xl:pb-[clamp(2rem,8dvh,5rem)]">
				<aside className="hidden min-h-0 flex-col gap-6 md:flex">
					<div className="relative max-h-[66dvh] min-h-0 flex-1 overflow-hidden rounded-3xl">
						<img
							className="size-full object-cover object-[50%_18%]"
							src={portrait}
							alt=""
						/>
						<div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#0B111D]/90 to-transparent px-7 pt-24 pb-6 text-white">
							<p className="font-semibold text-3xl tracking-tight xl:text-[40px]">
								{tutor.name}
							</p>
							<p className="mt-1 text-lg xl:text-xl">{t("tutor.ai")}</p>
						</div>
					</div>
					<div className="max-h-[28%] overflow-auto px-1">{goal}</div>
				</aside>
				<div className="flex min-h-0 min-w-0 flex-1 flex-col">
					<div className="mb-1 flex shrink-0 items-center justify-center gap-3 md:mb-3">
						<Popover>
							<PopoverTrigger asChild>
								<button
									type="button"
									aria-label={t("tutor.viewGoal", { name: tutor.name })}
									className="size-12 shrink-0 rounded-full md:hidden"
								>
									<img
										src={portrait}
										alt=""
										className="size-full rounded-full object-cover object-top"
									/>
								</button>
							</PopoverTrigger>
							<PopoverContent align="start" className="w-[min(90vw,360px)]">
								<p className="mb-3 font-semibold">{tutor.name}</p>
								{goal}
							</PopoverContent>
						</Popover>
						<ChannelSwitch
							value={channel}
							disabled={busy}
							onChange={(next) => void switchChannel(next)}
						/>
					</div>
					<Transcript
						sessionId={sessionId}
						messages={chat.messages}
						voice={profile?.voiceModel ?? "aura-2-asteria-en"}
						live={live || asking || recorder.recordingState !== "idle"}
						hidden={live && !captions}
						autoPlay={autoPlay}
						autoTranslate={autoTranslate}
						vocabMode={vocabMode}
					/>
					<div className="shrink-0 pt-2">
						{call.saveFailed && (
							<div
								role="alert"
								className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-900 text-sm"
							>
								<span className="flex-1">{t("tutor.saveError")}</span>
								<Button
									size="sm"
									variant="outline"
									onClick={() => void call.retrySaves()}
								>
									{t("tutor.retry")}
								</Button>
							</div>
						)}
						{live ? (
							<VoiceControls
								call={call}
								name={tutor.name}
								askTutor={askTutor}
								noRush={noRush}
								onNoRushChange={setNoRush}
								prompt={
									speakingPrompt?.turn === lastTutorId
										? speakingPrompt?.text
										: undefined
								}
								onDismissPrompt={() => setSpeakingPrompt(undefined)}
								captions={captions}
								onCaptions={() => setCaptions(!captions)}
								onMessages={() => void switchChannel("messages")}
								onFinish={() => setDialog("finish")}
							/>
						) : (
							<ControlToolbar
								sessionId={sessionId}
								name={tutor.name}
								chat={chat}
								askTutor={askTutor}
								composer={composer}
								recorder={recorder}
								vocabMode={vocabMode}
								setVocabMode={setVocabMode}
							/>
						)}
					</div>
				</div>
			</div>
			<ConversationSettingsDrawer
				open={settingsOpen}
				onOpenChange={setSettingsOpen}
				audioDevices={audioDevices}
				selectedDevice={selectedDevice}
				setSelectedDevice={setSelectedDevice}
				autoTranslate={autoTranslate}
				onAutoTranslateChange={setAutoTranslate}
				autoPlay={autoPlay}
				onAutoPlayChange={setAutoPlay}
			/>
			<AlertDialog
				open={dialog !== null}
				onOpenChange={(open) => {
					if (!open && !saving) setDialog(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							{t(dialog === "leave" ? "tutor.leaveTitle" : "tutor.finishTitle")}
						</AlertDialogTitle>
						<AlertDialogDescription>
							{dialog === "leave"
								? t("tutor.leaveBody")
								: replies >= 3
									? t("tutor.finishBody")
									: t("tutor.short", { count: 3 - replies })}
						</AlertDialogDescription>
						{call.saveFailed && (
							<p role="alert" className="text-amber-800 text-sm">
								{t("tutor.unsaved")}
							</p>
						)}
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={saving}>
							{t("practice.cancel")}
						</AlertDialogCancel>
						<Button size="lg" disabled={saving} onClick={() => void exit()}>
							{saving && <LoaderIcon className="motion-safe:animate-spin" />}
							{t(
								call.saveFailed
									? "tutor.discardTurns"
									: dialog === "leave"
										? "tutor.leave"
										: replies >= 3
											? "tutor.review"
											: "tutor.finish",
							)}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
