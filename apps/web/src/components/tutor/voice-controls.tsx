import { useTranslation } from "@english.now/i18n";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
	CaptionsIcon,
	CheckIcon,
	LightbulbIcon,
	LoaderIcon,
	MicIcon,
	MicOffIcon,
	PhoneOffIcon,
	WaveformIcon,
	XIcon,
} from "@/components/ui/icons";
import { Switch } from "@/components/ui/switch";
import type { useRealtimeCall } from "@/hooks/use-realtime-call";
import { cn } from "@/lib/utils";

type Call = ReturnType<typeof useRealtimeCall>;

export function duration(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function VoiceMeter({ read }: { read: () => number }) {
	const ref = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		let frame = 0;
		const update = () => {
			const level = read();
			const bars = ref.current?.children;
			if (bars)
				for (const [index, bar] of Array.from(bars).entries()) {
					(bar as HTMLElement).style.transform =
						`scaleY(${0.15 + level * (1 - 0.2 * Math.abs(2 - index))})`;
				}
			frame = requestAnimationFrame(update);
		};
		update();
		return () => cancelAnimationFrame(frame);
	}, [read]);
	return (
		<span
			aria-hidden="true"
			ref={ref}
			className="flex h-5 items-center gap-0.5 text-[#0062CC]"
		>
			{["a", "b", "c", "d", "e"].map((key) => (
				<span key={key} className="h-4 w-0.5 rounded-full bg-current" />
			))}
		</span>
	);
}

export function VoiceControls({
	askTutor,
	noRush,
	onNoRushChange,
	prompt,
	onDismissPrompt,
	...controls
}: VoiceActionsProps & {
	askTutor: ReactNode;
	noRush: boolean;
	onNoRushChange: (enabled: boolean) => void;
	prompt?: string;
	onDismissPrompt: () => void;
}) {
	const { t } = useTranslation("app");
	const { call } = controls;
	const descriptionId = useId();
	const switchId = useId();
	const live = call.status === "live";
	const finishing = call.turn === "finishing" || call.turn === "ready";
	return (
		<>
			{prompt && (
				<div className="mx-auto mb-2 flex max-h-[18dvh] max-w-xl items-start gap-2 overflow-auto rounded-2xl bg-[#EEF7FF] py-2 ps-4 pe-2">
					<p
						lang="en"
						dir="ltr"
						className="min-w-0 flex-1 py-1.5 text-base [overflow-wrap:anywhere] xl:text-lg"
					>
						{prompt}
					</p>
					<Button
						variant="ghost"
						size="icon"
						aria-label={t("tutor.dismiss")}
						onClick={onDismissPrompt}
					>
						<XIcon />
					</Button>
				</div>
			)}
			<div className="mb-3 flex flex-wrap items-center justify-center gap-x-5 font-medium text-sm sm:gap-x-7 sm:text-base">
				{(live || call.status === "idle") && (
					<label
						htmlFor={switchId}
						className="flex min-h-11 cursor-pointer items-center gap-2"
					>
						<Switch
							id={switchId}
							checked={noRush}
							onCheckedChange={onNoRushChange}
							aria-describedby={descriptionId}
							className="rtl:[&>span]:-translate-x-5 data-[state=checked]:bg-[#0062CC] data-[state=unchecked]:bg-[#8892A4] rtl:data-[state=checked]:[&>span]:translate-x-0"
						/>
						{t("tutorHelp.noRush")}
					</label>
				)}
				{askTutor}
			</div>
			<div
				className={
					noRush && live
						? "mx-auto mb-3 flex max-w-md items-center justify-center gap-3 rounded-2xl bg-[#EEF7FF] px-4 py-2 text-start text-sm"
						: "sr-only"
				}
			>
				<p id={descriptionId}>{t("tutorHelp.wait")}</p>
				{live && noRush && (
					<Button
						className="h-11 rounded-xl bg-[#0062CC] hover:bg-[#0056B3]"
						onClick={call.finishTurn}
						disabled={call.turn === "idle" || finishing}
					>
						{finishing ? (
							<LoaderIcon className="motion-safe:animate-spin" />
						) : (
							<CheckIcon />
						)}
						{t("tutorHelp.done")}
					</Button>
				)}
			</div>
			<VoiceActions {...controls} />
		</>
	);
}

type VoiceActionsProps = {
	call: Call;
	name: string;
	captions: boolean;
	onCaptions: () => void;
	onMessages: () => void;
	onFinish: () => void;
};

function VoiceActions({
	call,
	name,
	captions,
	onCaptions,
	onMessages,
	onFinish,
}: VoiceActionsProps) {
	const { t } = useTranslation("app");
	if (call.status !== "live") {
		const pending = call.status === "ringing" || call.status === "ending";
		return (
			<div className="space-y-3 text-center">
				{call.error && (
					<p role="alert" className="mx-auto max-w-md text-[#5B6478] text-sm">
						{t(`call.errors.${call.error}`)}
					</p>
				)}
				<div className="flex flex-wrap items-center justify-center gap-2">
					{call.error !== "TIME_EXPIRED" && call.error !== "CALL_ENDED" && (
						<Button
							disabled={pending}
							size="lg"
							onClick={() => void call.start()}
							className="bg-[#0062CC] hover:bg-[#0056B3]"
						>
							{pending ? (
								<LoaderIcon className="motion-safe:animate-spin" />
							) : (
								<WaveformIcon />
							)}
							{t(
								pending
									? "tutor.connecting"
									: call.error
										? "tutor.retry"
										: "tutor.startVoice",
							)}
						</Button>
					)}
					<Button
						variant="outline"
						size="lg"
						disabled={call.status === "ending"}
						onClick={onMessages}
					>
						{t("tutor.useMessages")}
					</Button>
				</div>
			</div>
		);
	}
	const status = call.paused
		? t("tutorHelp.paused")
		: call.tutorSpeaking
			? t("call.speaking", { name })
			: call.isMuted
				? t("call.muted")
				: call.learnerSpeaking
					? t("call.youAreSpeaking")
					: t("call.listening");
	const controls = [
		{
			label: t(call.isMuted ? "call.unmute" : "call.mute"),
			icon: call.isMuted ? MicOffIcon : MicIcon,
			action: call.toggleMute,
			active: call.isMuted,
		},
		{
			label: t("call.captions"),
			icon: CaptionsIcon,
			action: onCaptions,
			active: captions,
		},
		{
			label: t("call.help"),
			icon: LightbulbIcon,
			action: call.requestHint,
			disabled: !call.canRequestHint,
		},
		{ label: t("call.end"), icon: PhoneOffIcon, action: onFinish, end: true },
	];
	return (
		<div>
			<div className="mb-4 flex items-center justify-center gap-2 text-sm">
				{call.paused ? (
					<MicOffIcon className="size-4" />
				) : (
					<VoiceMeter
						read={
							call.tutorSpeaking ? call.getTutorLevel : call.getLearnerLevel
						}
					/>
				)}
				<output className="font-medium">{status}</output>
				{call.remainingSeconds !== null && (
					<span
						className={cn(
							"ms-1 border-[#172033]/15 border-s ps-3 text-[#5B6478] tabular-nums",
							call.remainingSeconds <= 30 && "font-medium text-amber-800",
						)}
					>
						{t("call.timeLeft", { time: duration(call.remainingSeconds) })}
					</span>
				)}
			</div>
			<div className="mx-auto grid max-w-sm grid-cols-4 gap-1">
				{controls.map(
					({ label, icon: Icon, action, active, disabled, end }) => (
						<button
							key={label}
							type="button"
							onClick={action}
							aria-pressed={active}
							disabled={disabled}
							className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl font-medium text-[#5B6478] text-xs disabled:cursor-default disabled:opacity-50"
						>
							<span
								className={cn(
									"grid size-12 place-items-center rounded-full transition-colors sm:size-14",
									end
										? "bg-red-600 text-white group-hover:bg-red-700"
										: active
											? "bg-[#0062CC] text-white group-hover:bg-[#0056B3]"
											: "bg-[#EEF1F5] text-[#172033] group-hover:bg-[#E5EAF2]",
								)}
							>
								<Icon className="size-5" />
							</span>
							{label}
						</button>
					),
				)}
			</div>
		</div>
	);
}
