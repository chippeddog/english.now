import { useTranslation } from "@english.now/i18n";
import {
	type ComponentProps,
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useRef,
} from "react";
import {
	type AppIcon,
	ArrowUpIcon,
	LoaderIcon,
	MicIcon,
	MicOffIcon,
	TrashIcon,
	WaveformIcon,
} from "@/components/ui/icons";
import { Switch } from "@/components/ui/switch";
import type { useTutorVoice } from "@/hooks/use-tutor-voice";
import { cn } from "@/lib/utils";

type Microphone = ReturnType<typeof useTutorVoice>;

export function duration(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceSwitch({
	label,
	checked,
	onChange,
	disabled,
	description,
	className,
}: {
	className?: string;
	label: ReactNode;
	checked: boolean;
	onChange: (enabled: boolean) => void;
	disabled?: boolean;
	description?: string;
}) {
	const id = useId();
	return (
		<label
			htmlFor={id}
			className={cn(
				"flex min-h-11 cursor-pointer items-center gap-2 font-medium text-ink text-sm sm:gap-3 sm:text-base",
				className,
			)}
		>
			{label}
			<Switch
				id={id}
				checked={checked}
				onCheckedChange={onChange}
				disabled={disabled}
				aria-describedby={description}
				className="rtl:data-[state=checked]:[&>span]:-translate-x-5 data-[state=checked]:bg-cobalt data-[state=unchecked]:bg-[#8892A4]"
			/>
		</label>
	);
}

export function HandsFreeStatus({
	mic,
	name,
}: {
	mic: Microphone;
	name: string;
}) {
	const { t } = useTranslation("app");
	const silent = mic.muted || mic.paused;
	const playing = mic.audio.active && !mic.audio.active.loading;
	const label = mic.muted
		? t("call.muted")
		: mic.paused
			? t("tutorHelp.paused")
			: mic.opening
				? t("tutorMic.starting")
				: mic.recording
					? t("call.youAreSpeaking")
					: playing
						? t("call.speaking", { name })
						: t("call.listening");
	const Icon = silent ? MicOffIcon : WaveformIcon;
	return (
		<output
			className={cn(
				"mb-1.5 flex items-center justify-center gap-1.5 py-1 font-medium text-xs sm:text-sm",
				silent ? "text-[#5B6478]" : "text-cobalt",
			)}
		>
			<Icon className="size-4" />
			{label}
		</output>
	);
}

// One of the round buttons on either side of the microphone.
export function SideButton({
	icon: Icon,
	label,
	tone = "neutral",
	...props
}: {
	icon: AppIcon;
	label: string;
	tone?: "neutral" | "active" | "danger";
} & ComponentProps<"button">) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			className={cn(
				"grid size-12 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 disabled:cursor-default disabled:opacity-50 motion-safe:active:scale-[0.97] sm:size-14",
				tone === "active"
					? "bg-cobalt text-white hover:bg-cobalt-hover"
					: tone === "danger"
						? "bg-red-50 text-red-600 hover:bg-red-100"
						: "bg-[#EEF1F5] text-[#172033] hover:bg-[#E5EAF2]",
			)}
			{...props}
		>
			<Icon className="size-5" />
		</button>
	);
}

/**
 * The round button in the middle. Its ring sends out a slow wave until the
 * learner starts, then fills up as the recording gets longer.
 */
export function MicButton({
	label,
	ring,
	spoken,
	muted = false,
	children,
	...props
}: {
	label: string;
	ring: "still" | "invite" | "fill" | "full";
	/** Read on every frame while the ring fills, so it never re-renders. */
	spoken: RefObject<number>;
	muted?: boolean;
} & ComponentProps<"button">) {
	const arc = useRef<SVGCircleElement>(null);
	useEffect(() => {
		if (ring !== "fill") return;
		let frame = window.requestAnimationFrame(function tick() {
			arc.current?.setAttribute("stroke-dashoffset", `${1 - spoken.current}`);
			frame = window.requestAnimationFrame(tick);
		});
		return () => window.cancelAnimationFrame(frame);
	}, [ring, spoken]);

	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			className={cn(
				"group relative grid size-20 shrink-0 cursor-pointer touch-manipulation select-none place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 sm:size-[84px]",
				muted ? "text-ink" : "text-cobalt",
			)}
			{...props}
		>
			{ring === "invite" && (
				<span
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 rounded-full border-[3px] border-current opacity-0 motion-safe:animate-[mic-invite_2.6s_ease-out_infinite]"
				/>
			)}
			<svg
				aria-hidden="true"
				viewBox="0 0 84 84"
				className="-rotate-90 absolute inset-0 fill-none stroke-[3] stroke-current"
			>
				<circle cx="42" cy="42" r="40.5" className="opacity-20" />
				{(ring === "fill" || ring === "full") && (
					<circle
						ref={arc}
						cx="42"
						cy="42"
						r="40.5"
						pathLength={1}
						strokeDasharray={1}
						strokeDashoffset={ring === "full" ? 0 : 1}
						strokeLinecap="round"
					/>
				)}
			</svg>
			<span
				className={cn(
					"relative grid size-16 place-items-center rounded-full text-white transition-[background-color,transform] duration-150 motion-safe:group-active:scale-[0.96] sm:size-[68px]",
					muted
						? "bg-ink group-hover:bg-ink/90"
						: "bg-cobalt group-hover:bg-cobalt-hover",
				)}
			>
				{children}
			</span>
		</button>
	);
}

/** One press starts the recording and the next one sends it. */
export function TapToTalk({
	mic,
	start,
	end,
}: {
	mic: Microphone;
	/** The buttons on either side. Delete replaces the first while recording. */
	start: ReactNode;
	end: ReactNode;
}) {
	const { t } = useTranslation("app");
	const { started, opening } = mic;
	// The button always accepts a press. Speaking again before the reply adds to
	// the same message, and speaking over the reply interrupts it.
	const working = opening || (mic.waiting && !started);
	const label = opening
		? t("tutorMic.starting")
		: started
			? t("tutorMic.send")
			: mic.waiting
				? t("tutorMic.processing")
				: t("tutorMic.voiceButton");

	return (
		<>
			{started ? (
				<SideButton
					icon={TrashIcon}
					label={t("tutorMic.delete")}
					tone="danger"
					onClick={mic.discard}
				/>
			) : (
				start
			)}
			<MicButton
				label={label}
				ring={working ? "still" : started ? "fill" : "invite"}
				spoken={mic.spoken}
				onClick={(event) => {
					if (!started) mic.start();
					// A double click starts one recording. It must not also send it.
					else if (event.detail < 2) mic.finish();
				}}
				onKeyDown={(event) => {
					// A key held down must not start and send over and over.
					if (event.repeat) event.preventDefault();
					else if (event.key === "Escape" && started) mic.discard();
				}}
			>
				{working ? (
					<LoaderIcon className="size-7 motion-safe:animate-spin" />
				) : started ? (
					<ArrowUpIcon className="size-7" />
				) : (
					<MicIcon variant="filled" className="size-7" />
				)}
			</MicButton>
			{end}
		</>
	);
}
