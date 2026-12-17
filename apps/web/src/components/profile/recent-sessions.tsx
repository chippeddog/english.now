import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	ChevronRight,
	EyeIcon,
	MessagesSquare,
	Mic,
	MoreHorizontalIcon,
	PenLine,
	PlayIcon,
	TrashIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	PanelGroup,
	RULE,
	SKILL_TINT,
} from "@/components/dashboard/home/shared";
import { ProfileLoadError } from "@/components/profile/load-error";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatRelativeDate } from "@/utils/date";
import { useTRPC } from "@/utils/trpc";

const SESSION_STYLE = {
	conversation: { icon: MessagesSquare, tint: SKILL_TINT.conversation },
	pronunciation: { icon: Mic, tint: SKILL_TINT.pronunciation },
	grammar: { icon: PenLine, tint: SKILL_TINT.grammar },
} as const;

export type SessionType = keyof typeof SESSION_STYLE;
export type SessionFilter = "all" | SessionType;

export const SESSION_FILTERS: readonly SessionFilter[] = [
	"all",
	"conversation",
	"pronunciation",
	"grammar",
];

export type RecentSessionItem = {
	id: string;
	type: SessionType;
	tutorId?: string | null;
	durationSeconds?: number | null;
	title: string;
	status: string;
	score: number | null;
	createdAt: Date | string;
};

const SKELETON_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const;

export function formatSessionTitle(title: string) {
	if (/\s/.test(title) || !/[-_]/.test(title)) return title;
	const words = title.replace(/[-_]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

function scoreClass(score: number) {
	if (score >= 80) return "bg-[#EAF2FF] text-[#2458D3]";
	if (score >= 60) return "bg-amber-50 text-amber-700";
	return "bg-neutral-100 text-neutral-600";
}

export function SessionFilterTabs({
	value,
	onChange,
	className,
}: {
	value: SessionFilter;
	onChange: (filter: SessionFilter) => void;
	className?: string;
}) {
	const { t } = useTranslation("app");

	return (
		<div
			role="tablist"
			aria-label={t("home.recent.title")}
			className={cn(
				"flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
				className,
			)}
		>
			{SESSION_FILTERS.map((option) => {
				const isActive = value === option;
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
						onClick={() => onChange(option)}
						className={cn(
							"h-5 shrink-0 cursor-pointer rounded-lg px-2.5 font-medium text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-inset",
							isActive
								? "text-[#2458D3]"
								: "text-[#5B6478] hover:bg-[#F5F7FA] hover:text-[#172033]",
						)}
					>
						{label}
					</button>
				);
			})}
		</div>
	);
}

export function SessionListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<div className={cn("divide-y border-t", RULE)}>
			{SKELETON_KEYS.slice(0, count).map((key) => (
				<div key={key} className="flex items-center gap-3 px-4 py-3">
					<Skeleton className="size-9 rounded-[10px]" />
					<div className="flex-1 space-y-1.5">
						<Skeleton className="h-3.5 w-2/3 rounded" />
						<Skeleton className="h-3 w-1/3 rounded" />
					</div>
				</div>
			))}
		</div>
	);
}

export function SessionListEmpty({ filter }: { filter: SessionFilter }) {
	const { t } = useTranslation("app");

	return (
		<div
			className={cn(
				"flex flex-1 flex-col items-start justify-center gap-3 border-t px-4 py-8",
				RULE,
			)}
		>
			<p className="max-w-[38ch] text-[#5B6478] text-sm leading-[1.5]">
				{filter !== "all"
					? t("profile.sessions.emptyFiltered", {
							type: t(`home.recent.type.${filter}`).toLowerCase(),
						})
					: t("home.recent.empty")}
			</p>
			<Link
				to="/dashboard"
				className="inline-flex h-8.5 items-center rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3 font-medium text-[#172033] text-xs outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
			>
				{t("profile.sessions.startPractice")}
			</Link>
		</div>
	);
}

function SessionLink({
	session,
	className,
	children,
}: {
	session: RecentSessionItem;
	className?: string;
	children: ReactNode;
}) {
	if (session.type === "conversation") {
		return (
			<Link
				to="/conversation/$sessionId"
				params={{ sessionId: session.id }}
				className={className}
			>
				{children}
			</Link>
		);
	}

	if (session.type === "pronunciation") {
		return (
			<Link
				to="/pronunciation/$sessionId"
				params={{ sessionId: session.id }}
				className={className}
			>
				{children}
			</Link>
		);
	}

	return (
		<Link
			to="/grammar/$sessionId"
			params={{ sessionId: session.id }}
			className={className}
		>
			{children}
		</Link>
	);
}

export function SessionListRow({
	session,
	onDelete,
}: {
	session: RecentSessionItem;
	onDelete?: (session: RecentSessionItem) => void;
}) {
	const { t, i18n } = useTranslation("app");
	const language = i18n.resolvedLanguage || i18n.language || "en";
	const style = SESSION_STYLE[session.type];
	const Icon = style.icon;
	const tutor =
		session.type === "conversation" && session.tutorId
			? getCallTutor(session.tutorId)
			: null;
	const isDone = session.status === "completed";
	const createdAtDate = new Date(session.createdAt);
	const fullDateLabel = Number.isNaN(createdAtDate.getTime())
		? undefined
		: new Intl.DateTimeFormat(language, {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(createdAtDate);

	const content = (
		<>
			<span
				className={cn(
					"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#172033]",
					style.tint,
				)}
			>
				{tutor ? (
					<img
						alt=""
						src={`/images/home/tutor-${tutor.id}.jpg`}
						className="size-full rounded-[10px] object-cover object-top"
					/>
				) : (
					<Icon className="size-4" />
				)}
			</span>
			<div className="min-w-0 flex-1">
				<p className="truncate font-medium text-[#172033] text-sm">
					{formatSessionTitle(session.title)}
				</p>
				<p className="truncate text-[#5B6478] text-xs" title={fullDateLabel}>
					{tutor?.name ?? t(`home.recent.type.${session.type}`)}
					{session.durationSeconds ? (
						<span className="ms-2 tabular-nums">
							{Math.floor(session.durationSeconds / 60)}:
							{String(session.durationSeconds % 60).padStart(2, "0")}
						</span>
					) : null}
					<span className="mx-1.5 text-[#8892A4]" aria-hidden="true">
						·
					</span>
					{formatRelativeDate(createdAtDate)}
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
			{!onDelete ? (
				<ChevronRight className="size-4 shrink-0 text-[#8892A4] transition-transform group-hover:translate-x-0.5 group-hover:text-[#172033] rtl:rotate-180" />
			) : null}
		</>
	);

	if (!onDelete) {
		return (
			<li>
				<SessionLink
					session={session}
					className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA]"
				>
					{content}
				</SessionLink>
			</li>
		);
	}

	return (
		<li className="flex items-center gap-1 pr-2 transition-colors hover:bg-[#F5F7FA]">
			<SessionLink
				session={session}
				className="group flex min-w-0 flex-1 items-center gap-3 py-3 pr-2 pl-4 outline-none focus-visible:bg-[#F5F7FA]"
			>
				{content}
			</SessionLink>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<button
						type="button"
						aria-label={t("nav.more")}
						className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8892A4] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<MoreHorizontalIcon className="size-4" />
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="rounded-xl">
					{session.status === "completed" ? (
						<DropdownMenuItem asChild>
							<SessionLink session={session}>
								<EyeIcon />
								{t("practice.view")}
							</SessionLink>
						</DropdownMenuItem>
					) : null}
					{session.status === "active" ? (
						<DropdownMenuItem asChild>
							<SessionLink session={session}>
								<PlayIcon />
								{t("practice.continue")}
							</SessionLink>
						</DropdownMenuItem>
					) : null}
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => onDelete(session)}
					>
						<TrashIcon />
						{t("practice.delete")}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</li>
	);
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
	const activeFilter: SessionFilter = showFilters ? filter : "all";
	const { data, isLoading, isError, refetch } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			limit,
			type: activeFilter,
		}),
	);
	const items = data?.items ?? [];

	return (
		<PanelGroup
			className={className}
			title={t("home.recent.title")}
			action={
				<Link
					to="/sessions"
					search={activeFilter !== "all" ? { type: activeFilter } : undefined}
					className="rounded-md font-medium text-[#0062CC] text-[13px] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#007AFF]"
				>
					{t("home.recent.viewAll")}
				</Link>
			}
		>
			{showFilters ? (
				<SessionFilterTabs
					value={filter}
					onChange={setFilter}
					className="flex-wrap gap-x-0 px-2 py-2 sm:gap-x-1 sm:px-3 [&>button]:h-9 [&>button]:px-2 sm:[&>button]:px-2.5"
				/>
			) : null}

			{isLoading ? (
				<SessionListSkeleton count={4} />
			) : isError && !data ? (
				<ProfileLoadError onRetry={refetch} />
			) : items.length === 0 ? (
				<SessionListEmpty filter={activeFilter} />
			) : (
				<ul className="divide-y">
					{items.map((session) => (
						<SessionListRow
							key={`${session.type}-${session.id}`}
							session={session}
						/>
					))}
				</ul>
			)}
		</PanelGroup>
	);
}
