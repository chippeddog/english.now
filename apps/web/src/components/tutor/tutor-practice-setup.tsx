import { getCallTutor } from "@english.now/api/services/call-tutors";
import {
	TUTOR_ACTIVITIES,
	type TutorActivityInput,
} from "@english.now/api/services/tutor-activities";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	ChevronRightIcon,
	LoaderIcon,
	LockIcon,
	TargetIcon,
} from "@/components/ui/icons";
import { unlockTutorAudio } from "@/hooks/use-tutor-audio";
import { isFreePracticeLimitError } from "@/lib/feature-gating";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

type TopicTab = "topics" | "roleplays" | "custom";

export function TutorPracticeSetup() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const posthog = usePostHog();
	const { openDialog } = useUpgradeDialog();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const [tab, setTab] = useState<TopicTab>("topics");
	const [selection, setSelection] = useState<string>();
	const [custom, setCustom] = useState("");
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

	const items = TUTOR_ACTIVITIES.filter(
		(item) => Boolean(item.aiRole) === (tab === "roleplays"),
	);
	const selected = items.find((item) => item.id === selection) ?? items[0];
	const input: TutorActivityInput =
		tab === "custom"
			? { scenario: custom.trim(), scenarioType: "custom" }
			: { scenario: selected.id, scenarioType: "preset" };

	const start = useMutation(
		trpc.conversation.start.mutationOptions({
			onSuccess: async ({ sessionId, tutorId }, variables) => {
				posthog.capture("conversation_started", {
					session_id: sessionId,
					tutor_id: tutorId,
					scenario_type: variables.scenarioType,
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
	return (
		<>
			{active?.type === "conversation" && (
				<Link
					to="/conversation/$sessionId"
					params={{ sessionId: active.id }}
					className="mb-4 flex min-w-0 items-center gap-2 rounded-xl bg-[#EEF7FF] px-4 py-3 text-sm hover:bg-[#E5F2FF] md:mb-6"
				>
					<span className="min-w-0 flex-1 truncate font-medium text-[#0062CC]">
						{t("tutor.resumeTopic", {
							name: getCallTutor(active.tutorId).name,
							topic: active.title,
						})}
					</span>
					<ChevronRightIcon className="size-4" />
				</Link>
			)}
			<div className="grid gap-2 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] md:gap-10 lg:gap-14">
				<div className="relative isolate flex min-w-0 items-center gap-3 md:aspect-[4/5] md:overflow-hidden md:rounded-3xl">
					<img
						className="size-14 rounded-full object-cover object-[50%_18%] md:size-full md:rounded-none"
						alt=""
						src={`/images/home/tutor-${tutor.id}.jpg`}
					/>
					<div className="md:absolute md:inset-x-0 md:bottom-0 md:bg-linear-to-t md:from-[#0B111D]/90 md:to-transparent md:px-6 md:pt-20 md:pb-6 md:text-white">
						<h2 className="font-semibold text-lg tracking-tight md:text-3xl">
							{tutor.name}
						</h2>
						<p className="text-[#5B6478] text-sm md:mt-1 md:text-[15px] md:text-white">
							{t(`call.styles.${tutor.id}`)}
						</p>
					</div>
				</div>
				<form
					className="flex min-w-0 flex-col"
					onSubmit={(event) => {
						event.preventDefault();
						if (locked) return openDialog();
						if (start.isPending || !input.scenario) return;
						unlockTutorAudio();
						start.mutate(input);
					}}
				>
					<fieldset disabled={start.isPending} className="min-w-0">
						<legend className="sr-only text-pretty font-semibold text-xl tracking-tight sm:text-2xl md:not-sr-only">
							{t("call.chooseTopic")}
						</legend>
						<div className="mb-3 flex items-center gap-3 border-[#172033]/10 border-b md:my-4 md:gap-4">
							{(["topics", "roleplays", "custom"] as const).map((group) => (
								<button
									type="button"
									key={group}
									aria-pressed={tab === group}
									onClick={() => {
										setTab(group);
										setSelection(undefined);
										start.reset();
									}}
									className={cn(
										"cursor-pointer border-b-2 py-3 font-medium text-sm",
										tab === group
											? "border-[#0062CC] text-[#0062CC]"
											: "border-transparent text-[#5B6478] hover:text-[#172033]",
									)}
								>
									{t(`tutor.${group}`)}
								</button>
							))}
						</div>
						{tab === "custom" ? (
							<textarea
								autoComplete="off"
								value={custom}
								onChange={(event) => {
									setCustom(event.target.value);
									start.reset();
								}}
								rows={3}
								maxLength={200}
								required
								placeholder={t("tutor.customExample")}
								aria-label={t("tutor.custom")}
								className="w-full resize-none rounded-2xl border border-[#172033]/20 p-4 text-base focus-visible:outline-[#007AFF]"
							/>
						) : (
							<>
								<div className="flex flex-wrap gap-2">
									{items.map((item) => (
										<button
											key={item.id}
											type="button"
											aria-pressed={item === selected}
											onClick={() => {
												setSelection(item.id);
												start.reset();
											}}
											className={cn(
												"min-h-10 cursor-pointer rounded-full border px-3 py-2 text-start font-medium text-sm transition-colors sm:px-4",
												item === selected
													? "border-[#007AFF] bg-[#EEF7FF] text-[#0062CC]"
													: "border-[#172033]/15 hover:bg-[#F5F7FA]",
											)}
										>
											{item.name}
										</button>
									))}
								</div>
								<div className="my-3 flex gap-3 rounded-2xl bg-[#F5F7FA] p-3 md:my-5 md:p-4">
									<TargetIcon className="mt-0.5 size-5 shrink-0 text-[#0062CC]" />
									<div>
										<h3 className="font-semibold text-[15px]">
											{t("tutor.goal")}
										</h3>
										<p className="mt-1 text-[#5B6478] text-sm leading-relaxed">
											{selected.description}
										</p>
										{selected.aiRole && (
											<p className="mt-1 font-medium text-sm">
												{t("tutor.role", {
													name: tutor.name,
													role: selected.aiRole,
												})}
											</p>
										)}
									</div>
								</div>
							</>
						)}
					</fieldset>
					<div className="mt-4 flex flex-col items-center gap-2 md:gap-3 md:pt-2">
						{start.isError && !isFreePracticeLimitError(start.error) && (
							<p role="alert" className="text-center text-red-700 text-sm">
								{t("tutor.startError")}
							</p>
						)}
						<Button
							type="submit"
							variant="cobalt"
							size="xl"
							className="w-full rounded-2xl text-base"
							disabled={!input.scenario || start.isPending || access.isPending}
						>
							{start.isPending ? (
								<LoaderIcon className="motion-safe:animate-spin" />
							) : locked ? (
								<LockIcon />
							) : null}
							{locked
								? t("home.continue.unlockPro")
								: t("tutor.start", { name: tutor.name })}
						</Button>
					</div>
				</form>
			</div>
		</>
	);
}
