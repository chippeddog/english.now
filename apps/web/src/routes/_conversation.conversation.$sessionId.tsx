import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import PracticeView from "@/components/conversation/practice-view";
import { ConversationReviewScreen } from "@/components/conversation/review/conversation-review-screen";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, LoaderIcon } from "@/components/ui/icons";
import { useTRPC } from "@/utils/trpc";

/** What a finished session's report shows. */
type ReportSearch = { view?: "feedback"; item?: string };

export const Route = createFileRoute("/_conversation/conversation/$sessionId")({
	validateSearch: ({ view, item }: Record<string, unknown>): ReportSearch => ({
		...(view === "feedback" && { view }),
		...(typeof item === "string" && { item }),
	}),
	component: ConversationPage,
});

function ConversationPage() {
	const { sessionId } = Route.useParams();
	const { view, item } = Route.useSearch();
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const session = useQuery({
		...trpc.conversation.getSession.queryOptions({ sessionId }),
		refetchOnWindowFocus: false,
		gcTime: 0,
		staleTime: 0,
		retry: 1,
	});
	const completed = session.data?.session.status === "completed";
	const review = useQuery({
		...trpc.conversation.getReview.queryOptions({ sessionId }),
		enabled: completed,
		refetchInterval: (query) =>
			query.state.error ||
			["completed", "failed"].includes(query.state.data?.reviewStatus ?? "")
				? false
				: 2000,
		retry: 1,
	});
	const retryReview = useMutation({
		mutationFn: async () => {
			if (review.data?.reviewStatus === "failed") {
				const response = await fetch(
					`${env.VITE_SERVER_URL}/api/conversation/review/retry`,
					{
						method: "POST",
						credentials: "include",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ sessionId }),
					},
				);
				if (!response.ok && response.status !== 409) throw new Error();
			}
			const refreshed = await review.refetch();
			if (refreshed.isError || refreshed.data?.reviewStatus === "failed")
				throw new Error();
		},
		onError: () => toast.error(t("report.retryError")),
	});
	if (session.data?.session.status === "active") {
		return <PracticeView key={sessionId} data={session.data} />;
	}
	// Coming back from practice, the report is still cached and shows at once.
	const finished = review.data ?? (completed ? session.data : undefined);
	if (finished) {
		return (
			<ConversationReviewScreen
				key={sessionId}
				session={finished.session}
				messages={finished.messages}
				feedback={review.data}
				error={review.isError && review.data?.reviewStatus !== "completed"}
				retrying={retryReview.isPending}
				onRetry={() => retryReview.mutate()}
				view={view}
				item={item}
			/>
		);
	}
	return (
		<div className="flex min-h-full flex-col items-center justify-center gap-4 bg-white px-4 text-center text-[#172033]">
			{session.isError || session.data ? (
				<>
					<p role="alert">{t("tutor.loadError")}</p>
					<Button onClick={() => void session.refetch()}>
						{t("tutor.retry")}
					</Button>
					<Link
						to="/practice/tutor"
						className="flex min-h-10 items-center gap-1 text-[#5B6478] text-sm hover:text-[#0062CC]"
					>
						<ChevronLeftIcon className="size-4 rtl:rotate-180" />
						{t("call.backToPractice")}
					</Link>
				</>
			) : (
				<LoaderIcon className="size-6 text-[#0062CC] motion-safe:animate-spin" />
			)}
		</div>
	);
}
