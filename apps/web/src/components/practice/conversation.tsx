import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	ChevronRight,
	Loader2,
	MessageCircleIcon,
	RefreshCwIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
} from "@/components/ui/dialog";
import {
	getPracticeTypeGateState,
	isFreePracticeLimitError,
} from "@/lib/feature-gating";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

type SelectedScenario = {
	id: string;
	name: string;
	scenarioType: "topic" | "roleplay";
};

function SkeletonCard() {
	return (
		<div className="flex h-12 animate-pulse items-center justify-center gap-2 rounded-xl border border-transparent bg-neutral-100" />
	);
}

function DialogTopics({
	open,
	setOpen,
	onUpgradeClick,
}: {
	open: boolean;
	setOpen: (open: boolean) => void;
	onUpgradeClick: () => void;
}) {
	const navigate = useNavigate();
	const posthog = usePostHog();
	const trpc = useTRPC();
	const queryClient = useQueryClient();

	const [selectedScenario, setSelectedScenario] =
		useState<SelectedScenario | null>(null);

	const { data: suggestionsData, isLoading: isSuggestionsLoading } = useQuery({
		...trpc.conversation.getSuggestions.queryOptions(),
		enabled: open,
	});
	const { data: access } = useQuery({
		...trpc.practice.getAccess.queryOptions(),
		enabled: open,
	});

	const regenerateSuggestions = useMutation(
		trpc.conversation.regenerateSuggestions.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.conversation.getSuggestions.queryKey(),
				});
			},
		}),
	);

	const {
		mutate: regenerate,
		isPending: isRegenerating,
		isSuccess: hasRegenerated,
		isError: hasRegenerateError,
	} = regenerateSuggestions;

	useEffect(() => {
		if (
			open &&
			suggestionsData?.isStale &&
			!isRegenerating &&
			!hasRegenerated &&
			!hasRegenerateError
		) {
			regenerate();
		}
	}, [
		open,
		suggestionsData?.isStale,
		isRegenerating,
		hasRegenerated,
		hasRegenerateError,
		regenerate,
	]);

	const startConversation = useMutation(
		trpc.conversation.start.mutationOptions({
			onSuccess: (data) => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getAccess.queryKey(),
				});

				if (selectedScenario) {
					posthog.capture("conversation_started", {
						session_id: data.sessionId,
						scenario: selectedScenario.id,
						scenario_name: selectedScenario.name,
						mode:
							selectedScenario.scenarioType === "roleplay"
								? "roleplay"
								: "general-conversation",
					});
				}

				setOpen(false);
				navigate({
					to: "/conversation/$sessionId",
					params: { sessionId: data.sessionId },
				});
			},
		}),
	);

	const topics = regenerateSuggestions.isSuccess
		? (regenerateSuggestions.data?.topics ?? [])
		: (suggestionsData?.topics ?? []);
	const roleplays = regenerateSuggestions.isSuccess
		? (regenerateSuggestions.data?.roleplays ?? [])
		: (suggestionsData?.roleplays ?? []);
	const hasContent = topics.length > 0 || roleplays.length > 0;
	const isGenerating = isSuggestionsLoading || isRegenerating;

	const gateState = getPracticeTypeGateState(access, "conversation");
	const isLocked = gateState === "locked";
	const resumeSessionId =
		gateState === "resume"
			? (access?.conversation.latestResourceId ?? null)
			: null;

	const handleStartConversation = async () => {
		if (!selectedScenario) return;

		if (isLocked) {
			onUpgradeClick();
			return;
		}

		if (gateState === "resume" && resumeSessionId) {
			setOpen(false);
			navigate({
				to: "/conversation/$sessionId",
				params: { sessionId: resumeSessionId },
			});
			return;
		}

		try {
			await startConversation.mutateAsync({
				scenario: selectedScenario.id,
				scenarioType: selectedScenario.scenarioType,
			});
		} catch (error) {
			if (isFreePracticeLimitError(error)) {
				onUpgradeClick();
				return;
			}

			throw error;
		}
	};

	const handleSelectScenario = (scenario: SelectedScenario) => {
		if (isLocked) {
			onUpgradeClick();
			return;
		}

		setSelectedScenario(scenario);
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent showCloseButton={false}>
				<div className="mb-3 flex flex-col gap-2 text-center">
					<h1 className="font-bold font-lyon text-2xl tracking-tight md:text-3xl">
						What would you like to talk about?
					</h1>
					<p className="text-muted-foreground text-sm">
						Personalized topics and roleplays for you
					</p>
				</div>

				<div className="flex items-center justify-between">
					<h2 className="font-semibold text-sm italic">Topics</h2>
					<button
						type="button"
						onClick={() => regenerate()}
						disabled={isGenerating}
						aria-label="Refresh conversation topics"
						className="relative flex size-6 shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-lg bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] outline-none backdrop-blur transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
					>
						<RefreshCwIcon
							className={cn("size-3.5", isGenerating && "animate-spin")}
						/>
					</button>
				</div>
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
					{isGenerating && !hasContent ? (
						<>
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
						</>
					) : topics.length === 0 ? (
						<p className="col-span-full text-center text-muted-foreground text-sm">
							No topics available yet.
						</p>
					) : (
						topics.map((topic) => {
							const isSelected =
								selectedScenario?.id === topic.id &&
								selectedScenario.scenarioType === "topic";

							return (
								<button
									key={topic.id}
									type="button"
									onClick={() =>
										handleSelectScenario({
											id: topic.id,
											name: topic.name,
											scenarioType: "topic",
										})
									}
									className={cn(
										"flex items-center justify-center gap-2 rounded-xl border bg-neutral-50 p-2.5 px-2 text-center transition-all",
										isLocked
											? "border-transparent text-muted-foreground opacity-50"
											: "hover:border-border/50 hover:bg-neutral-100",
										isSelected && !isLocked
											? "border-lime-500 bg-lime-100 hover:border-lime-500 hover:bg-lime-100"
											: !isLocked && "border-transparent bg-neutral-50",
									)}
								>
									<span className="sm:text-xl">{topic.icon}</span>
									<span className="font-medium text-xs sm:text-sm">
										{topic.name}
									</span>
								</button>
							);
						})
					)}
				</div>
				<hr className="my-1.5 border-neutral-200 border-dashed" />
				<div className="flex items-center justify-between">
					<h2 className="font-semibold text-sm italic">Role-plays</h2>
				</div>
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
					{isGenerating && !hasContent ? (
						<>
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
							<SkeletonCard />
						</>
					) : roleplays.length === 0 ? (
						<p className="col-span-full text-center text-muted-foreground text-sm">
							No roleplays available yet.
						</p>
					) : (
						roleplays.map((roleplay) => {
							const isSelected =
								selectedScenario?.id === roleplay.id &&
								selectedScenario.scenarioType === "roleplay";

							return (
								<button
									key={roleplay.id}
									type="button"
									onClick={() =>
										handleSelectScenario({
											id: roleplay.id,
											name: roleplay.name,
											scenarioType: "roleplay",
										})
									}
									className={cn(
										"flex items-center justify-center gap-2 rounded-xl border bg-neutral-50 p-2.5 px-2 text-center transition-all",
										isLocked
											? "border-transparent text-muted-foreground opacity-50"
											: "hover:border-border/50 hover:bg-neutral-100",
										isSelected && !isLocked
											? "border-lime-500 bg-lime-100 hover:border-lime-500 hover:bg-lime-100"
											: !isLocked && "border-transparent bg-neutral-50",
									)}
								>
									<span className="sm:text-xl">{roleplay.icon}</span>
									<span className="font-medium text-xs sm:text-sm">
										{roleplay.name}
									</span>
								</button>
							);
						})
					)}
				</div>

				<DialogFooter className="mt-3">
					<DialogClose asChild>
						<Button
							variant="ghost"
							className="flex-1 rounded-xl italic sm:flex-none"
						>
							Cancel
						</Button>
					</DialogClose>
					<Button
						onClick={handleStartConversation}
						disabled={!selectedScenario || startConversation.isPending}
						className="relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white italic shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] outline-none backdrop-blur transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)] dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none"
					>
						{startConversation.isPending && (
							<Loader2 className="size-5 animate-spin" />
						)}
						{gateState === "resume" && resumeSessionId
							? "Resume Conversation"
							: "Start Conversation"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export default function Conversation() {
	const [dialogOpen, setDialogOpen] = useState(false);
	const { t } = useTranslation("app");
	const navigate = useNavigate();
	const trpc = useTRPC();
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();
	const { data: access } = useQuery(trpc.practice.getAccess.queryOptions());
	const gateState = getPracticeTypeGateState(access, "conversation");
	const resumeSessionId =
		gateState === "resume"
			? (access?.conversation.latestResourceId ?? null)
			: null;

	const handleCardClick = () => {
		if (gateState === "locked") {
			openUpgradeDialog();
			return;
		}

		if (gateState === "resume" && resumeSessionId) {
			navigate({
				to: "/conversation/$sessionId",
				params: { sessionId: resumeSessionId },
			});
			return;
		}

		setDialogOpen(true);
	};

	return (
		<div className="overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)] transition-colors hover:border-[rgba(23,32,51,0.14)] hover:bg-[#FAFBFD]">
			<DialogTopics
				open={dialogOpen}
				setOpen={setDialogOpen}
				onUpgradeClick={openUpgradeDialog}
			/>

			<button
				type="button"
				onClick={handleCardClick}
				className="group flex h-full w-full cursor-pointer items-center justify-between gap-3 p-3.5 text-left outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] sm:flex-col sm:items-start sm:justify-between sm:p-4"
			>
				<div className="flex min-w-0 flex-1 items-center gap-3 sm:w-full sm:flex-col sm:items-start">
					<div className="flex shrink-0 items-center justify-between sm:w-full">
						<div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#C5E0FF] text-[#172033]">
							<MessageCircleIcon className="size-4" />
						</div>
						<ChevronRight
							strokeWidth={2}
							className="hidden size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:block rtl:rotate-180"
						/>
					</div>
					<div className="min-w-0 flex-1 text-left">
						<h2 className="font-semibold text-[#172033] text-sm">
							{t("practice.conversation")}
						</h2>
						<p className="mt-0.5 text-[#5B6478] text-xs leading-snug">
							{t("practice.practiceYourEnglish")}
						</p>
					</div>
				</div>
				<ChevronRight
					strokeWidth={2}
					className="size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:hidden rtl:rotate-180"
				/>
			</button>
		</div>
	);
}
