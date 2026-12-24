import { useTranslation } from "@english.now/i18n";
import {
	type ComponentProps,
	type CSSProperties,
	type PointerEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import {
	type AppIcon,
	ArrowUpIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	LoaderIcon,
	LockOpenIcon,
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

// Where the learner can slide the held button. `reach` is how close it is,
// from 0 to 1, and negative while it moves the other way.
function SlideTarget({
	action,
	reach,
}: {
	action: "delete" | "lock";
	reach: number;
}) {
	const chevron =
		"size-4 rtl:rotate-180 motion-safe:animate-[slide-hint_1.2s_ease-in-out_infinite]";
	return (
		<div
			aria-hidden="true"
			className={cn(
				"fade-in zoom-in-90 pointer-events-none flex h-12 w-[76px] items-center justify-center gap-1.5 rounded-full ring-1 ring-inset transition-[scale,opacity,background-color,color] duration-100 motion-safe:animate-in",
				action === "lock"
					? "bg-[#EEF7FF] text-cobalt ring-cobalt/15"
					: reach < 1
						? "bg-red-50 text-red-600 ring-red-600/15"
						: "bg-red-600 text-white ring-red-600",
			)}
			style={{
				scale: 1 + Math.max(0, reach) * 0.12,
				opacity: 1 + Math.min(0, reach) * 0.65,
			}}
		>
			{action === "delete" ? (
				<>
					<TrashIcon variant="filled" className="size-5" />
					<ChevronLeftIcon
						className={cn(
							chevron,
							"[--slide-hint:-3px] rtl:[--slide-hint:3px]",
						)}
					/>
				</>
			) : (
				<>
					<ChevronRightIcon
						className={cn(
							chevron,
							"[--slide-hint:3px] rtl:[--slide-hint:-3px]",
						)}
					/>
					<LockOpenIcon variant="filled" className="size-5" />
				</>
			)}
		</div>
	);
}

const SLIDE_PX = 64;

export function HoldToTalk({
	mic,
	start,
	end,
	onCancelChange,
}: {
	mic: Microphone;
	/** The buttons on either side while the learner is not recording. */
	start: ReactNode;
	end: ReactNode;
	onCancelChange: (cancel: boolean) => void;
}) {
	const { t } = useTranslation("app");
	const press = useRef<number | string | null>(null);
	const origin = useRef(0);
	const ignoreClick = useRef(false);
	// From -1 (delete) to 1 (lock) in reading direction.
	const [slide, setSlide] = useState(0);
	const cancel = slide === -1;
	const { holding: grip, locked } = mic;
	// The button always accepts a press. Speaking again before the reply adds to
	// the same message, and speaking over the reply interrupts it.
	const working = mic.opening || (mic.waiting && !grip);
	const label = mic.opening
		? t("tutorMic.starting")
		: locked
			? t("tutorMic.send")
			: grip
				? t(cancel ? "tutorMic.cancel" : "tutorMic.release")
				: mic.waiting
					? t("tutorMic.processing")
					: t("tutorMic.hold");

	function update(next: number) {
		if ((next === -1) !== cancel) {
			onCancelChange(next === -1);
			if (next === -1) navigator.vibrate?.(10);
		}
		setSlide(next);
	}
	function begin(id: string | number) {
		if (press.current != null) return;
		press.current = id;
		update(0);
		mic.hold();
	}
	function release(discard: boolean) {
		press.current = null;
		update(0);
		if (discard) mic.discard();
		else mic.finish();
	}
	function lock() {
		press.current = null;
		// Lifting the finger that locked the button must not press Send.
		ignoreClick.current = true;
		update(0);
		navigator.vibrate?.(10);
		mic.lock();
	}
	function slideTo({ clientX, currentTarget }: PointerEvent<HTMLElement>) {
		const distance = (clientX - origin.current) / SLIDE_PX;
		const next = isRtl(currentTarget) ? -distance : distance;
		// Some slack keeps Delete from flickering at its edge.
		if (next <= (cancel ? -0.75 : -1)) return -1;
		return Math.min(1, next);
	}
	useEffect(() => {
		if (!grip) {
			press.current = null;
			setSlide(0);
			onCancelChange(false);
		}
	}, [grip, onCancelChange]);

	return (
		<>
			{locked ? (
				<SideButton
					icon={TrashIcon}
					label={t("tutorMic.delete")}
					tone="danger"
					onClick={mic.discard}
				/>
			) : grip ? (
				<SlideTarget action="delete" reach={-slide} />
			) : (
				start
			)}
			<div
				className="relative flex h-[72px] translate-x-[calc(var(--slide)*24px)] items-center justify-center transition-[translate] duration-100 sm:h-[76px] rtl:translate-x-[calc(var(--slide)*-24px)]"
				style={{ "--slide": slide } as CSSProperties}
			>
				<button
					type="button"
					aria-label={label}
					title={label}
					aria-keyshortcuts="Space Enter"
					onContextMenu={(event) => event.preventDefault()}
					onPointerDown={(event) => {
						if (!event.isPrimary || event.button !== 0 || press.current != null)
							return;
						ignoreClick.current = false;
						if (locked) return;
						event.currentTarget.setPointerCapture(event.pointerId);
						origin.current = event.clientX;
						begin(event.pointerId);
					}}
					onPointerMove={(event) => {
						if (press.current !== event.pointerId) return;
						const next = slideTo(event);
						if (next === 1) lock();
						else update(next);
					}}
					onPointerUp={(event) => {
						if (press.current !== event.pointerId) return;
						const next = slideTo(event);
						if (next === 1) lock();
						else release(next === -1);
					}}
					onPointerCancel={(event) => {
						if (press.current === event.pointerId) release(true);
					}}
					onLostPointerCapture={(event) => {
						if (press.current === event.pointerId) release(true);
					}}
					onKeyDown={(event) => {
						if (event.key === "Escape" && grip) return release(true);
						// The same slide for a learner holding the key down.
						if (
							press.current != null &&
							event.key ===
								(isRtl(event.currentTarget) ? "ArrowLeft" : "ArrowRight")
						)
							return lock();
						if (event.key !== " " && event.key !== "Enter") return;
						event.preventDefault();
						if (event.repeat) return;
						if (locked) release(false);
						else begin(event.key);
					}}
					onKeyUp={(event) => {
						if (press.current !== event.key) return;
						event.preventDefault();
						release(false);
					}}
					onBlur={() => {
						if (press.current !== null) release(true);
					}}
					onClick={(event) => {
						// Switch access and screen readers may synthesize only a click.
						// They cannot hold, so their recording starts locked.
						const assistive = event.detail === 0;
						if (locked) {
							if (assistive || !ignoreClick.current) release(false);
						} else if (assistive && !grip) {
							begin("assistive");
							lock();
						}
					}}
					className={cn(
						"relative grid size-[72px] cursor-pointer touch-none select-none place-items-center rounded-full text-white outline-none transition-[background-color,transform] duration-150 [-webkit-touch-callout:none] focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 motion-safe:active:scale-[0.97] sm:size-[76px]",
						cancel
							? "bg-red-600 hover:bg-red-700"
							: grip && !locked
								? "bg-ink"
								: "bg-cobalt hover:bg-cobalt-hover",
					)}
				>
					{working ? (
						<LoaderIcon className="size-7 motion-safe:animate-spin" />
					) : locked ? (
						<ArrowUpIcon className="size-7" />
					) : cancel ? (
						<TrashIcon className="size-7" />
					) : grip ? (
						<WaveformIcon className="size-7" />
					) : (
						<MicIcon className="size-7" />
					)}
				</button>
			</div>
			{grip && !locked ? <SlideTarget action="lock" reach={slide} /> : end}
		</>
	);
}

function isRtl(element: Element) {
	return getComputedStyle(element).direction === "rtl";
}
