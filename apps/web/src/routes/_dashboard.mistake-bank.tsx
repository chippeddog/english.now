import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { SavePhrase } from "@/components/conversation/review/cards/vocabulary-issue-card";
import {
	Listen,
	ReportAudio,
} from "@/components/conversation/review/report-audio";
import { duePhrases, type Item } from "@/components/mistake-bank/lesson";
import { Slip } from "@/components/mistake-bank/slip";
import { WeeklyFocus } from "@/components/mistake-bank/weekly-focus";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/mistake-bank")({
	component: MistakeBankPage,
	validateSearch: (search: Record<string, unknown>): { tab?: "phrases" } =>
		search.tab === "phrases" ? { tab: "phrases" } : {},
});

function MistakeBankPage() {
	const { t } = useTranslation("app");
	const { tab } = Route.useSearch();
	const trpc = useTRPC();
	const bank = useQuery({
		...trpc.mistakeBank.get.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		refetchInterval: (query) => (query.state.data?.processing ? 10000 : false),
		retry: 1,
	});
	const phrases = tab === "phrases";
	const data = bank.data;
	return (
		<div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-16 text-[#172033] md:pt-6">
			<Link
				to="/dashboard"
				className="inline-flex min-h-10 items-center gap-0.5 rounded-md text-sm hover:text-[#0062CC]"
			>
				<ChevronLeft className="-ms-1 size-4 rtl:rotate-180" />
				{t("bank.home")}
			</Link>
			<h1 className="mt-2 mb-5 font-geist-serif text-4xl leading-tight tracking-[-0.03em]">
				{t("bank.title")}
			</h1>
			{bank.isPending ? (
				<div className="grid gap-5" aria-busy>
					<Skeleton className="h-64 rounded-2xl" />
					<Skeleton className="h-12 w-56" />
					<Skeleton className="h-24" />
				</div>
			) : bank.isError ? (
				<div role="alert" className="space-y-3">
					<p>{t("bank.error")}</p>
					<Button variant="outline" onClick={() => void bank.refetch()}>
						{t("bank.retry")}
					</Button>
				</div>
			) : (
				data && (
					<>
						{!phrases && <WeeklyFocus items={data.focus} />}
						<nav
							aria-label={t("bank.title")}
							className={cn(
								"flex gap-6 border-[#172033]/10 border-b",
								!phrases && data.focus.length && "mt-5",
							)}
						>
							{(["patterns", "phrases"] as const).map((kind) => {
								const active = (tab ?? "patterns") === kind;
								return (
									<Link
										key={kind}
										to="/mistake-bank"
										search={kind === "phrases" ? { tab: kind } : {}}
										aria-current={active ? "page" : undefined}
										className={cn(
											"-mb-px flex min-h-12 items-center gap-2 border-b-[3px] px-1 text-[15px] sm:text-base",
											active
												? "border-[#172033] font-semibold"
												: "border-transparent text-[#5B6478] hover:text-[#172033]",
										)}
									>
										{t(`bank.${kind}`)}
										<span className="tabular-nums">{data[kind].length}</span>
									</Link>
								);
							})}
						</nav>
						{data.processing && !data[tab ?? "patterns"].length ? (
							<p className="py-8 text-[#5B6478] text-sm" aria-live="polite">
								{t("call.preparingReview")}
							</p>
						) : (
							<BankList
								key={tab ?? "patterns"}
								items={phrases ? data.phrases : data.patterns}
								phrases={phrases}
							/>
						)}
					</>
				)
			)}
		</div>
	);
}

function SourceLink({ item }: { item: Item }) {
	const { t } = useTranslation("app");
	const className =
		"inline-flex min-h-10 items-center gap-0.5 text-[#0062CC] text-sm hover:underline sm:ms-auto";

	if (item.sourceType === "grammar") {
		return (
			<Link
				className={className}
				to="/grammar/$sessionId"
				params={{ sessionId: item.sessionId }}
			>
				{t("bank.sourceGrammar")}
				<ChevronRight className="size-4 rtl:rotate-180" />
			</Link>
		);
	}
	if (item.sourceType === "journey") {
		return (
			<Link className={className} to="/journey">
				{t("bank.sourceJourney")}
				<ChevronRight className="size-4 rtl:rotate-180" />
			</Link>
		);
	}
	if (item.sourceType === "lesson") {
		if (!item.sourceMeta?.lessonId) return null;
		return (
			<Link
				className={className}
				to="/lesson/$lessonId"
				params={{ lessonId: item.sourceMeta.lessonId }}
			>
				{t("bank.sourceLesson")}
				<ChevronRight className="size-4 rtl:rotate-180" />
			</Link>
		);
	}
	return (
		<Link
			className={className}
			to="/conversation/$sessionId"
			params={{ sessionId: item.sessionId }}
		>
			{t("bank.source")}
			<ChevronRight className="size-4 rtl:rotate-180" />
		</Link>
	);
}

function BankList({ items, phrases }: { items: Item[]; phrases: boolean }) {
	const { t, i18n } = useTranslation("app");
	const [limit, setLimit] = useState(20);
	if (!items.length)
		return (
			<div className="py-8">
				<h2 className="font-semibold text-lg">
					{t(phrases ? "bank.emptyPhrases" : "bank.empty")}
				</h2>
				<p className="mt-2 mb-4 max-w-[54ch] text-[#5B6478] text-[15px] leading-relaxed">
					{t(phrases ? "bank.emptyPhrasesDetail" : "bank.emptyDetail")}
				</p>
				<Button asChild size="lg">
					<Link to="/practice/tutor">{t("bank.talk")}</Link>
				</Button>
			</div>
		);
	const ready = phrases ? duePhrases(items) : [];
	return (
		<ReportAudio>
			{phrases && ready.length > 0 && (
				<Button size="lg" className="mt-5 h-11 w-full cursor-pointer" asChild>
					<Link to="/mistake-bank/practice" search={{ deck: "phrases" }}>
						{t("bank.reviewPhrases", { count: ready.length })}
					</Link>
				</Button>
			)}
			{items.slice(0, limit).map((item) => (
				<details
					key={item.key}
					className="group border-[#172033]/10 border-b [overflow-wrap:anywhere]"
				>
					<summary className="cursor-pointer list-none rounded-lg py-5 [&::-webkit-details-marker]:hidden">
						<span className="flex items-center gap-2 sm:gap-3">
							<span dir="auto" className="font-semibold text-base leading-snug">
								{item.name}
							</span>
							{!phrases && (
								<span className="shrink-0 rounded-md bg-[#F5F7FA] px-2 py-0.5 font-medium text-[#5B6478] text-xs">
									{t(`bank.activity.${item.sourceType}`)}
								</span>
							)}
							<span
								className={cn(
									"shrink-0 rounded-md px-2 py-0.5 font-medium text-xs",
									item.due
										? "bg-[#EEF7FF] text-[#0062CC]"
										: "bg-[#F5F7FA] text-[#5B6478]",
								)}
							>
								{item.mastered
									? t("bank.mastered")
									: !item.due && item.nextReviewAt
										? new Date(item.nextReviewAt).toLocaleDateString(
												i18n.language,
												{ month: "short", day: "numeric" },
											)
										: t("bank.due")}
							</span>
							<ChevronDown
								aria-hidden
								className="ms-auto size-5 shrink-0 text-[#5B6478] group-open:rotate-180"
							/>
						</span>
						{!phrases && (
							<span
								lang="en"
								dir="ltr"
								className="mt-1.5 block space-y-1.5 text-[15px]"
							>
								<span className="block">
									“<Slip item={item} />”
								</span>
								<span className="block font-semibold text-[#0062CC]">
									“{item.correction}”
								</span>
							</span>
						)}
					</summary>
					<div className="space-y-3 pb-5">
						{phrases && (
							<div dir="ltr" className="space-y-1.5 text-[15px]">
								<p>“{item.source}”</p>
								<p className="font-semibold text-[#0062CC]">
									“{item.correction}”
								</p>
							</div>
						)}
						<p
							dir="auto"
							className="text-[#5B6478] text-[15px] leading-relaxed"
						>
							{item.explanation}
						</p>
						{item.mastered && !phrases && (
							<p className="text-[#5B6478] text-sm">{t("bank.retired")}</p>
						)}
						{item.nextReviewAt && !item.due && (
							<p className="text-[#5B6478] text-sm">
								{t("bank.next", {
									date: new Date(item.nextReviewAt).toLocaleString(
										i18n.language,
										{
											month: "short",
											day: "numeric",
											hour: "numeric",
											minute: "2-digit",
										},
									),
								})}
							</p>
						)}
						<div className="flex flex-wrap items-center gap-2">
							<Listen
								id={item.key}
								text={item.correction}
								label={t("bank.listen")}
							/>
							{phrases ? (
								<SavePhrase sessionId={item.sessionId} text={item.name} />
							) : (
								item.due && (
									<Button
										size="lg"
										variant="outline"
										className="cursor-pointer px-3"
										asChild
									>
										<Link
											to="/mistake-bank/practice"
											search={{ pattern: item.key }}
										>
											{t("bank.practice")}
										</Link>
									</Button>
								)
							)}
							<SourceLink item={item} />
						</div>
					</div>
				</details>
			))}
			{limit < items.length && (
				<Button
					variant="outline"
					className="mt-4"
					onClick={() => setLimit((n) => n + 20)}
				>
					{t("bank.showMore")}
				</Button>
			)}
		</ReportAudio>
	);
}
