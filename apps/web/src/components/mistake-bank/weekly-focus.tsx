import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Check, Clock3, Languages, PenLine } from "lucide-react";
import { Panel, SKILL_TINT } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Item } from "./lesson";

export function focusSummary(items: Item[]) {
	const remaining = items.reduce(
		(sum, item) => sum + (item.due ? 3 - item.step : 0),
		0,
	);
	return {
		minutes: Math.ceil(remaining / 3),
		started: remaining < items.length * 3,
	};
}

export function PatternProgress({
	item,
	compact = false,
}: {
	item: Item;
	compact?: boolean;
}) {
	const completed = item.due ? item.step : 3;
	return (
		<span
			className={cn(
				"flex shrink-0 items-center gap-1",
				compact && "max-sm:gap-0.5",
			)}
			dir="ltr"
		>
			{[1, 2, 3].map((step) => (
				<span
					key={step}
					className={cn(
						"rounded-full",
						compact ? "h-1.5 w-2.5 sm:w-5" : "h-1.5 w-4 sm:w-7",
						step <= completed ? "bg-[#3479D7]" : "bg-[#E3E7ED]",
					)}
				/>
			))}
			<span
				className={cn(
					"ms-1.5 text-[#5B6478] tabular-nums",
					compact ? "text-xs max-sm:sr-only" : "text-sm",
				)}
			>
				{completed}/3
			</span>
		</span>
	);
}

export function WeeklyFocus({ items }: { items: Item[] }) {
	const { t } = useTranslation("app");
	if (!items.length) return null;
	const { minutes, started } = focusSummary(items);
	return (
		<Panel className="px-4 pb-4 text-[#172033] sm:px-5 sm:pb-5">
			<div className="flex items-center justify-between gap-3 py-4">
				<h2 className="font-semibold text-lg tracking-[-0.02em]">
					{t("bank.focus")}
				</h2>
				{minutes > 0 && (
					<span className="flex shrink-0 items-center gap-1.5 text-[#5B6478] text-sm">
						<Clock3 aria-hidden className="size-4" />
						{t("bank.minutes", { count: minutes })}
					</span>
				)}
			</div>
			{items.map((item) => {
				const Icon = item.kind === "grammar" ? PenLine : Languages;
				return (
					<div
						key={item.key}
						className="flex items-center gap-3 border-[#172033]/[0.08] border-t py-3.5"
					>
						<span
							className={cn(
								"grid size-10 shrink-0 place-items-center rounded-xl",
								item.kind === "grammar"
									? SKILL_TINT.grammar
									: SKILL_TINT.vocabulary,
							)}
						>
							<Icon aria-hidden className="size-5" strokeWidth={1.7} />
						</span>
						<div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
							<h3 className="font-semibold text-[15px] leading-snug" dir="auto">
								{item.name}
							</h3>
							<p className="mt-0.5 text-[#5B6478] text-[13px]">
								{t("bank.occurrences", { count: item.count })}
							</p>
						</div>
						<PatternProgress item={item} />
					</div>
				);
			})}
			{minutes ? (
				<Button
					size="lg"
					className="mt-1 h-11 w-full cursor-pointer bg-[#172033] text-[15px] text-white hover:bg-[#253248]"
					asChild
				>
					<Link to="/mistake-bank/practice">
						{t(started ? "bank.resume" : "bank.start")}
					</Link>
				</Button>
			) : (
				<p className="flex items-center gap-1.5 pt-1 text-[#5B6478] text-sm">
					<Check className="size-4 text-emerald-700" />
					{t("bank.caughtUp")}
				</p>
			)}
		</Panel>
	);
}
