import { useMutation } from "@tanstack/react-query";
import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AppMobileNav, AppSidebar } from "@/components/app/sidebar";
import RouteLoader from "@/components/loader";
import { getProfile } from "@/functions/get-profile";
import { getUser } from "@/functions/get-user";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard")({
	beforeLoad: async ({ context }) => {
		const session = await getUser();
		if (!session) {
			throw redirect({ to: "/login" });
		}

		const profile = await getProfile();
		if (!profile?.isOnboardingCompleted) {
			throw redirect({ to: "/onboarding" });
		}

		context.queryClient.setQueryData(
			context.trpc.profile.get.queryOptions().queryKey,
			profile,
		);

		return { session };
	},
	component: DashboardLayout,
	pendingComponent: DashboardPending,
});

function DashboardPending() {
	return <RouteLoader />;
}

function DashboardLayout() {
	const trpc = useTRPC();
	const ensureTodayPlan = useMutation(
		trpc.practice.ensureTodayPlan.mutationOptions({}),
	);

	useEffect(() => {
		if (!ensureTodayPlan.isPending && !ensureTodayPlan.isSuccess) {
			ensureTodayPlan.mutate();
		}
	}, [ensureTodayPlan.isPending, ensureTodayPlan.isSuccess]);

	// const matches = useMatches();
	// const isSettingsPage = matches.some(
	// 	(match) => match.pathname === "/settings",
	// );
	// Check if we're transitioning to a different layout (like conversation)
	const isTransitioningAway = useRouterState({
		select: (s) => {
			const targetPath = s.resolvedLocation?.pathname;
			const isLeavingDashboard = targetPath?.startsWith("/conversation");
			return s.isLoading && isLeavingDashboard;
		},
	});

	if (isTransitioningAway) {
		return <RouteLoader />;
	}

	return (
		<div className="flex min-h-dvh w-full bg-neutral-50 dark:bg-neutral-900">
			<AppSidebar />
			<main className="relative flex min-h-dvh min-w-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pt-8 lg:pb-0">
				<AppMobileNav />
				<Outlet />
			</main>
		</div>
	);
}
