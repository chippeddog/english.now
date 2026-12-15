import { useTranslation } from "@english.now/i18n";
import {
	useInfiniteQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Loader } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	formatSessionTitle,
	type SessionFilter,
	SessionFilterTabs,
	SessionListEmpty,
	SessionListRow,
	SessionListSkeleton,
	type SessionType,
} from "@/components/dashboard/home/recent-sessions";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import DeleteSessionDialog, {
	type DeleteSessionTarget,
} from "@/components/practice/delete-session-dialog";
import { cn } from "@/lib/utils";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

const VALID_SESSION_TYPES: readonly SessionType[] = [
	"conversation",
	"pronunciation",
	"grammar",
];

export const Route = createFileRoute("/_dashboard/sessions")({
	validateSearch: (search: Record<string, unknown>): { type?: SessionType } => {
		const type = search.type;
		if (
			typeof type === "string" &&
			VALID_SESSION_TYPES.includes(type as SessionType)
		) {
			return { type: type as SessionType };
		}
		return {};
	},
	component: SessionsPage,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.sessions),
			},
		],
	}),
});

function SessionsPage() {
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { t } = useTranslation("app");
	const { type } = Route.useSearch();
	const filter: SessionFilter = type ?? "all";
	const [deleteTarget, setDeleteTarget] = useState<DeleteSessionTarget | null>(
		null,
	);

	const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
		useInfiniteQuery(
			trpc.practice.getRecentSessions.infiniteQueryOptions(
				{ limit: 20, type: filter },
				{
					getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
				},
			),
		);

	const sessions = data?.pages.flatMap((page) => page.items) ?? [];

	const deleteSession = useMutation(
		trpc.practice.deleteSession.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getRecentSessions.pathKey(),
				});
				toast.success(t("practice.deleteSuccess"));
				setDeleteTarget(null);
			},
			onError: () => {
				toast.error(t("practice.deleteError"));
			},
		}),
	);

	const handleFilterChange = (nextFilter: SessionFilter) => {
		navigate({
			to: "/sessions",
			search: nextFilter === "all" ? {} : { type: nextFilter },
			replace: true,
		});
	};

	return (
		<>
			<div className="container relative z-10 mx-auto max-w-2xl px-4 pt-4 pb-16 md:pt-6">
				<Link
					to="/profile"
					className="mb-3 inline-flex items-center gap-1 rounded-md font-medium text-[#5B6478] text-sm outline-none transition-colors hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
				>
					<ChevronLeft className="size-4 rtl:rotate-180" />
					<span>{t("nav.profile")}</span>
				</Link>

				<header className="mb-5">
					<h1 className="font-geist-serif text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em] sm:text-4xl">
						{t("home.recent.title")}
					</h1>
				</header>

				<Panel className="flex flex-col overflow-hidden">
					<div className="px-4 py-3">
						<SessionFilterTabs value={filter} onChange={handleFilterChange} />
					</div>

					{isLoading ? (
						<SessionListSkeleton count={8} />
					) : sessions.length === 0 ? (
						<SessionListEmpty filter={filter} />
					) : (
						<>
							<ul
								className={cn(
									"divide-y border-t",
									RULE,
									"divide-[rgba(23,32,51,0.06)]",
								)}
							>
								{sessions.map((session) => (
									<SessionListRow
										key={`${session.type}-${session.id}`}
										session={session}
										onDelete={(item) => {
											setDeleteTarget({
												id: item.id,
												type: item.type,
												title: formatSessionTitle(item.title),
											});
										}}
									/>
								))}
							</ul>

							{hasNextPage ? (
								<div className={cn("flex justify-center border-t p-3", RULE)}>
									<button
										type="button"
										disabled={isFetchingNextPage}
										onClick={() => fetchNextPage()}
										className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-4 font-medium text-[#172033] text-xs shadow-[0_1px_2px_rgba(23,32,51,0.04)] outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] disabled:cursor-not-allowed disabled:opacity-50"
									>
										{isFetchingNextPage ? (
											<Loader className="size-3.5 animate-spin text-[#5B6478]" />
										) : null}
										<span>{t("practice.loadMore")}</span>
									</button>
								</div>
							) : null}
						</>
					)}
				</Panel>
			</div>

			<DeleteSessionDialog
				target={deleteTarget}
				isPending={deleteSession.isPending}
				onOpenChange={(open) => {
					if (!open) {
						setDeleteTarget(null);
					}
				}}
				onConfirm={(target) => {
					deleteSession.mutate({
						sessionId: target.id,
						type: target.type,
					});
				}}
			/>
		</>
	);
}
