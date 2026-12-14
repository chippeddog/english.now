import { useTranslation } from "@english.now/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ReviewQueue from "@/components/dashboard/home/review-queue";
import TodayProgress from "@/components/dashboard/home/today-progress";
import TutorPractice from "@/components/dashboard/home/tutor-practice";
import TodaysActivities from "@/components/dashboard/todays-activites";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";
import UpgradeSuccessOverlay from "../components/dashboard/upgrade-success-overlay";

export const Route = createFileRoute("/_dashboard/home")({
	validateSearch: (search: Record<string, unknown>): { paddle?: boolean } => ({
		paddle:
			search.paddle === true || search.paddle === "true" ? true : undefined,
	}),
	component: RouteComponent,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.dashboard),
			},
		],
	}),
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

function formatTodayDate(locale: string, timezone: string) {
	return new Intl.DateTimeFormat(locale, {
		weekday: "long",
		month: "long",
		day: "numeric",
		timeZone: timezone,
	}).format(new Date());
}

function RouteComponent() {
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { t, i18n } = useTranslation("app");
	const language = i18n.resolvedLanguage || i18n.language || "en";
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
			<div className="container relative z-10 mx-auto max-w-2xl px-4 pt-4 pb-16 md:pt-6">
				<header className="mb-6">
					<p
						className="mb-1 font-medium text-[#5B6478] text-sm"
						suppressHydrationWarning
					>
						{formatTodayDate(language, timezone)}
					</p>
					<h1
						className="font-geist-serif text-4xl text-[#172033] leading-[1.1] tracking-[-0.03em]"
						suppressHydrationWarning
					>
						{t(getGreetingKey(timezone), { firstName })}
					</h1>
				</header>

				<div className="flex flex-col gap-4">
					<TutorPractice />
					{/* <TodayProgress
						practiceData={practiceTimeData ?? []}
						dailyGoal={dailyGoal}
						timezone={timezone}
						currentStreak={profile?.currentStreak ?? 0}
						longestStreak={profile?.longestStreak ?? 0}
						activityDates={activityDates ?? []}
						isLoading={isPracticeTimeLoading || isActivityDatesLoading}
					/> */}

					<ReviewQueue />
					<TodaysActivities />
				</div>
			</div>
		</>
	);
}
