import {
	CALL_TUTORS,
	getCallMaxSeconds,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import {
	TUTOR_ACTIVITIES,
	type TutorActivityInput,
} from "@english.now/api/services/tutor-activities";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	CheckIcon,
	ChevronRightIcon,
	LoaderIcon,
	LockIcon,
	RefreshIcon,
	TargetIcon,
} from "@/components/ui/icons";
import { isFreePracticeLimitError } from "@/lib/feature-gating";
import { requestVoiceStart } from "@/lib/tutor-voice-start";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { ChannelSwitch, type TutorChannel } from "./channel-switch";

type TopicTab = "topics" | "roleplays" | "custom";
type Activity = {
	id: string;
	name: string;
	description: string;
	aiRole?: string;
	kind: TutorActivityInput["scenarioType"];
};

export function TutorPicker() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const posthog = usePostHog();
	const { openDialog } = useUpgradeDialog();
	const [selectedTutor, setTutor] = useState<string>();
	const [channel, setChannel] = useState<TutorChannel>("live");
	const [tab, setTab] = useState<TopicTab>("topics");
	const [selection, setSelection] = useState<Activity>();
	const [custom, setCustom] = useState("");
	const generated = useRef(false);
	const access = useQuery(trpc.practice.getAccess.queryOptions());
	const { data: recent } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			type: "conversation",
			limit: 3,
		}),
	);
	const last = recent?.items[0];
	const active = recent?.items.find((item) => item.status === "active");
	const tutor = getCallTutor(
		selectedTutor ?? (last?.type === "conversation" ? last.tutorId : null),
	);
	const locked = Boolean(
		access.data && !access.data.conversation.hasAccess && !access.data.isPro,
	);
	const suggestions = useQuery({
		...trpc.conversation.getSuggestions.queryOptions(),
		enabled: Boolean(access.data) && !locked,
		refetchOnWindowFocus: false,
	});
	const refresh = useMutation(
		trpc.conversation.regenerateSuggestions.mutationOptions({
			onSuccess: () =>
				queryClient.invalidateQueries({
					queryKey: trpc.conversation.getSuggestions.queryKey(),
				}),
		}),
	);
	const { mutate: regenerate } = refresh;
	useEffect(() => {
		if (!locked && suggestions.data?.isStale && !generated.current) {
			generated.current = true;
			regenerate();
		}
	}, [locked, suggestions.data?.isStale, regenerate]);

	const roles = tab === "roleplays";
	const items: Activity[] = [
		...TUTOR_ACTIVITIES.filter((item) => Boolean(item.aiRole) === roles).map(
			(item) => ({ ...item, kind: "preset" as const }),
		),
		...(roles
			? (suggestions.data?.roleplays ?? [])
			: (suggestions.data?.topics ?? [])
		).map((item) => ({
			...item,
			kind: roles ? ("roleplay" as const) : ("topic" as const),
		})),
	];
	const selected =
		items.find(
			(item) => item.id === selection?.id && item.kind === selection.kind,
		) ?? items[0];
	const input: TutorActivityInput =
		tab === "custom"
			? { scenario: custom.trim(), scenarioType: "custom" }
			: { scenario: selected.id, scenarioType: selected.kind };

	const start = useMutation(
		trpc.conversation.start.mutationOptions({
			onSuccess: async ({ sessionId }, variables) => {
				posthog.capture("conversation_started", {
					session_id: sessionId,
					tutor_id: variables.tutorId,
					channel: variables.channel,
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
				if (variables.channel === "live") requestVoiceStart(sessionId);
				await navigate({
					to: "/conversation/$sessionId",
					params: { sessionId },
					search: variables.channel === "live" ? { voice: true } : {},
				});
			},
			onError: (error) => {
				if (isFreePracticeLimitError(error)) {
					void access.refetch();
					openDialog();
				}
				if (error.message === "CONVERSATION_SCENARIO_NOT_FOUND")
					void suggestions.refetch();
			},
		}),
	);
	const refreshing = refresh.isPending || suggestions.isFetching;
	return (
		<>
			{active && (
				<Link
					to="/conversation/$sessionId"
					params={{ sessionId: active.id }}
					className="mb-4 flex min-w-0 items-center gap-2 rounded-xl bg-[#EEF7FF] px-4 py-3 text-sm hover:bg-[#E5F2FF] md:mb-6"
				>
					<span className="font-medium text-[#0062CC]">
						{t("tutor.resume")}
					</span>
					<span className="flex-1 truncate">{active.title}</span>
					<ChevronRightIcon className="size-4" />
				</Link>
			)}
			<div className="grid gap-2 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] md:gap-10 md:gap-6 lg:gap-14">
				<section aria-label={t("call.chooseTutor")} className="min-w-0">
					<div className="relative isolate hidden aspect-[4/5] overflow-hidden rounded-3xl md:block">
						<img
							key={tutor.id}
							className="size-full object-cover object-[50%_18%]"
							alt={tutor.name}
							src={`/images/home/tutor-${tutor.id}.jpg`}
						/>
						<div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#0B111D]/90 to-transparent px-6 pt-20 pb-6 text-white">
							<h2 className="font-semibold text-3xl tracking-tight">
								{tutor.name}
							</h2>
							<p className="mt-1 text-[15px]">{tutor.tagline}</p>
						</div>
					</div>
					<div className="grid grid-cols-4 gap-3 md:mt-5">
						{CALL_TUTORS.map((person) => (
							<button
								key={person.id}
								type="button"
								aria-pressed={person.id === tutor.id}
								disabled={start.isPending}
								onClick={() => setTutor(person.id)}
								className={cn(
									"flex cursor-pointer flex-col items-center gap-1 rounded-xl font-medium text-sm focus-visible:ring-2 focus-visible:ring-[#007AFF] md:gap-2",
									person.id === tutor.id ? "text-[#0062CC]" : "text-[#5B6478]",
								)}
							>
								<span
									className={cn(
										"relative aspect-square w-full max-w-14 rounded-full md:max-w-16",
										person.id === tutor.id &&
											"ring-2 ring-[#007AFF] ring-offset-[3px]",
									)}
								>
									<img
										className="size-full rounded-full object-cover object-top"
										alt=""
										src={`/images/home/tutor-${person.id}.jpg`}
									/>
									{person.id === tutor.id && (
										<span className="absolute end-0 bottom-0 grid size-5 place-items-center rounded-full bg-[#0062CC] text-white ring-2 ring-white">
											<CheckIcon className="size-3" strokeWidth={3} />
										</span>
									)}
								</span>
								{person.name}
							</button>
						))}
					</div>
					<p className="mt-1 text-center text-[#5B6478] text-sm md:hidden">
						{tutor.tagline}
					</p>
				</section>
				<form
					className="flex min-w-0 flex-col"
					onSubmit={(event) => {
						event.preventDefault();
						if (locked) return openDialog();
						if (!start.isPending && input.scenario)
							start.mutate({ ...input, tutorId: tutor.id, channel });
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
							{tab !== "custom" && !locked && (
								<Button
									type="button"
									aria-label={t("tutor.refresh")}
									title={t("tutor.refresh")}
									variant="ghost"
									size="icon"
									className="ms-auto"
									disabled={refreshing}
									onClick={() => regenerate()}
								>
									<RefreshIcon
										className={cn(refreshing && "motion-safe:animate-spin")}
									/>
								</Button>
							)}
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
								<div className="flex flex-wrap gap-2" aria-busy={refreshing}>
									{items.map((item) => (
										<button
											key={`${item.kind}:${item.id}`}
											type="button"
											aria-pressed={item === selected}
											onClick={() => {
												setSelection(item);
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
								{(suggestions.isError || refresh.isError) && (
									<p aria-live="polite" className="mt-2 text-[#5B6478] text-sm">
										{t("tutor.suggestionsError")}
									</p>
								)}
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
					<div className="mt-auto flex flex-col items-center gap-2 md:gap-3 md:pt-2">
						<ChannelSwitch
							value={channel}
							disabled={start.isPending}
							onChange={setChannel}
						/>
						<p className="text-center text-[#5B6478] text-sm">
							{channel === "live"
								? t("tutor.liveLimit", {
										minutes:
											getCallMaxSeconds(access.data?.isPro ?? false) / 60,
									})
								: t("tutor.messagesTip")}
						</p>
						{start.isError && !isFreePracticeLimitError(start.error) && (
							<p role="alert" className="text-center text-red-700 text-sm">
								{t(
									start.error.message === "CONVERSATION_SCENARIO_NOT_FOUND"
										? "tutor.stale"
										: "tutor.startError",
								)}
							</p>
						)}
						<Button
							type="submit"
							size="xl"
							className="w-full rounded-2xl bg-[#0062CC] font-semibold text-base hover:bg-[#0056B3]"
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
