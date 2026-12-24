import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	redirect,
	useCanGoBack,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import RouteLoader from "@/components/loader";
import {
	lessonItems,
	type PracticeSearch,
} from "@/components/mistake-bank/lesson";
import { LessonPage, Practice } from "@/components/mistake-bank/practice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/functions/get-user";
import { dashboardHead } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/mistake-bank/practice")({
	beforeLoad: async () => {
		const session = await getUser();
		if (!session) throw redirect({ to: "/login" });
		return { session };
	},
	validateSearch: ({
		from,
		deck,
		item,
		session,
	}: Record<string, unknown>): PracticeSearch => ({
		...(from === "dashboard" && { from }),
		...((deck === "phrases" || deck === "sounds") && { deck }),
		...(typeof item === "string" && { item }),
		...(typeof session === "string" && { session }),
	}),
	head: dashboardHead,
	pendingComponent: RouteLoader,
	component: PracticeRoute,
});

const fresh = {
	staleTime: 0,
	gcTime: 0,
	retry: 1,
	refetchOnWindowFocus: false,
	refetchOnReconnect: false,
};

function PracticeRoute() {
	const { t } = useTranslation("app");
	const search = Route.useSearch();
	const { from, deck, item, session } = search;
	const navigate = useNavigate();
	const { history } = useRouter();
	const canGoBack = useCanGoBack();
	const trpc = useTRPC();
	const whole = useQuery({
		...trpc.mistakeBank.get.queryOptions(),
		...fresh,
		enabled: !session,
		refetchInterval: ({ state }) =>
			state.data?.processing &&
			!lessonItems(state.data, search).some((entry) => entry.due)
				? 10000
				: false,
	});
	const talk = useQuery({
		...trpc.mistakeBank.session.queryOptions({ sessionId: session ?? "" }),
		...fresh,
		enabled: Boolean(session),
	});
	const bank = session ? talk : whole;

	function close() {
		if (session) {
			// Back to the same spot in the report, open correction included.
			if (canGoBack) history.back();
			else
				void navigate({
					to: "/conversation/$sessionId",
					params: { sessionId: session },
					replace: true,
				});
		} else if (from === "dashboard") {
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

	if (!items.some((entry) => entry.due)) {
		return (
			<LessonPage close={close}>
				<h1 className="mb-6 font-geist-serif text-3xl tracking-tight">
					{t(
						data.processing && !session ? "call.preparingReview" : "bank.noDue",
					)}
				</h1>
				<Button size="lg" onClick={close}>
					{t(
						session
							? "bank.done"
							: from === "dashboard"
								? "bank.home"
								: deck === "phrases"
									? "bank.viewDeck"
									: "bank.open",
					)}
				</Button>
			</LessonPage>
		);
	}
	return (
		<Practice
			key={item ?? session ?? deck ?? "focus"}
			items={items}
			close={close}
		/>
	);
}
