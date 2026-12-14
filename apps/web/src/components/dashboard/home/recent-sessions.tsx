import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, MessagesSquare, Mic, PenLine } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatRelativeDate } from "@/utils/date";
import { useTRPC } from "@/utils/trpc";
import { Panel, PanelHeader, RULE, SKILL_TINT } from "./shared";

const SESSION_STYLE = {
	conversation: { icon: MessagesSquare, tint: SKILL_TINT.conversation },
	pronunciation: { icon: Mic, tint: SKILL_TINT.pronunciation },
	grammar: { icon: PenLine, tint: SKILL_TINT.grammar },
} as const;

type SessionFilter = "all" | "conversation" | "pronunciation" | "grammar";

const FILTERS: SessionFilter[] = [
	"all",
	"conversation",
	"pronunciation",
	"grammar",
];

const SKELETON_KEYS = ["s1", "s2", "s3", "s4"] as const;

function formatTitle(title: string) {
	if (/\s/.test(title) || !/[-_]/.test(title)) return title;
	const words = title.replace(/[-_]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

function scoreClass(score: number) {
	if (score >= 80) return "bg-[#EAF2FF] text-[#2458D3]";
	if (score >= 60) return "bg-amber-50 text-amber-700";
	return "bg-neutral-100 text-neutral-600";
}

export default function RecentSessions({
	className,
	limit = 5,
	showFilters = false,
}: {
	className?: string;
	limit?: number;
	showFilters?: boolean;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const [filter, setFilter] = useState<SessionFilter>("all");
	const { data, isLoading } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			limit,
			type: showFilters ? filter : "all",
		}),
	);
	const items = data?.items ?? [];

	return (
		<Panel className={cn("flex flex-col overflow-hidden", className)}>
			<PanelHeader
				title={t("home.recent.title")}
				action={
					<Link
						to="/practice"
						className="rounded-md font-medium text-[#5B6478] text-xs outline-none transition-colors hover:text-[#172033] focus-visible:ring-[#007AFF]/40 focus-visible:ring-[3px]"
					>
						{t("home.recent.viewAll")}
					</Link>
				}
			/>

			{showFilters ? (
				<div
					role="tablist"
					aria-label={t("home.recent.title")}
					className="flex items-center gap-1 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					{FILTERS.map((option) => {
						const isActive = filter === option;
						const label =
							option === "all"
								? t("profile.sessions.all")
								: t(`home.recent.type.${option}`);
						return (
							<button
								key={option}
								type="button"
								role="tab"
								aria-selected={isActive}
								onClick={() => setFilter(option)}
								className={cn(
									"h-7.5 shrink-0 cursor-pointer rounded-lg px-2.5 font-medium text-xs outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
									isActive
										? "bg-[#EAF2FF] text-[#2458D3]"
										: "text-[#5B6478] hover:bg-[#F5F7FA] hover:text-[#172033]",
								)}
							>
								{label}
							</button>
						);
					})}
				</div>
			) : null}

			{isLoading ? (
				<div className={cn("divide-y border-t", RULE)}>
					{SKELETON_KEYS.map((key) => (
						<div key={key} className="flex items-center gap-3 px-4 py-3">
							<Skeleton className="size-9 rounded-[10px]" />
							<div className="flex-1 space-y-1.5">
								<Skeleton className="h-3.5 w-2/3 rounded" />
								<Skeleton className="h-3 w-1/3 rounded" />
							</div>
						</div>
					))}
				</div>
			) : items.length === 0 ? (
				<div
					className={cn(
						"flex flex-1 flex-col items-start justify-center gap-3 border-t px-4 py-8",
						RULE,
					)}
				>
					<p className="max-w-[38ch] text-[#5B6478] text-sm leading-[1.5]">
						{showFilters && filter !== "all"
							? t("profile.sessions.emptyFiltered", {
									type: t(`home.recent.type.${filter}`).toLowerCase(),
								})
							: t("home.recent.empty")}
					</p>
					<Link
						to="/practice"
						className="inline-flex h-8.5 items-center rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3 font-medium text-[#172033] text-xs outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						{t("profile.sessions.startPractice")}
					</Link>
				</div>
			) : (
				<ul
					className={cn(
						"divide-y border-t",
						RULE,
						"divide-[rgba(23,32,51,0.06)]",
					)}
				>
					{items.map((session) => {
						const style = SESSION_STYLE[session.type];
						const Icon = style.icon;
						const isDone = session.status === "completed";
						const content = (
							<>
								<span
									className={cn(
										"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#172033]",
										style.tint,
									)}
								>
									<Icon className="size-4" />
								</span>
								<div className="min-w-0 flex-1">
									<p className="truncate font-medium text-[#172033] text-sm">
										{formatTitle(session.title)}
									</p>
									<p className="truncate text-[#5B6478] text-xs">
										{t(`home.recent.type.${session.type}`)}
										<span className="mx-1.5" aria-hidden="true" />
										{formatRelativeDate(new Date(session.createdAt))}
									</p>
								</div>
								{session.score !== null && isDone ? (
									<span
										className={cn(
											"rounded-md px-2 py-0.5 font-semibold text-xs tabular-nums",
											scoreClass(session.score),
										)}
									>
										{Math.round(session.score)}
									</span>
								) : session.status === "active" ? (
									<span className="text-[#5B6478] text-xs">
										{t("home.recent.inProgress")}
									</span>
								) : null}
								<ChevronRight className="size-4 shrink-0 text-[#8892A4] transition-transform group-hover:translate-x-0.5 group-hover:text-[#172033] rtl:rotate-180" />
							</>
						);
						const rowClass =
							"group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA]";

						return (
							<li key={`${session.type}-${session.id}`}>
								{session.type === "conversation" ? (
									<Link
										to="/conversation/$sessionId"
										params={{ sessionId: session.id }}
										className={rowClass}
									>
										{content}
									</Link>
								) : session.type === "pronunciation" ? (
									<Link
										to="/pronunciation/$sessionId"
										params={{ sessionId: session.id }}
										className={rowClass}
									>
										{content}
									</Link>
								) : (
									<Link
										to="/grammar/$sessionId"
										params={{ sessionId: session.id }}
										className={rowClass}
									>
										{content}
									</Link>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</Panel>
	);
}
