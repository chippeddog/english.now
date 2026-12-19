import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { LoaderIcon } from "@/components/ui/icons";
import { getUser } from "@/functions/get-user";
import { dashboardHead } from "@/utils/title";

export const Route = createFileRoute("/_conversation")({
	beforeLoad: async () => {
		const session = await getUser();
		if (!session) {
			throw redirect({
				to: "/login",
			});
		}
		return { session };
	},
	head: dashboardHead,
	component: ConversationLayout,
	pendingComponent: ConversationPending,
});

function ConversationPending() {
	return (
		<div className="flex h-dvh w-full items-center justify-center">
			<LoaderIcon className="size-5 animate-spin text-muted-foreground" />
		</div>
	);
}

function ConversationLayout() {
	return (
		<div className="flex h-dvh w-full bg-neutral-50 dark:bg-neutral-900">
			<main className="relative flex h-full w-full flex-1 flex-col overflow-auto">
				<Outlet />
			</main>
		</div>
	);
}
