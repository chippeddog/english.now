import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import RouteLoader from "@/components/loader";
import {
	lessonItems,
	type PracticeSearch,
} from "@/components/mistake-bank/lesson";
import { LessonPage, Practice } from "@/components/mistake-bank/practice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/functions/get-user";
import { createTitle } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/mistake-bank/practice")({
	beforeLoad: async () => {
		const session = await getUser();
		if (!session) throw redirect({ to: "/login" });
		return { session };
	},
	validateSearch: (search: Record<string, unknown>): PracticeSearch => {
		if (search.deck === "phrases") return { deck: "phrases" };
		if (typeof search.pattern === "string") return { pattern: search.pattern };
		return search.from === "dashboard" ? { from: "dashboard" } : {};
	},
	head: () => ({ meta: [{ title: createTitle("Mistake bank practice") }] }),
	pendingComponent: RouteLoader,
	component: PracticeRoute,
});

function PracticeRoute() {
	const { t } = useTranslation("app");
	const search = Route.useSearch();
	const { from, deck, pattern } = search;
	const navigate = useNavigate();
	const trpc = useTRPC();
	const bank = useQuery({
		...trpc.mistakeBank.get.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		retry: 1,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
		refetchInterval: ({ state }) =>
			state.data?.processing &&
			!lessonItems(state.data, search).some((item) => item.due)
				? 10000
				: false,
	});

	function close() {
		if (from === "dashboard") {
			void navigate({ to: "/dashboard", replace: true });
		} else {
			void navigate({
				to: "/mistake-bank",
				search: { tab: deck },
				replace: true,
			});
		}
	}

	const data = bank.data;
	// The previous screen can still have a cached copy while the fresh bank loads.
	if (bank.isPending || (bank.isFetching && !bank.isFetchedAfterMount)) {
		return (
			<LessonPage close={close}>
				<div className="grid gap-6" aria-busy>
					<Skeleton className="h-10 w-36" />
					<Skeleton className="h-10 w-5/6" />
					<Skeleton className="my-4 h-16 w-2/3" />
					<Skeleton className="h-32 rounded-2xl" />
					<Skeleton className="h-12 w-44 justify-self-end rounded-xl" />
				</div>
			</LessonPage>
		);
	}
	if (bank.isError || !data) {
		return (
			<LessonPage close={close}>
				<p role="alert" className="mb-5 text-lg">
					{t("bank.error")}
				</p>
				<Button size="lg" onClick={() => void bank.refetch()}>
					{t("bank.retry")}
				</Button>
			</LessonPage>
		);
	}

	const items = lessonItems(data, search);

	if (!items.some((item) => item.due)) {
		return (
			<LessonPage close={close}>
				<h1 className="mb-6 font-geist-serif text-3xl tracking-tight">
					{t(data.processing ? "call.preparingReview" : "bank.noDue")}
				</h1>
				<Button size="lg" onClick={close}>
					{t(
						from === "dashboard"
							? "bank.home"
							: deck
								? "bank.viewDeck"
								: "bank.open",
					)}
				</Button>
			</LessonPage>
		);
	}
	return (
		<Practice key={pattern ?? deck ?? "focus"} items={items} close={close} />
	);
}
