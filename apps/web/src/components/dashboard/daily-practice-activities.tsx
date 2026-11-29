import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	CheckIcon,
	ChevronRightIcon,
	LoaderIcon,
	LockIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SKILL_TINT } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	getActivityGateState,
	isFreePracticeLimitError,
} from "@/lib/feature-gating";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import PracticeSession, {
	type FlashcardItem,
} from "../vocabulary/practice-session";

type ParagraphPreview = {
	text: string;
	topic: string;
	cefrLevel: "A1" | "A2" | "B1" | "B2" | "C1";
	wordCount: number;
	focusAreas: string[];
	tips: string;
};

type ConversationActivity = {
	id: string;
	emoji: string;
	title: string;
	description: string;
	duration: number;
	type: "conversation";
	typeLabel: string;
	startedAt: string | null;
	completedAt: string | null;
	sessionId: string | null;
	payload: {
		scenario: string;
		scenarioName: string;
		scenarioDescription: string;
		aiRole?: string;
		userRole?: string | null;
		goals?: string[];
		mode?: "general-conversation" | "roleplay" | "mini-class";
		scenarioType?: "topic" | "roleplay";
	};
};

type PronunciationActivity = {
	id: string;
	emoji: string;
	title: string;
	description: string;
	duration: number;
	type: "pronunciation";
	typeLabel: string;
	startedAt: string | null;
	completedAt: string | null;
	sessionId: string | null;
	payload: {
		paragraph: ParagraphPreview;
	};
};

type VocabularyActivity = {
	id: string;
	emoji: string;
	title: string;
	description: string;
	duration: number;
	type: "vocabulary";
	typeLabel: string;
	startedAt: string | null;
	completedAt: string | null;
	sessionId: string | null;
	payload: {
		cards: FlashcardItem[];
		focus: Array<"words" | "phrases">;
	};
};

type DailyPracticeActivity =
	| ConversationActivity
	| PronunciationActivity
	| VocabularyActivity;

const SKELETON_KEYS = ["row-1", "row-2", "row-3", "row-4", "row-5"] as const;

const ROW_DIVIDER = "divide-y divide-[rgba(23,32,51,0.06)]";

function ActivityRowSkeleton() {
	return (
		<div className="flex items-center gap-3 px-4 py-3">
			<Skeleton className="size-10 rounded-[10px]" />
			<div className="flex-1 space-y-1.5">
				<Skeleton className="h-3.5 w-1/2 rounded" />
				<Skeleton className="h-3 w-1/4 rounded" />
			</div>
			<Skeleton className="size-7 rounded-full" />
		</div>
	);
}

export default function DailyPracticeActivities({
	variant,
}: {
	variant: "home" | "practice";
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [startingId, setStartingId] = useState<string | null>(null);
	const [vocabularyActivity, setVocabularyActivity] =
		useState<VocabularyActivity | null>(null);
	const [vocabularySessionKey, setVocabularySessionKey] = useState(0);
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();

	const queryOptions =
		variant === "home"
			? trpc.practice.getHomeTodayPlan.queryOptions()
			: trpc.practice.getTodayPlan.queryOptions();

	const { data, isLoading } = useQuery({
		...queryOptions,
		refetchInterval: (query) => {
			const status = (query.state.data as { status?: string } | undefined)
				?.status;

			return status === "missing" ||
				status === "queued" ||
				status === "generating"
				? 3000
				: false;
		},
	});

	const ensurePlan = useMutation(
		trpc.practice.ensureTodayPlan.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getTodayPlan.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getHomeTodayPlan.queryKey(),
				});
			},
		}),
	);

	const startActivity = useMutation(
		trpc.practice.startActivity.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getTodayPlan.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getHomeTodayPlan.queryKey(),
				});
			},
		}),
	);

	const markDone = useMutation(
		trpc.practice.markActivityDone.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getTodayPlan.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getHomeTodayPlan.queryKey(),
				});
			},
		}),
	);

	const startPronunciation = useMutation(
		trpc.pronunciation.startSession.mutationOptions({}),
	);
	const startConversation = useMutation(
		trpc.conversation.start.mutationOptions({}),
	);

	useEffect(() => {
		if (
			(data?.status === "missing" || data?.status === "failed") &&
			!ensurePlan.isPending &&
			!ensurePlan.isSuccess
		) {
			ensurePlan.mutate();
		}
	}, [data?.status, ensurePlan.isPending, ensurePlan.isSuccess]);

	const activities = (data?.activities ?? []) as DailyPracticeActivity[];
	const access = data?.access ?? null;
	const completedCount = activities.filter(
		(activity) => activity.completedAt !== null,
	).length;
	const totalMinutes = activities.reduce(
		(sum, activity) => sum + activity.duration,
		0,
	);
	const isPreparingPlan =
		!isLoading &&
		(ensurePlan.isPending ||
			data?.status === "missing" ||
			data?.status === "queued" ||
			data?.status === "generating");

	async function handleStart(activity: DailyPracticeActivity) {
		if (activity.completedAt || startingId) return;

		if (activity.type === "conversation" || activity.type === "pronunciation") {
			const gateState = getActivityGateState(access, activity);

			if (gateState === "locked") {
				openUpgradeDialog();
				return;
			}
		}

		setStartingId(activity.id);

		try {
			if (activity.type === "conversation") {
				if (activity.sessionId) {
					navigate({
						to: "/conversation/$sessionId",
						params: { sessionId: activity.sessionId },
					});

					return;
				}

				const result = await startConversation.mutateAsync({
					activityId: activity.id,
				});

				navigate({
					to: "/conversation/$sessionId",
					params: { sessionId: result.sessionId },
				});

				return;
			}

			if (activity.type === "pronunciation") {
				if (activity.sessionId) {
					navigate({
						to: "/pronunciation/$sessionId",
						params: { sessionId: activity.sessionId },
					});

					return;
				}

				const result = await startPronunciation.mutateAsync({
					activityId: activity.id,
				});

				navigate({
					to: "/pronunciation/$sessionId",
					params: { sessionId: result.sessionId },
				});

				return;
			}

			if (!activity.startedAt && !activity.sessionId) {
				await startActivity.mutateAsync({
					activityId: activity.id,
					sessionId: `vocabulary:${activity.id}`,
				});
			}

			setVocabularySessionKey((key) => key + 1);
			setVocabularyActivity(activity);
		} catch (error) {
			if (isFreePracticeLimitError(error)) {
				openUpgradeDialog();
				return;
			}

			throw error;
		} finally {
			setStartingId(null);
		}
	}

	function handleVocabularyComplete() {
		if (!vocabularyActivity || vocabularyActivity.completedAt) return;

		markDone.mutate({
			activityId: vocabularyActivity.id,
			sessionId: `vocabulary:${vocabularyActivity.id}`,
		});
	}

	const emptyMessage =
		data?.status === "failed"
			? data.error || t("home.plan.failed")
			: t("home.plan.preparing");

	return (
		<>
			<section className="overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
				<div className="px-4 pt-4 pb-3">
					<div className="flex items-center justify-between gap-3">
						<h2 className="font-semibold text-[#172033] text-[15px]">
							{t("home.plan.title")}
						</h2>
						{activities.length > 0 ? (
							<p className="text-[#5B6478] text-xs tabular-nums">
								{t("home.plan.progress", {
									done: completedCount,
									total: activities.length,
								})}
								<span className="mx-1.5" aria-hidden="true" />
								{t("home.plan.minutes", { count: totalMinutes })}
							</p>
						) : null}
					</div>
					{activities.length > 0 ? (
						<ol
							className="mt-3 flex gap-1"
							aria-label={t("home.plan.progress", {
								done: completedCount,
								total: activities.length,
							})}
						>
							{activities.map((activity) => (
								<li
									key={activity.id}
									className={cn(
										"h-1.5 flex-1 rounded-full",
										activity.completedAt ? "bg-[#3479D7]" : "bg-[#EEF1F5]",
									)}
								/>
							))}
						</ol>
					) : null}
				</div>

				{isLoading && activities.length === 0 ? (
					<div
						className={cn("border-[rgba(23,32,51,0.08)] border-t", ROW_DIVIDER)}
					>
						{SKELETON_KEYS.map((key) => (
							<ActivityRowSkeleton key={key} />
						))}
					</div>
				) : isPreparingPlan && activities.length === 0 ? (
					<div className="relative border-[rgba(23,32,51,0.08)] border-t">
						<div className={cn("opacity-60", ROW_DIVIDER)} aria-hidden="true">
							{SKELETON_KEYS.map((key) => (
								<ActivityRowSkeleton key={key} />
							))}
						</div>
						<div className="absolute inset-0 flex items-center justify-center">
							<p className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-medium text-[#172033] text-sm shadow-[0_0_0_1px_rgba(23,32,51,0.08),0_8px_20px_-8px_rgba(23,32,51,0.18)]">
								<LoaderIcon className="size-4 animate-spin text-[#3479D7]" />
								{t("home.plan.preparing")}
							</p>
						</div>
					</div>
				) : activities.length === 0 ? (
					<div className="border-[rgba(23,32,51,0.08)] border-t px-4 py-8">
						<p className="text-[#5B6478] text-sm">{emptyMessage}</p>
						<Button
							type="button"
							variant="outline"
							className="mt-3 h-9 rounded-[10px] border-[rgba(23,32,51,0.14)] shadow-none"
							disabled={ensurePlan.isPending}
							onClick={() => ensurePlan.mutate()}
						>
							{ensurePlan.isPending
								? t("home.plan.retrying")
								: t("home.plan.retry")}
						</Button>
					</div>
				) : (
					<ul
						className={cn("border-[rgba(23,32,51,0.08)] border-t", ROW_DIVIDER)}
					>
						{activities.map((activity) => {
							const isCompleted = activity.completedAt !== null;
							const isStarted =
								!isCompleted &&
								(activity.startedAt !== null || activity.sessionId !== null);
							const isStarting = startingId === activity.id;
							const gateState =
								activity.type === "conversation" ||
								activity.type === "pronunciation"
									? getActivityGateState(access, activity)
									: "available";
							const isLocked = gateState === "locked";

							return (
								<li key={activity.id}>
									<button
										type="button"
										disabled={isCompleted || isStarting}
										onClick={() => handleStart(activity)}
										className={cn(
											"group flex w-full items-center gap-3 px-4 py-3 text-left outline-none transition-colors focus-visible:bg-[#F5F7FA]",
											isCompleted
												? "cursor-default"
												: "cursor-pointer hover:bg-[#F5F7FA]",
											isStarting && "opacity-70",
										)}
									>
										<span
											className={cn(
												"flex size-10 shrink-0 items-center justify-center rounded-[10px] text-xl",
												SKILL_TINT[activity.type],
												isCompleted && "opacity-50 grayscale",
											)}
											aria-hidden="true"
										>
											{activity.emoji}
										</span>
										<span className="min-w-0 flex-1">
											<span
												className={cn(
													"block truncate font-medium text-sm",
													isCompleted ? "text-[#5B6478]" : "text-[#172033]",
												)}
											>
												{activity.title}
											</span>
											<span className="mt-0.5 flex items-center gap-3 text-[#5B6478] text-xs">
												<span>{activity.typeLabel}</span>
												<span>
													{t("home.plan.minutes", {
														count: activity.duration,
													})}
												</span>
											</span>
										</span>

										{isStarting ? (
											<LoaderIcon className="size-4 animate-spin text-[#5B6478]" />
										) : isCompleted ? (
											<span className="flex size-7 items-center justify-center rounded-full bg-[#3479D7] text-white">
												<CheckIcon className="size-3.5" strokeWidth={3} />
												<span className="sr-only">{t("home.plan.done")}</span>
											</span>
										) : isLocked ? (
											<span className="flex items-center gap-1.5 rounded-md bg-[#F5F7FA] px-2 py-1 font-medium text-[#5B6478] text-xs">
												<LockIcon className="size-3" />
												{t("home.plan.pro")}
											</span>
										) : isStarted || gateState === "resume" ? (
											<span className="rounded-md bg-[#EAF2FF] px-2 py-1 font-medium text-[#2458D3] text-xs">
												{t("home.plan.resume")}
											</span>
										) : (
											<span className="flex items-center gap-1 font-medium text-[#5B6478] text-xs group-hover:text-[#172033]">
												<span className="hidden sm:inline">
													{t("home.plan.start")}
												</span>
												<ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
											</span>
										)}
									</button>
								</li>
							);
						})}
					</ul>
				)}
			</section>

			{vocabularyActivity && (
				<PracticeSession
					key={vocabularySessionKey}
					cards={vocabularyActivity.payload.cards}
					onClose={() => setVocabularyActivity(null)}
					onRestart={() => {
						setVocabularyActivity(null);
						requestAnimationFrame(() => {
							setVocabularySessionKey((key) => key + 1);
							setVocabularyActivity(vocabularyActivity);
						});
					}}
					onComplete={handleVocabularyComplete}
				/>
			)}
		</>
	);
}
