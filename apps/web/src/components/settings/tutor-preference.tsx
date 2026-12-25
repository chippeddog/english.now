import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import {
	TutorPicker,
	useVoiceSample,
	VoiceButton,
} from "@/components/tutor/tutor-picker";
import { ChevronRightIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsSheet } from "./settings-primitives";
import { useUpdateProfile } from "./use-update-profile";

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
				<TutorPicker
					selected={tutor.id}
					sample={sample}
					savingId={
						update.isPending ? update.variables.preferredTutorId : undefined
					}
					onSelect={(preferredTutorId) => {
						if (preferredTutorId === tutor.id) return show(false);
						update.mutate(
							{ preferredTutorId },
							{ onSuccess: () => show(false) },
						);
					}}
				/>
			</SettingsSheet>
		</>
	);
}
