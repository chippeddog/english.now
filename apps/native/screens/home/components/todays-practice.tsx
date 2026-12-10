import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { openOnWeb } from "@/lib/open-on-web";
import { useNativeBillingAvailable } from "@/lib/revenuecat";
import { COLORS, SKILL_TINT, useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/lib/trpc";

type ActivityType = "conversation" | "pronunciation" | "vocabulary";

type PracticeActivity = {
	id: string;
	emoji: string;
	title: string;
	duration: number;
	type: ActivityType;
	typeLabel: string;
	startedAt: string | null;
	completedAt: string | null;
	sessionId: string | null;
};

type FeatureAccess = { hasAccess: boolean; latestResourceId: string | null };

type PracticeAccess = {
	isPro: boolean;
	conversation: FeatureAccess;
	pronunciation: FeatureAccess;
};

type GateState = "available" | "resume" | "locked";

const SKELETON_KEYS = ["s1", "s2", "s3", "s4"] as const;
const PREPARING_STATUSES = new Set(["missing", "queued", "generating"]);

function getGateState(
	access: PracticeAccess | null,
	activity: PracticeActivity,
): GateState {
	if (activity.type === "vocabulary") return "available";
	const featureAccess = access?.[activity.type];
	if (!access || access.isPro || featureAccess?.hasAccess) return "available";
	if (
		activity.sessionId &&
		activity.sessionId === featureAccess?.latestResourceId
	) {
		return "resume";
	}
	return "locked";
}

function isFreeLimitError(error: unknown) {
	return (
		error instanceof Error &&
		(error.message.includes("FREE_WEEKLY_PRACTICE_LIMIT_REACHED") ||
			error.message.includes("FREE_DAILY_LIMIT_REACHED"))
	);
}

function invalidatePlans() {
	queryClient.invalidateQueries({
		queryKey: trpc.practice.getHomeTodayPlan.queryKey(),
	});
	queryClient.invalidateQueries({
		queryKey: trpc.practice.getTodayPlan.queryKey(),
	});
}

export function TodaysPractice() {
	const router = useRouter();
	const billingAvailable = useNativeBillingAvailable();
	const [startingId, setStartingId] = useState<string | null>(null);

	function showUpgradeMessage() {
		if (billingAvailable) {
			router.push("/upgrade");
			return;
		}
		showMessage(
			"Free practice limit reached",
			"You’ve used your free practice for now.",
		);
	}

	const { data, isLoading } = useQuery({
		...trpc.practice.getHomeTodayPlan.queryOptions(),
		refetchInterval: (query) =>
			PREPARING_STATUSES.has(query.state.data?.status ?? "") ? 3000 : false,
	});

	const ensurePlan = useMutation(
		trpc.practice.ensureTodayPlan.mutationOptions({
			onSuccess: invalidatePlans,
		}),
	);
	const startActivity = useMutation(
		trpc.practice.startActivity.mutationOptions({ onSuccess: invalidatePlans }),
	);
	const startPronunciation = useMutation(
		trpc.pronunciation.startSession.mutationOptions({}),
	);
	const startConversation = useMutation(
		trpc.conversation.start.mutationOptions({}),
	);

	const status: string | undefined = data?.status;
	const {
		mutate: ensure,
		isPending: isEnsuring,
		isSuccess: hasEnsured,
	} = ensurePlan;

	useEffect(() => {
		if (
			(status === "missing" || status === "failed") &&
			!isEnsuring &&
			!hasEnsured
		) {
			ensure();
		}
	}, [status, isEnsuring, hasEnsured, ensure]);

	const activities = (data?.activities ?? []) as PracticeActivity[];
	const access = (data?.access ?? null) as PracticeAccess | null;
	const completedCount = activities.filter((a) => a.completedAt).length;
	const isPreparing =
		!isLoading && (isEnsuring || PREPARING_STATUSES.has(status ?? ""));

	async function handleStart(activity: PracticeActivity) {
		if (activity.completedAt || startingId) return;

		if (getGateState(access, activity) === "locked") {
			showUpgradeMessage();
			return;
		}

		setStartingId(activity.id);
		try {
			if (activity.type === "conversation") {
				const sessionId =
					activity.sessionId ??
					(await startConversation.mutateAsync({ activityId: activity.id }))
						.sessionId;
				invalidatePlans();
				await openOnWeb(`/conversation/${sessionId}`);
				return;
			}

			if (activity.type === "pronunciation") {
				const sessionId =
					activity.sessionId ??
					(await startPronunciation.mutateAsync({ activityId: activity.id }))
						.sessionId;
				invalidatePlans();
				await openOnWeb(`/pronunciation/${sessionId}`);
				return;
			}

			if (!activity.startedAt && !activity.sessionId) {
				await startActivity.mutateAsync({
					activityId: activity.id,
					sessionId: `vocabulary:${activity.id}`,
				});
			}
			await openOnWeb("/practice");
		} catch (error) {
			if (isFreeLimitError(error)) {
				showUpgradeMessage();
				return;
			}
			showMessage(
				"Couldn't start activity",
				error instanceof Error ? error.message : "Please try again.",
			);
		} finally {
			setStartingId(null);
		}
	}

	const totalMinutes = activities.reduce(
		(sum, activity) => sum + activity.duration,
		0,
	);

	const skeletonRows = SKELETON_KEYS.map((key) => (
		<View key={key} className="flex-row items-center gap-3 px-4 py-3">
			<Skeleton className="size-10 rounded-[10px]" />
			<View className="flex-1 gap-1.5">
				<Skeleton className="h-3.5 w-1/2" />
				<Skeleton className="h-3 w-1/4" />
			</View>
		</View>
	));

	return (
		<Panel>
			<PanelHeader
				title="Today's plan"
				right={
					activities.length > 0 ? (
						<View className="flex-row gap-3">
							<Text className="text-ink-muted text-xs">
								{completedCount} of {activities.length} done
							</Text>
							<Text className="text-ink-muted text-xs">{totalMinutes} min</Text>
						</View>
					) : undefined
				}
			/>
			{activities.length > 0 ? (
				<View className="-mt-1 mb-3 flex-row gap-1 px-4">
					{activities.map((activity) => (
						<View
							key={activity.id}
							className={`h-1.5 flex-1 rounded-full ${activity.completedAt ? "bg-[#3479D7]" : "bg-track"}`}
						/>
					))}
				</View>
			) : null}

			<View className="border-line border-t">
				{isLoading && activities.length === 0 ? (
					skeletonRows
				) : isPreparing && activities.length === 0 ? (
					<View>
						<View className="opacity-50">{skeletonRows}</View>
						<View className="absolute inset-0 items-center justify-center">
							<View className="flex-row items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5">
								<ActivityIndicator size="small" color={COLORS.blue} />
								<Text className="font-medium text-ink text-sm">
									Preparing today's plan
								</Text>
							</View>
						</View>
					</View>
				) : activities.length === 0 ? (
					<View className="px-4 py-6">
						<Text className="text-ink-muted text-sm">
							{status === "failed"
								? data?.error || "Today's plan couldn't be prepared."
								: "We're preparing today's plan for you."}
						</Text>
						<Pressable
							onPress={() => ensure()}
							disabled={isEnsuring}
							accessibilityRole="button"
							className="mt-3 self-start rounded-[10px] border border-line-strong bg-surface px-4 py-2 active:opacity-70"
						>
							<Text className="font-medium text-ink text-sm">
								{isEnsuring ? "Preparing…" : "Try again"}
							</Text>
						</Pressable>
					</View>
				) : (
					activities.map((activity, index) => (
						<ActivityRow
							key={activity.id}
							activity={activity}
							gateState={getGateState(access, activity)}
							isStarting={startingId === activity.id}
							isLast={index === activities.length - 1}
							onPress={() => handleStart(activity)}
						/>
					))
				)}
			</View>
		</Panel>
	);
}

function ActivityRow({
	activity,
	gateState,
	isStarting,
	isLast,
	onPress,
}: {
	activity: PracticeActivity;
	gateState: GateState;
	isStarting: boolean;
	isLast: boolean;
	onPress: () => void;
}) {
	const colors = useThemeColors();
	const isCompleted = activity.completedAt !== null;
	const isStarted =
		!isCompleted &&
		(activity.startedAt !== null || activity.sessionId !== null);
	const isLocked = gateState === "locked";

	return (
		<Pressable
			onPress={onPress}
			disabled={isCompleted || isStarting}
			accessibilityRole="button"
			accessibilityLabel={`${activity.title}, ${activity.typeLabel}, ${activity.duration} minutes${isCompleted ? ", done" : ""}`}
			className={`flex-row items-center gap-3 px-4 py-3 active:bg-subtle ${isLast ? "" : "border-line border-b"} ${isStarting ? "opacity-70" : ""}`}
		>
			<View
				className="size-10 items-center justify-center rounded-[10px]"
				style={{
					backgroundColor: SKILL_TINT[activity.type],
					opacity: isCompleted ? 0.5 : 1,
				}}
			>
				<Text className="text-xl">{activity.emoji}</Text>
			</View>
			<View className="min-w-0 flex-1">
				<Text
					className={`font-medium text-[15px] ${isCompleted ? "text-ink-muted" : "text-ink"}`}
					numberOfLines={1}
				>
					{activity.title}
				</Text>
				<View className="mt-0.5 flex-row gap-3">
					<Text className="text-ink-muted text-xs">{activity.typeLabel}</Text>
					<Text className="text-ink-muted text-xs">
						{activity.duration} min
					</Text>
				</View>
			</View>

			{isStarting ? (
				<ActivityIndicator size="small" color={colors.inkMuted} />
			) : isCompleted ? (
				<View className="size-7 items-center justify-center rounded-full bg-[#3479D7]">
					<Ionicons name="checkmark" size={15} color="#fff" />
				</View>
			) : isLocked ? (
				<View className="flex-row items-center gap-1 rounded-md bg-subtle px-2 py-1">
					<Ionicons name="lock-closed" size={11} color={colors.inkMuted} />
					<Text className="font-medium text-ink-muted text-xs">Pro</Text>
				</View>
			) : isStarted || gateState === "resume" ? (
				<View className="rounded-md bg-accent-soft px-2 py-1">
					<Text className="font-medium text-accent text-xs">Resume</Text>
				</View>
			) : (
				<Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
			)}
		</Pressable>
	);
}
