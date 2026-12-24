import { TUTOR_SPEEDS } from "@english.now/api/services/speech-speed";
import { useTranslation } from "@english.now/i18n";
import { type ReactNode, useId } from "react";
import { VoiceSwitch } from "@/components/tutor/voice-controls";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import {
	LanguagesIcon,
	SettingsIcon,
	VolumeIcon,
	WaveformIcon,
	XIcon,
} from "@/components/ui/icons";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { useTutorVoice } from "@/hooks/use-tutor-voice";
import { cn } from "@/lib/utils";

type ConversationSettingsDrawerProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	mic: ReturnType<typeof useTutorVoice>;
	audioDevices: MediaDeviceInfo[];
	selectedDevice: string;
	setSelectedDevice: (deviceId: string) => void;
	autoTranslate: boolean;
	onAutoTranslateChange: (enabled: boolean) => void;
	autoPlay: boolean;
	onAutoPlayChange: (enabled: boolean) => void;
};

function SettingSelect({
	label,
	value,
	onChange,
	disabled,
	placeholder,
	children,
}: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	disabled?: boolean;
	placeholder?: string;
	children: ReactNode;
}) {
	const id = useId();
	const { i18n } = useTranslation("app");
	return (
		<div className="space-y-2">
			<Label className="leading-5" htmlFor={id}>
				{label}
			</Label>
			<div className="flex items-center gap-2">
				<Select
					dir={i18n.dir()}
					value={value}
					onValueChange={onChange}
					disabled={disabled}
				>
					<SelectTrigger
						id={id}
						className="min-h-12 min-w-0 flex-1 rounded-xl border-rule-strong px-3.5 text-start text-[15px] shadow-none hover:bg-mist focus-visible:border-cobalt focus-visible:ring-cobalt/20 [&>[data-slot=select-value]]:min-w-0"
					>
						<SelectValue placeholder={placeholder} />
					</SelectTrigger>
					<SelectContent
						position="popper"
						align="start"
						className="[&_[role=option]]:wrap-anywhere w-(--radix-select-trigger-width) [&_[role=option]]:min-h-11"
					>
						{children}
					</SelectContent>
				</Select>
			</div>
		</div>
	);
}

export default function ConversationSettingsDrawer({
	open,
	onOpenChange,
	mic,
	audioDevices,
	selectedDevice,
	setSelectedDevice,
	autoTranslate,
	onAutoTranslateChange,
	autoPlay,
	onAutoPlayChange,
}: ConversationSettingsDrawerProps) {
	const { i18n, t } = useTranslation("app");
	const helpId = useId();
	const language = i18n.resolvedLanguage ?? i18n.language;
	const device =
		audioDevices.find(({ deviceId }) => deviceId === selectedDevice) ??
		audioDevices[0];

	return (
		<Drawer open={open} onOpenChange={onOpenChange} direction="right" autoFocus>
			<Tooltip>
				<TooltipTrigger asChild>
					<DrawerTrigger asChild>
						<button
							type="button"
							aria-label={t("tutor.settings")}
							disabled={mic.holding}
							className={cn(
								"grid size-9 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.97] sm:size-10",
								open
									? "bg-cobalt text-white hover:bg-cobalt-hover"
									: "bg-[#EEF1F5] text-[#172033] hover:bg-[#E5EAF2]",
							)}
						>
							<SettingsIcon className="size-[18px]" />
						</button>
					</DrawerTrigger>
				</TooltipTrigger>
				<TooltipContent side="bottom">{t("tutor.settings")}</TooltipContent>
			</Tooltip>
			<DrawerContent
				floating
				className="motion-reduce:animate-none"
				aria-describedby={undefined}
			>
				<DrawerHeader className="shrink-0 flex-row items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 sm:px-5 sm:pt-5">
					<DrawerTitle className="text-[22px] tracking-tight">
						{t("tutor.settings")}
					</DrawerTitle>
					<DrawerClose asChild>
						<button
							type="button"
							className="-me-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-signal/40"
							aria-label={t("pronunciation.session.settings.close")}
						>
							<XIcon className="size-4" />
						</button>
					</DrawerClose>
				</DrawerHeader>

				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-5">
					<section className="overflow-hidden rounded-2xl bg-mist px-4 dark:bg-white/5">
						<div className="border-ink/10 border-b pt-1.5 pb-3.5 dark:border-white/10">
							<VoiceSwitch
								label={
									<span className="flex items-center gap-3 font-semibold">
										<WaveformIcon className="size-5 text-cobalt" />
										{t("tutorMic.handsFree")}
									</span>
								}
								checked={mic.handsFree}
								onChange={mic.setHandsFree}
								disabled={!mic.available || mic.busy}
								className="justify-between text-base dark:text-inherit"
								description={helpId}
							/>
							<p
								id={helpId}
								className="-mt-1 ps-8 text-[#5B6478] text-sm leading-5 dark:text-slate-300"
							>
								{t("tutorSettings.handsFreeHelp")}
							</p>
						</div>
						<VoiceSwitch
							label={
								<span className="flex items-center gap-3">
									<VolumeIcon className="size-5 text-[#5B6478]" />
									{t("tutorSettings.autoPlay")}
								</span>
							}
							checked={autoPlay}
							onChange={onAutoPlayChange}
							className="min-h-14 justify-between border-ink/10 border-b py-3 text-[15px] dark:border-white/10 dark:text-inherit"
						/>
						<VoiceSwitch
							label={
								<span className="flex items-center gap-3">
									<LanguagesIcon className="size-5 text-[#5B6478]" />
									{t("tutorSettings.autoTranslate")}
								</span>
							}
							checked={autoTranslate}
							onChange={onAutoTranslateChange}
							className="min-h-14 justify-between py-3 text-[15px] dark:text-inherit"
						/>
					</section>

					<div className="space-y-4 pt-5 sm:space-y-5 sm:pt-6">
						<SettingSelect
							label={t("tutorSettings.microphone")}
							value={device ? device.deviceId || "system" : ""}
							disabled={!device || mic.recording}
							placeholder={t("pronunciation.session.settings.selectMicrophone")}
							onChange={(id) => setSelectedDevice(id === "system" ? "" : id)}
						>
							{audioDevices.map((input, index) => (
								<SelectItem
									key={input.deviceId}
									value={input.deviceId || "system"}
								>
									<span className="truncate">
										{input.label ||
											t("pronunciation.session.settings.microphoneLabel", {
												count: index + 1,
											})}
									</span>
								</SelectItem>
							))}
						</SettingSelect>
						{!device && (
							<p className="text-[#5B6478] text-sm">
								{t("pronunciation.session.settings.noAudioDevices")}
							</p>
						)}
						<SettingSelect
							label={t("tutorSettings.speed")}
							value={String(mic.audio.speed)}
							onChange={(value) => {
								const speed = TUTOR_SPEEDS.find(
									(option) => String(option) === value,
								);
								if (speed) mic.audio.changeSpeed(speed);
							}}
						>
							{TUTOR_SPEEDS.map((speed) => (
								<SelectItem key={speed} value={String(speed)}>
									{speed.toLocaleString(language)}×
								</SelectItem>
							))}
						</SettingSelect>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
