import { useTranslation } from "@english.now/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Target } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ContinueLearning from "@/components/dashboard/home/continue-learning";
import PlanUsage from "@/components/dashboard/home/plan-usage";
import RecentSessions from "@/components/dashboard/home/recent-sessions";
import ReviewQueue from "@/components/dashboard/home/review-queue";
import { CefrBadge } from "@/components/dashboard/home/shared";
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
	const { t, i18n } = useTranslation("app");
	const { session } = Route.useRouteContext();
	const { paddle } = Route.useSearch();
	const [showUpgradeSuccess, setShowUpgradeSuccess] = useState(Boolean(paddle));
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
	const level = courseData?.level ?? profile?.level ?? null;
	const language = i18n.resolvedLanguage || i18n.language || "en";
	const todayLabel = useMemo(
		() =>
			new Intl.DateTimeFormat(language, {
				weekday: "long",
				month: "long",
				day: "numeric",
				timeZone: timezone,
			}).format(new Date()),
		[language, timezone],
	);

	useEffect(() => {
		setShowUpgradeSuccess(Boolean(paddle));
	}, [paddle]);

	useEffect(() => {
		if (!paddle) return;

		void queryClient.invalidateQueries({
			queryKey: trpc.profile.get.queryKey(),
		});
		void queryClient.invalidateQueries({
			queryKey: trpc.profile.getSubscription.queryKey(),
		});

		const timeoutId = window.setTimeout(() => {
			setShowUpgradeSuccess(false);
			navigate({ to: "/home", replace: true });
		}, 4500);

		return () => window.clearTimeout(timeoutId);
	}, [navigate, paddle, queryClient, trpc]);

	return (
		<>
			<UpgradeSuccessOverlay
				open={showUpgradeSuccess}
				onClose={() => {
					setShowUpgradeSuccess(false);
					navigate({ to: "/home", replace: true });
				}}
			/>
			<div className="container relative z-10 mx-auto max-w-5xl px-4 pt-4 pb-16 md:pt-6">
				<header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
					<div>
						<p
							className="text-[#5B6478] text-sm first-letter:uppercase"
							suppressHydrationWarning
						>
							{todayLabel}
						</p>
						<h1
							className="mt-1 font-geist-serif text-[#172033] text-[2rem] leading-[1.1] tracking-[-0.03em] md:text-[2.375rem]"
							suppressHydrationWarning
						>
							{t(getGreetingKey(timezone), { firstName })}
						</h1>
					</div>
					<div className="flex items-center gap-2">
						{level ? <CefrBadge level={level} /> : null}
						<Link
							to="/settings"
							className="inline-flex h-6 items-center gap-1.5 rounded-md bg-white px-2 font-medium text-[#172033] text-xs shadow-[0_0_0_1px_rgba(23,32,51,0.08)] outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#007AFF]/40 focus-visible:ring-[3px]"
						>
							<Target className="size-3.5 text-[#3479D7]" />
							{t("home.dailyGoal", { count: dailyGoal })}
						</Link>
					</div>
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
