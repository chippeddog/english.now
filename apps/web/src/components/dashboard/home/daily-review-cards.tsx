import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	CheckCircle2,
	ChevronRight,
	Clock3,
	Layers,
	PenLine,
} from "lucide-react";
import { type Item, useBankPractice } from "@/components/mistake-bank/practice";
import {
	focusSummary,
	PatternProgress,
} from "@/components/mistake-bank/weekly-focus";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SegmentedDeckRing } from "@/components/vocabulary/review-deck-card";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { Panel } from "./shared";

const BODY =
	"flex min-h-40 flex-1 flex-col gap-3 p-3 max-[360px]:px-2.5 sm:px-5 sm:py-4";
const TITLE =
	"font-semibold text-[15px] leading-5 tracking-[-0.015em] max-[360px]:text-sm sm:text-base";
const ACTION =
	"h-auto min-h-10 w-full rounded-[10px] px-1.5 text-center text-[13px] font-semibold whitespace-normal max-[360px]:text-xs sm:text-sm";

function LibraryLink({
	phrases = false,
	due,
}: {
	phrases?: boolean;
	due?: number;
}) {
	const { t } = useTranslation("app");
	const Icon = phrases ? Layers : PenLine;
	return (
		<Link
			to="/mistake-bank"
			search={phrases ? { tab: "phrases" } : {}}
			className="flex min-h-12 flex-wrap items-center gap-1 border-[#172033]/[0.08] border-t px-3 py-2 font-medium text-xs outline-none transition-colors hover:bg-[#FAFBFD] hover:text-[#0062CC] focus-visible:ring-2 focus-visible:ring-[#0062CC] focus-visible:ring-inset max-[360px]:px-2.5 sm:gap-2 sm:px-5 sm:text-sm"
		>
			<Icon className="hidden size-4 text-[#5B6478] sm:block" aria-hidden />
			<span>{t(phrases ? "bank.phrases" : "bank.title")}</span>
			{due ? (
				<span
					className={cn(
						"ms-auto rounded-md px-1.5 py-0.5 text-[11px] tabular-nums max-[360px]:px-1 sm:px-2 sm:text-xs",
						phrases
							? "bg-[#EEF7FF] text-[#0062CC]"
							: "bg-[#F4EEFF] text-[#5B21B6]",
					)}
				>
					{t("bank.dueCount", { count: due })}
				</span>
			) : null}
			<ChevronRight
				aria-hidden
				className={cn(
					"size-3.5 shrink-0 text-[#5B6478] sm:size-4 rtl:rotate-180",
					due ? "max-[380px]:hidden" : "ms-auto",
				)}
			/>
		</Link>
	);
}

function useBankSummary() {
	const trpc = useTRPC();
	return useQuery({
		...trpc.mistakeBank.summary.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		refetchInterval: (query) => (query.state.data?.processing ? 10000 : false),
		retry: 1,
	});
}

function FocusStatus({ bank }: { bank: ReturnType<typeof useBankSummary> }) {
	const { t } = useTranslation("app");
	const message = "my-auto text-[#5B6478] text-[13px] leading-snug sm:text-sm";
	if (bank.isPending) return <Skeleton className="flex-1 rounded-xl" />;
	if (bank.isError) {
		return (
			<>
				<p className={message} role="alert">
					{t("bank.error")}
				</p>
				<Button
					variant="outline"
					className={ACTION}
					onClick={() => void bank.refetch()}
				>
					{t("bank.retry")}
				</Button>
			</>
		);
	}
	if (bank.data.processing) {
		return (
			<p className={message} aria-live="polite">
				{t("call.preparingReview")}
			</p>
		);
	}
	return (
		<>
			<p className={message}>
				{t(bank.data.example ? "bank.noDue" : "bank.noFocus")}
			</p>
			<Button asChild className={ACTION} variant="outline">
				<Link to="/practice/tutor">{t("bank.talk")}</Link>
			</Button>
		</>
	);
}

function FocusPreview({
	items,
	start,
}: {
	items: Item[];
	start: (items: Item[]) => void;
}) {
	const { t } = useTranslation("app");
	const { minutes, started } = focusSummary(items);
	const time = (
		<span className="inline-flex shrink-0 items-center gap-1 font-normal text-xs tabular-nums">
			<Clock3 className="size-3.5 max-[360px]:hidden" aria-hidden />
			{t("bank.minutes", { count: minutes })}
		</span>
	);
	const label = t(started ? "bank.resume" : "bank.start");
	return (
		<>
			<div className="flex items-center justify-between gap-1">
				<h2 className={TITLE}>{t("bank.focus")}</h2>
				{minutes > 0 && (
					<span className="hidden text-[#5B6478] sm:flex">{time}</span>
				)}
			</div>
			<ul className="flex flex-1 flex-col justify-center gap-2 text-[13px] leading-snug sm:text-sm">
				{items.map((item) => (
					<li
						key={item.key}
						className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 sm:flex-nowrap"
					>
						<span dir="auto" className="min-w-0 [overflow-wrap:anywhere]">
							{item.name}
						</span>
						<PatternProgress compact item={item} />
					</li>
				))}
			</ul>
			{minutes > 0 ? (
				<Button
					onClick={() => start(items)}
					className={cn(
						ACTION,
						"cursor-pointer bg-[#172033] text-white hover:bg-[#253248]",
					)}
				>
					<span className="max-sm:sr-only">{label}</span>
					<span className="flex items-center gap-2 sm:hidden">
						<span aria-hidden>
							{t(started ? "bank.resumeShort" : "bank.startShort")}
						</span>
						{time}
					</span>
				</Button>
			) : (
				<p className="flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] bg-emerald-50 px-1.5 text-center font-medium text-emerald-800 text-xs sm:text-sm">
					<CheckCircle2 className="size-4 shrink-0" aria-hidden />
					{t("bank.warmupDone")}
				</p>
			)}
		</>
	);
}

export default function DailyReviewCards() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const practice = useBankPractice();
	const bank = useBankSummary();
	const vocab = useQuery({
		...trpc.vocabulary.getReviewCounts.queryOptions(),
		staleTime: 0,
		gcTime: 0,
		retry: 1,
	});
	const card = "flex min-w-0 flex-col overflow-hidden";
	return (
		<section
			aria-label={t("bank.daily")}
			className="grid grid-cols-2 gap-2.5 text-[#172033] sm:gap-3"
		>
			<Panel className={card}>
				<Link
					to="/vocabulary"
					className={cn(
						BODY,
						"group outline-none hover:bg-[#FAFBFD] focus-visible:ring-2 focus-visible:ring-[#0062CC] focus-visible:ring-inset",
					)}
				>
					<h2 className={TITLE}>{t("bank.words")}</h2>
					<div className="flex flex-1 items-center gap-2 max-[360px]:gap-1 sm:gap-5">
						{vocab.data ? (
							<>
								<SegmentedDeckRing
									newCount={vocab.data.fresh}
									dueCount={vocab.data.due}
									className="max-[360px]:size-14"
								/>
								<div className="grid gap-1.5 text-[#5B6478] text-xs tabular-nums sm:text-sm">
									<span className="flex items-center gap-1.5">
										<span className="size-2 shrink-0 rounded-full bg-[#1D92FB]" />
										{t("bank.newCount", { count: vocab.data.fresh })}
									</span>
									<span className="flex items-center gap-1.5">
										<span className="size-2 shrink-0 rounded-full bg-[#F59E0B]" />
										{t("bank.dueCount", { count: vocab.data.due })}
									</span>
								</div>
							</>
						) : vocab.isPending ? (
							<Skeleton className="size-14 rounded-full" />
						) : (
							<p className="text-[#5B6478] text-sm">{t("bank.error")}</p>
						)}
					</div>
					<span
						className={cn(
							ACTION,
							"flex items-center justify-center bg-[#EEF7FF] text-center text-[#0062CC] group-hover:bg-[#DEEEFF]",
						)}
					>
						{t("bank.openVocabulary")}
					</span>
				</Link>
				<LibraryLink phrases due={bank.data?.phrasesDue} />
			</Panel>
			<Panel className={card}>
				<div className={BODY}>
					{bank.data?.focus.length ? (
						<FocusPreview items={bank.data.focus} start={practice.start} />
					) : (
						<>
							<h2 className={TITLE}>{t("bank.focus")}</h2>
							<FocusStatus bank={bank} />
						</>
					)}
				</div>
				<LibraryLink due={bank.data?.patternsDue} />
			</Panel>
			{practice.dialog}
		</section>
	);
}
