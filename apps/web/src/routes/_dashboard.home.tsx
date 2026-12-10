import { useTranslation } from "@english.now/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ContinueLearning from "@/components/dashboard/home/continue-learning";
import PlanUsage from "@/components/dashboard/home/plan-usage";
import RecentSessions from "@/components/dashboard/home/recent-sessions";
import ReviewQueue from "@/components/dashboard/home/review-queue";
import TodayProgress from "@/components/dashboard/home/today-progress";
import DailyPracticeTime from "@/components/dashboard/practice-time";
import TodaysActivities from "@/components/dashboard/todays-activites";
import { useTRPC } from "@/utils/trpc";
import UpgradeSuccessOverlay from "../components/dashboard/upgrade-success-overlay";

export const Route = createFileRoute("/_dashboard/home")({
	validateSearch: (search: Record<string, unknown>): { paddle?: boolean } => ({
		paddle:
			search.paddle === true || search.paddle === "true" ? true : undefined,
	}),
	component: RouteComponent,
});

function getGreetingKey(timezone: string) {
	const hour = Number(
		new Intl.DateTimeFormat("en-US", {
			hour: "numeric",
			hourCycle: "h23",
			timeZone: timezone,
		}).format(new Date()),
	);
	if (hour >= 5 && hour < 12) return "home.greeting.morning";
	if (hour >= 12 && hour < 18) return "home.greeting.afternoon";
	return "home.greeting.evening";
}

function RouteComponent() {
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { t } = useTranslation("app");
	const { session } = Route.useRouteContext();
	const { paddle } = Route.useSearch();
	const [showUpgradeSuccess, setShowUpgradeSuccess] = useState(false);
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const timezone =
		profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
	const { data: activityDates, isLoading: isActivityDatesLoading } = useQuery(
		trpc.profile.getWeeklyActivity.queryOptions({ timezone }),
	);
	const { data: practiceTimeData, isLoading: isPracticeTimeLoading } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);
	const { data: courseData, isLoading: isCourseLoading } = useQuery(
		trpc.content.getCourse.queryOptions(),
	);
	const firstName = session?.user.name?.split(" ")[0] || "Learner";
	const dailyGoal = profile?.dailyGoal ?? 5;

	useEffect(() => {
		if (!paddle) return;

		let canceled = false;
		let timer: number | undefined;
		const deadline = Date.now() + 25_000;
		const checkSubscription = async () => {
			const summary = await queryClient
				.fetchQuery({
					...trpc.profile.getBillingStatus.queryOptions(),
					staleTime: 0,
					retry: false,
				})
				.catch(() => null);
			if (canceled) return;
			if (summary?.isPro && summary.provider === "paddle") {
				setShowUpgradeSuccess(true);
				void queryClient.invalidateQueries();
				timer = window.setTimeout(() => {
					setShowUpgradeSuccess(false);
					void navigate({ to: "/home", replace: true });
				}, 4500);
				return;
			}
			if (Date.now() >= deadline) {
				toast.info(
					"Your purchase is still being verified. Check Billing in Settings shortly.",
				);
				void navigate({ to: "/home", replace: true });
				return;
			}
			timer = window.setTimeout(() => void checkSubscription(), 1500);
		};

		void checkSubscription();
		return () => {
			canceled = true;
			window.clearTimeout(timer);
		};
	}, [navigate, paddle, queryClient, trpc]);

	return (
		<>
			<UpgradeSuccessOverlay
				open={Boolean(paddle) && showUpgradeSuccess}
				onClose={() => {
					setShowUpgradeSuccess(false);
					navigate({ to: "/home", replace: true });
				}}
			/>
			<div className="container relative z-10 mx-auto max-w-5xl px-4 pt-4 pb-16 md:pt-6">
				<header className="mb-6">
					<h1
						className="font-geist-serif text-[#172033] text-[2rem] leading-[1.1] tracking-[-0.03em] md:text-[2.375rem]"
						suppressHydrationWarning
					>
						{t(getGreetingKey(timezone), { firstName })}
					</h1>
				</header>

				<div className="grid gap-4 lg:grid-cols-3">
					<ContinueLearning
						className="lg:col-span-2"
						course={courseData ?? null}
						isLoading={isCourseLoading}
					/>
					<TodayProgress
						practiceData={practiceTimeData ?? []}
						dailyGoal={dailyGoal}
						timezone={timezone}
						currentStreak={profile?.currentStreak ?? 0}
						longestStreak={profile?.longestStreak ?? 0}
						activityDates={activityDates ?? []}
						isLoading={isPracticeTimeLoading || isActivityDatesLoading}
					/>

					<div className="lg:col-span-2">
						<TodaysActivities />
					</div>
					<div className="flex flex-col gap-4">
						<ReviewQueue />
						<PlanUsage />
					</div>

					<DailyPracticeTime
						className="lg:col-span-2"
						practiceData={practiceTimeData ?? []}
						dailyGoal={dailyGoal}
						timezone={timezone}
						isLoading={isPracticeTimeLoading}
					/>
					<RecentSessions />
				</div>
			</div>
		</>
	);
}
