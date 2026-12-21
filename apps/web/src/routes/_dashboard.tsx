import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { AppMobileNav, AppSidebar } from "@/components/app/sidebar";
import RouteLoader from "@/components/loader";
import { getProfile } from "@/functions/get-profile";
import { getUser } from "@/functions/get-user";
import { dashboardHead } from "@/utils/title";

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

		return { session, initialProfile: profile };
	},
	head: dashboardHead,
	component: DashboardLayout,
	pendingComponent: DashboardPending,
});

function DashboardPending() {
	return <RouteLoader />;
}

function DashboardLayout() {
	// The browser has its own query cache on a direct page load. Seed it before
	// the children render so the saved tutor and settings match the server.
	const { trpc, initialProfile } = Route.useRouteContext();
	useQuery({ ...trpc.profile.get.queryOptions(), initialData: initialProfile });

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
		<div className="flex min-h-dvh w-full">
			<AppSidebar />
			<main className="relative flex min-h-dvh min-w-0 flex-1 flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pt-8 lg:pb-0">
				<AppMobileNav />
				<Outlet />
			</main>
		</div>
	);
}
