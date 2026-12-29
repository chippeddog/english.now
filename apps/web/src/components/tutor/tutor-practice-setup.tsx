import { getCallTutor } from "@english.now/api/services/call-tutors";
import {
	resolveTutorActivity,
	type TutorActivityInput,
} from "@english.now/api/services/tutor-activities";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { ChevronRightIcon } from "@/components/ui/icons";
import { unlockTutorAudio } from "@/hooks/use-tutor-audio";
import { isFreePracticeLimitError } from "@/lib/feature-gating";
import { useTRPC } from "@/utils/trpc";
import { TutorPracticeLibrary } from "./tutor-practice-library";

export function TutorPracticeSetup() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const posthog = usePostHog();
	const { openDialog } = useUpgradeDialog();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const access = useQuery(trpc.practice.getAccess.queryOptions());
	const { data: recent } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			type: "conversation",
			limit: 3,
		}),
	);
	const active = recent?.items.find((item) => item.status === "active");
	const tutor = getCallTutor(profile?.preferredTutorId);
	const locked = Boolean(
		access.data && !access.data.conversation.hasAccess && !access.data.isPro,
	);

	const start = useMutation(
		trpc.conversation.start.mutationOptions({
			onSuccess: async ({ sessionId, tutorId }, variables) => {
				posthog.capture("conversation_started", {
					session_id: sessionId,
					tutor_id: tutorId,
					scenario_type: variables.scenarioType,
					mode: resolveTutorActivity(variables)?.mode ?? "general-conversation",
				});
				void queryClient.invalidateQueries({
					queryKey: trpc.practice.getAccess.queryKey(),
				});
				void queryClient.invalidateQueries({
					queryKey: trpc.profile.getUsageLimits.queryKey(),
				});
				void queryClient.invalidateQueries({
					queryKey: trpc.practice.getRecentSessions.pathKey(),
				});
				await navigate({
					to: "/conversation/$sessionId",
					params: { sessionId },
				});
			},
			onError: (error) => {
				if (isFreePracticeLimitError(error)) {
					void access.refetch();
					openDialog();
				}
			},
		}),
	);
	function startActivity(input: TutorActivityInput) {
		if (locked) return openDialog();
		if (start.isPending || access.isPending || !input.scenario) return;
		unlockTutorAudio();
		start.mutate(input);
	}

	return (
		<>
			{active?.type === "conversation" && (
				<Link
					to="/conversation/$sessionId"
					params={{ sessionId: active.id }}
					onClick={unlockTutorAudio}
					className="mb-5 flex min-w-0 items-center gap-3 rounded-2xl bg-ice p-2.5 pe-4 font-medium text-cobalt text-sm hover:bg-[#E5F2FF]"
				>
					<img
						className="size-9 rounded-full object-cover object-top"
						alt=""
						src={`/images/home/tutor-${getCallTutor(active.tutorId).id}.jpg`}
					/>
					<span className="wrap-anywhere line-clamp-2 min-w-0 flex-1">
						{t("tutor.resumeTopic", {
							name: getCallTutor(active.tutorId).name,
							topic: active.title,
						})}
					</span>
					<ChevronRightIcon className="size-4 rtl:rotate-180" />
				</Link>
			)}
			<TutorPracticeLibrary
				tutor={tutor}
				locked={locked}
				loading={access.isPending}
				starting={start.isPending}
				failed={start.isError && !isFreePracticeLimitError(start.error)}
				request={start.variables}
				onReset={start.reset}
				onStart={startActivity}
			/>
		</>
	);
}
