import {
	CALL_TUTORS,
	type CallTutor,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
	CheckIcon,
	ChevronRightIcon,
	LoaderIcon,
	PauseIcon,
	VolumeIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { SettingsSheet } from "./settings-primitives";
import { useUpdateProfile } from "./use-update-profile";

/** Plays one tutor's voice sample at a time. */
function useVoiceSample() {
	const { t } = useTranslation("app");
	const audio = useRef<HTMLAudioElement | null>(null);
	const [playing, setPlaying] = useState<string>();

	const stop = useCallback(() => {
		audio.current?.pause();
		audio.current = null;
		setPlaying(undefined);
	}, []);
	useEffect(() => stop, [stop]);

	function toggle({ id, voice }: CallTutor) {
		stop();
		if (playing === id) return;
		const sample = new Audio(`/voices/gemini-${voice.toLowerCase()}.mp3`);
		audio.current = sample;
		setPlaying(id);
		sample.onended = () => {
			if (audio.current === sample) stop();
		};
		sample.play().catch(() => {
			// Stopping or switching tutors also rejects a sample still loading.
			if (audio.current !== sample) return;
			stop();
			toast.error(t("call.voiceError"));
		});
	}

	return { playing, toggle, stop };
}

function VoiceButton({
	tutor,
	sample,
	className,
}: {
	tutor: CallTutor;
	sample: ReturnType<typeof useVoiceSample>;
	className?: string;
}) {
	const { t } = useTranslation("app");
	const playing = sample.playing === tutor.id;
	const label = playing
		? t("tutor.stop")
		: t("call.hearVoice", { name: tutor.name });
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			onClick={() => sample.toggle(tutor)}
			className={cn(
				"absolute grid size-11 cursor-pointer place-items-center rounded-full shadow-sm ring-1 ring-[#172033]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#007AFF] focus-visible:outline-offset-2",
				playing
					? "bg-[#0062CC] text-white hover:bg-[#0055B3]"
					: "bg-white text-[#0062CC] hover:bg-[#EEF7FF]",
				className,
			)}
		>
			{playing ? (
				<PauseIcon variant="filled" className="size-5" />
			) : (
				<VolumeIcon className="size-5" />
			)}
		</button>
	);
}

export function TutorPreference({
	preferredTutorId,
	isLoading,
}: {
	preferredTutorId: string | null | undefined;
	isLoading: boolean;
}) {
	const { t } = useTranslation("app");
	const [open, setOpen] = useState(false);
	const update = useUpdateProfile();
	const tutor = getCallTutor(preferredTutorId);
	const sample = useVoiceSample();

	function show(next: boolean) {
		sample.stop();
		setOpen(next);
	}

	if (isLoading) return <Skeleton className="h-32 w-full rounded-2xl" />;

	return (
		<>
			<div className="relative">
				<button
					type="button"
					aria-haspopup="dialog"
					aria-expanded={open}
					onClick={() => show(true)}
					className="group relative isolate flex min-h-32 w-full cursor-pointer flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl bg-[#EEF7FF] py-4 ps-4 pe-[36%] text-start ring-1 ring-[#172033]/8 transition-colors hover:bg-[#E5F2FF] focus-visible:outline-2 focus-visible:outline-[#007AFF] focus-visible:outline-offset-2 sm:ps-5"
				>
					<img
						src={`/images/home/tutor-${tutor.id}.jpg`}
						alt=""
						className="-z-10 absolute inset-y-0 end-0 h-full w-[36%] max-w-44 object-cover object-[50%_18%] [mask-image:linear-gradient(to_right,transparent,black_30%)] rtl:[mask-image:linear-gradient(to_left,transparent,black_30%)]"
					/>
					<span className="flex items-center gap-1 font-semibold text-[15px] tracking-[-0.012em]">
						{t("call.myTutor")}
						<ChevronRightIcon className="size-4 text-[#5B6478] group-hover:text-[#0062CC] rtl:rotate-180" />
					</span>
					<span>
						<span className="block font-semibold text-2xl tracking-tight">
							{tutor.name}
						</span>
						<span className="block text-[#5B6478] text-sm">
							{t(`call.styles.${tutor.id}`)}
						</span>
					</span>
				</button>
				<VoiceButton tutor={tutor} sample={sample} className="end-3 bottom-3" />
			</div>

			<SettingsSheet
				open={open}
				onOpenChange={show}
				title={t("call.chooseTutor")}
				description={t("call.tutorPreference")}
				className="data-[vaul-drawer-direction=bottom]:max-h-[90dvh]"
			>
				<div className="grid grid-cols-2 gap-3" aria-busy={update.isPending}>
					{CALL_TUTORS.map((person) => {
						const selected = tutor.id === person.id;
						const saving =
							update.isPending &&
							update.variables.preferredTutorId === person.id;
						return (
							<div key={person.id} className="relative min-w-0">
								<button
									type="button"
									aria-pressed={selected}
									disabled={update.isPending}
									onClick={() => {
										if (selected) return show(false);
										update.mutate(
											{ preferredTutorId: person.id },
											{ onSuccess: () => show(false) },
										);
									}}
									className={cn(
										"relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl text-start ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#007AFF] focus-visible:outline-offset-4 disabled:cursor-wait",
										selected
											? "bg-[#EEF7FF] ring-2 ring-[#0062CC]"
											: "bg-white ring-[#172033]/10 hover:bg-[#F5F7FA] hover:ring-[#172033]/20",
									)}
								>
									<img
										alt=""
										src={`/images/home/tutor-${person.id}.jpg`}
										className="aspect-[5/4] w-full object-cover object-[50%_18%]"
									/>
									{(selected || saving) && (
										<span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-[#0062CC] text-white ring-2 ring-white">
											{saving ? (
												<LoaderIcon className="size-4 motion-safe:animate-spin" />
											) : (
												<CheckIcon className="size-4" strokeWidth={3} />
											)}
										</span>
									)}
									<span className="flex max-w-full flex-col gap-0.5 p-3 [overflow-wrap:anywhere]">
										<span className="font-semibold text-[#172033] text-base">
											{person.name}
										</span>
										<span className="text-[#5B6478] text-[13px]">
											{t(`call.styles.${person.id}`)}
										</span>
									</span>
								</button>
								<div className="pointer-events-none absolute inset-x-0 top-0 aspect-[5/4]">
									<VoiceButton
										tutor={person}
										sample={sample}
										className="pointer-events-auto end-2 bottom-2"
									/>
								</div>
							</div>
						);
					})}
				</div>
			</SettingsSheet>
		</>
	);
}
