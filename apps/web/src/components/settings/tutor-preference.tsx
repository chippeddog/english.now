import {
	CALL_TUTORS,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon, LoaderIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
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

	if (isLoading) return <Skeleton className="h-32 w-full rounded-2xl" />;

	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				aria-expanded={open}
				onClick={() => setOpen(true)}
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

			<SettingsSheet
				open={open}
				onOpenChange={setOpen}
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
							<button
								key={person.id}
								type="button"
								aria-pressed={selected}
								disabled={update.isPending}
								onClick={() => {
									if (selected) return setOpen(false);
									update.mutate(
										{ preferredTutorId: person.id },
										{ onSuccess: () => setOpen(false) },
									);
								}}
								className={cn(
									"relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl text-start ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#007AFF] focus-visible:outline-offset-4 disabled:cursor-wait",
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
						);
					})}
				</div>
			</SettingsSheet>
		</>
	);
}
