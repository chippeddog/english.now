import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import RecentSessions from "@/components/dashboard/home/recent-sessions";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import DailyPracticeTime from "@/components/profile/practice-time";
import { SettingsIcon, SparklesIcon } from "@/components/ui/icons";
import { useCapabilities } from "@/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/profile")({
	component: RouteComponent,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.profile),
			},
		],
	}),
});

function getInitials(name?: string | null) {
	return (name ?? "?")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

function RouteComponent() {
	const trpc = useTRPC();
	const { t } = useTranslation("app");
	const { session } = Route.useRouteContext();
	const capabilities = useCapabilities();
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();

	const { data: profile, isLoading: isProfileLoading } = useQuery(
		trpc.profile.get.queryOptions(),
	);

	const timezone =
		profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

	const { data: practiceTimeData, isLoading: isPracticeTimeLoading } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);

	const user = session?.user;
	const isPro = profile?.subscription.isPro ?? false;
	const dailyGoal = profile?.dailyGoal ?? 5;

	return (
		<div className="container relative z-10 mx-auto max-w-2xl px-4 pt-4 pb-16 md:pt-6">
			<header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex min-w-0 items-center gap-4">
					{user?.image ? (
						<img
							src={user.image}
							alt={user.name || t("profile.title")}
							className="size-15 shrink-0 rounded-full object-cover ring-1 ring-[rgba(23,32,51,0.08)] sm:size-16"
						/>
					) : (
						<div
							aria-hidden="true"
							className="flex size-15 shrink-0 select-none items-center justify-center rounded-full bg-[#172033] font-semibold text-lg text-white sm:size-16"
						>
							{getInitials(user?.name)}
						</div>
					)}

					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2.5">
							<h1 className="font-geist-serif text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em]">
								{user?.name || "Learner"}
							</h1>
							{!isProfileLoading ? (
								<span
									className={cn(
										"inline-flex h-6 shrink-0 items-center rounded-md px-2 font-semibold text-xs",
										isPro
											? "bg-[#EEF7FF] text-[#0062CC]"
											: "bg-[#F5F7FA] text-[#5B6478]",
									)}
								>
									{isPro ? t("profile.plan.pro") : t("profile.plan.free")}
								</span>
							) : null}
						</div>

						<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#5B6478] text-sm">
							{user?.email ? (
								<span className="truncate">{user.email}</span>
							) : null}
						</div>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{capabilities.billing && !isProfileLoading && !isPro ? (
						<button
							type="button"
							onClick={openUpgradeDialog}
							className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#EEF7FF] px-3.5 font-medium text-[#0062CC] text-sm outline-none transition-colors hover:bg-[#E1F1FF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
						>
							<SparklesIcon className="size-4" />
							<span>{t("nav.upgrade")}</span>
						</button>
					) : null}
					<Link
						to="/settings"
						className="inline-flex h-9 items-center gap-2 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3.5 font-medium text-[#172033] text-sm shadow-[0_1px_2px_rgba(23,32,51,0.04)] outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<SettingsIcon className="size-4 text-[#5B6478]" />
						<span>{t("profile.settings")}</span>
					</Link>
				</div>
			</header>

			<div className="flex flex-col gap-4">
				<DailyPracticeTime
					practiceData={practiceTimeData ?? []}
					dailyGoal={dailyGoal}
					timezone={timezone}
					isLoading={isPracticeTimeLoading}
					showSummary
				/>
				<RecentSessions limit={8} showFilters />
			</div>
		</div>
	);
}
