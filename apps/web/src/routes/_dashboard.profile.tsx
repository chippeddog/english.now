import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PanelGroup } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { ProfileIdentity } from "@/components/profile/identity";
import DailyPracticeTime from "@/components/profile/practice-time";
import RecentSessions from "@/components/profile/recent-sessions";
import { Button } from "@/components/ui/button";
import { SettingsIcon, SparklesIcon } from "@/components/ui/icons";
import { useCapabilities } from "@/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/profile")({
	component: RouteComponent,
});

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

	const practice = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);

	const user = session.user;
	const isPro = profile?.subscription.isPro ?? false;

	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-7 px-4 pt-4 pb-12 text-[#172033] md:gap-8 md:pt-6">
			<header className="flex items-center justify-between gap-3">
				<h1 className="font-geist-serif text-3xl leading-[1.1] tracking-[-0.03em] sm:text-4xl">
					{t("profile.title")}
				</h1>
				<Button variant="outline" size="icon" className="rounded-xl" asChild>
					<Link to="/settings">
						<SettingsIcon className="size-5" />
					</Link>
				</Button>
			</header>

			<PanelGroup>
				<ProfileIdentity
					user={user}
					detail={user.email}
					badge={
						capabilities.billing &&
						!isProfileLoading && (
							<span
								className={cn(
									"rounded-md px-1.5 py-0.5 font-medium text-xs",
									isPro
										? "bg-[#EEF7FF] text-[#0062CC]"
										: "bg-[#F5F7FA] text-[#5B6478]",
								)}
							>
								{isPro ? t("profile.plan.pro") : t("profile.plan.free")}
							</span>
						)
					}
					action={
						capabilities.billing &&
						!isProfileLoading &&
						!isPro && (
							<Button
								type="button"
								variant="ghost"
								onClick={openUpgradeDialog}
								className="cursor-pointer rounded-[10px] bg-[#EEF7FF] text-[#0062CC] hover:bg-[#E1F1FF] hover:text-[#0062CC] max-sm:w-full"
							>
								<SparklesIcon className="size-4" />
								{t("nav.upgrade")}
							</Button>
						)
					}
				/>
			</PanelGroup>

			<DailyPracticeTime
				practiceData={practice.data}
				dailyGoal={profile?.dailyGoal ?? 5}
				timezone={timezone}
				isLoading={practice.isLoading}
				onRetry={() => practice.refetch()}
			/>
			<RecentSessions limit={8} showFilters />
		</div>
	);
}
