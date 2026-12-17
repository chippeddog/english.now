import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { NotebookPen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useTRPC } from "@/utils/trpc";

export function GrammarBank({ due }: { due?: number }) {
	const { t } = useTranslation("app");
	const [open, setOpen] = useState(false);
	const trpc = useTRPC();
	const bank = useQuery({
		...trpc.grammar.getMistakeBank.queryOptions({ dueOnly: false, limit: 50 }),
		enabled: open,
		staleTime: 0,
	});
	const hasReview = bank.data?.some(
		(card) => new Date(card.nextReviewAt).getTime() <= Date.now(),
	);
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				aria-label={t("journey.bank")}
				title={t("journey.bank")}
				className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#172033]/10 bg-white px-3 font-medium text-[#35435C] text-sm hover:bg-[#F5F7FA] focus-visible:outline-[#007AFF]"
			>
				<NotebookPen className="size-4 text-[#0062CC]" aria-hidden />
				<span className={due ? "max-[415px]:sr-only" : "max-[365px]:sr-only"}>
					{t("journey.bank")}
				</span>
				{due ? (
					<span className="rounded-md bg-[#EEF7FF] px-1.5 font-semibold text-[#0062CC] text-xs tabular-nums">
						{due}
					</span>
				) : null}
			</DialogTrigger>
			<DialogContent className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-5 text-[#172033] sm:max-w-[560px]">
				<div className="pe-8">
					<DialogTitle className="font-semibold text-2xl tracking-tight">
						{t("journey.bank")}
					</DialogTitle>
					<DialogDescription className="mt-2 text-[#5B6478]">
						{t("journey.bankHelp")}
					</DialogDescription>
				</div>
				{bank.isPending ? (
					<Skeleton className="h-32 rounded-2xl" />
				) : bank.isError ? (
					<div role="alert">
						{t("journey.bankError")}{" "}
						<Button variant="outline" onClick={() => void bank.refetch()}>
							{t("journey.retry")}
						</Button>
					</div>
				) : !bank.data.length ? (
					<p className="rounded-2xl bg-[#EEF7FF] p-5 text-[#435573]">
						{t("journey.bankEmpty")}
					</p>
				) : (
					<ul className="grid gap-3 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]">
						{bank.data.map(
							({
								id,
								ruleTitle,
								itemSnapshot: item,
								lastUserAnswer,
								nextReviewAt,
							}) => {
								const value = item.correctAnswer ?? item.answer ?? "";
								const answer = Array.isArray(value) ? value.join(" / ") : value;
								const date = new Date(nextReviewAt);
								return (
									<li className="rounded-2xl bg-[#F5F7FA] p-4" key={id}>
										<div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-medium text-[#5B6478] text-sm">
											<span>{ruleTitle}</span>
											{date.getTime() <= Date.now() ? (
												<span className="text-[#0062CC]">
													{t("journey.due")}
												</span>
											) : (
												<time dateTime={date.toISOString()}>
													{date.toLocaleDateString()}
												</time>
											)}
										</div>
										<div lang="en" dir="ltr">
											<p className="font-semibold">{item.prompt}</p>
											<div className="mt-2 flex flex-wrap gap-2 text-base">
												{lastUserAnswer && (
													<del className="text-[#5B6478]">{lastUserAnswer}</del>
												)}
												<strong className="font-semibold text-[#0062CC]">
													{answer}
												</strong>
											</div>
											<p className="mt-2 text-[#435573] text-sm leading-relaxed">
												{item.explanation}
											</p>
										</div>
									</li>
								);
							},
						)}
					</ul>
				)}
				{hasReview ? (
					<Link
						to="/grammar/review"
						className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0062CC] font-semibold text-white hover:bg-[#0056B3]"
					>
						{t("journey.reviewDue")}
					</Link>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
