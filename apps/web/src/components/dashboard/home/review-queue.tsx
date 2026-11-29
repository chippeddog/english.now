import { CALL_TUTORS } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import { BookOpen, ChevronRight, PenLine, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { TutorAvatar } from "@/components/call/tutor-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { Panel, PanelHeader, RULE, SKILL_TINT } from "./shared";

function QueueRow({
	to,
	icon,
	title,
	detail,
	count,
	isLoading,
}: {
	to: LinkProps["to"];
	icon: ReactNode;
	title: string;
	detail: string;
	count?: number;
	isLoading?: boolean;
}) {
	return (
		<Link
			to={to}
			className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA]"
		>
			{icon}
			<div className="min-w-0 flex-1">
				<p className="truncate font-medium text-[#172033] text-sm">{title}</p>
				{isLoading ? (
					<Skeleton className="mt-1 h-3 w-24 rounded" />
				) : (
					<p className="truncate text-[#5B6478] text-xs">{detail}</p>
				)}
			</div>
			{count ? (
				<span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#EAF2FF] px-2 font-semibold text-[#2458D3] text-xs tabular-nums">
					{count}
				</span>
			) : null}
			<ChevronRight className="size-4 shrink-0 text-[#5B6478] transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
		</Link>
	);
}

function IconChip({ tint, children }: { tint: string; children: ReactNode }) {
	return (
		<span
			className={cn(
				"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#172033]",
				tint,
			)}
		>
			{children}
		</span>
	);
}

export default function ReviewQueue() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const { data: words, isLoading: isWordsLoading } = useQuery(
		trpc.vocabulary.getWords.queryOptions({ limit: 200 }),
	);
	const { data: mistakes, isLoading: isMistakesLoading } = useQuery(
		trpc.grammar.getMistakeBank.queryOptions({ dueOnly: true, limit: 50 }),
	);

	const dueWords = words?.filter((word) => word.isDue).length ?? 0;
	const savedWords = words?.length ?? 0;
	const dueMistakes = mistakes?.length ?? 0;

	return (
		<Panel className="overflow-hidden">
			<PanelHeader title={t("home.review.title")} />
			<div
				className={cn(
					"divide-y border-t",
					RULE,
					"divide-[rgba(23,32,51,0.06)]",
				)}
			>
				<QueueRow
					to="/vocabulary"
					icon={
						<IconChip tint={SKILL_TINT.vocabulary}>
							<BookOpen className="size-4" />
						</IconChip>
					}
					title={t("home.review.words")}
					detail={
						dueWords > 0
							? t("home.review.wordsDue", { count: dueWords })
							: savedWords > 0
								? t("home.review.wordsCaughtUp", { count: savedWords })
								: t("home.review.wordsEmpty")
					}
					count={dueWords}
					isLoading={isWordsLoading}
				/>
				<QueueRow
					to="/grammar/review"
					icon={
						<IconChip tint={SKILL_TINT.grammar}>
							<PenLine className="size-4" />
						</IconChip>
					}
					title={t("home.review.mistakes")}
					detail={
						dueMistakes > 0
							? t("home.review.mistakesDue", { count: dueMistakes })
							: t("home.review.mistakesEmpty")
					}
					count={dueMistakes}
					isLoading={isMistakesLoading}
				/>
				<QueueRow
					to="/practice/call"
					icon={
						<span className="relative shrink-0">
							<TutorAvatar
								tone={CALL_TUTORS[0]?.tone ?? "sky"}
								className="size-9"
							/>
							<span className="-right-1 -bottom-1 absolute flex size-4.5 items-center justify-center rounded-full bg-[#34C759] text-white ring-2 ring-white">
								<Phone className="size-2.5" />
							</span>
						</span>
					}
					title={t("call.entryTitle")}
					detail={t("home.review.callDetail")}
				/>
			</div>
		</Panel>
	);
}
