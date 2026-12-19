import { VOCABULARY_SESSION_SIZE } from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { BookOpen, Check, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PracticeDirection, PracticeScope } from "./types";

export interface PracticeSetupDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	includeKinds: ReadonlyArray<"word" | "phrase">;
	onToggleKind: (kind: "word" | "phrase") => void;
	scope: PracticeScope;
	onScopeChange: (scope: PracticeScope) => void;
	direction: PracticeDirection;
	onDirectionChange: (direction: PracticeDirection) => void;
	cardCount: number;
	onCardCountChange: (count: number) => void;
	wordCounts: { total: number; ready: number };
	phraseCounts: { total: number; ready: number };
	availableCount: number;
	reviewsRemaining: number | null;
	isPro: boolean;
	onStart: () => void;
}

export default function PracticeSetupDialog({
	open,
	onOpenChange,
	includeKinds,
	onToggleKind,
	scope,
	onScopeChange,
	direction,
	onDirectionChange,
	cardCount,
	onCardCountChange,
	wordCounts,
	phraseCounts,
	availableCount,
	reviewsRemaining,
	isPro,
	onStart,
}: PracticeSetupDialogProps) {
	const { t } = useTranslation("app");

	const maxCount = Math.min(
		availableCount,
		VOCABULARY_SESSION_SIZE,
		isPro || reviewsRemaining == null
			? Number.POSITIVE_INFINITY
			: reviewsRemaining,
	);
	const effectiveCount = Math.min(maxCount, cardCount);
	// Keep a previously selected non-preset count when the learner widens the pool.
	const presets = maxCount < 10 ? [1, 3, 5] : [5, 10, 15];
	const counts = [...new Set([...presets, effectiveCount, maxCount])]
		.filter((count) => count > 0 && count <= maxCount)
		.sort((a, b) => a - b);
	const canStart = effectiveCount > 0;

	const reviewNote =
		isPro || reviewsRemaining == null
			? null
			: reviewsRemaining === 0
				? t("vocabulary.deck.limitReached")
				: t("vocabulary.deck.reviewsLeft", { count: reviewsRemaining });

	const contentOptions = [
		{
			id: "word" as const,
			label: t("vocabulary.words"),
			icon: BookOpen,
			total: wordCounts.total,
			ready: wordCounts.ready,
		},
		{
			id: "phrase" as const,
			label: t("vocabulary.phrases"),
			icon: MessageSquareQuote,
			total: phraseCounts.total,
			ready: phraseCounts.ready,
		},
	];

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[90dvh] flex-col rounded-3xl border-[rgba(23,32,51,0.08)] p-4 sm:max-w-lg sm:p-6">
				<DialogHeader className="shrink-0 pe-8 text-left">
					<DialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em]">
						{t("vocabulary.setup.title")}
					</DialogTitle>
					<DialogDescription className="text-[#5B6478] text-sm leading-relaxed">
						{reviewNote ?? t("vocabulary.setup.description")}
					</DialogDescription>
				</DialogHeader>

				<div className="-mx-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain p-1">
					<div className="space-y-2">
						<p className="font-medium text-[#172033] text-sm">
							{t("vocabulary.setup.includeLabel")}
						</p>
						<div className="grid grid-cols-2 gap-2">
							{contentOptions.map((option) => {
								const selected = includeKinds.includes(option.id);
								const Icon = option.icon;
								return (
									<button
										key={option.id}
										type="button"
										aria-pressed={selected}
										onClick={() => onToggleKind(option.id)}
										className={cn(
											"flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
											selected
												? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
												: "border-[rgba(23,32,51,0.1)] bg-white hover:border-[rgba(23,32,51,0.18)] hover:bg-[#FAFBFD]",
										)}
									>
										<span
											aria-hidden
											className={cn(
												"inline-flex size-4 shrink-0 items-center justify-center rounded border",
												selected
													? "border-[#0062CC] bg-[#0062CC] text-white"
													: "border-[#8892A4]",
											)}
										>
											{selected ? <Check className="size-3.5" /> : null}
										</span>
										<div className="min-w-0 flex-1">
											<span className="flex items-center gap-1.5 font-medium text-[#172033] text-sm">
												<Icon className="hidden size-3.5 shrink-0 text-[#5B6478] sm:block" />
												<span className="break-words">{option.label}</span>
											</span>
											<span className="mt-0.5 block text-[#5B6478] text-xs tabular-nums">
												{scope === "due" ? option.ready : option.total}
											</span>
										</div>
									</button>
								);
							})}
						</div>
					</div>

					<div className="space-y-2">
						<p className="font-medium text-[#172033] text-sm">
							{t("vocabulary.setup.scopeLabel")}
						</p>
						<div className="grid grid-cols-2 gap-2">
							{(
								[
									{
										id: "due" as const,
										title: t("vocabulary.setup.scopeDue"),
										hint: t("vocabulary.setup.scopeDueHint"),
									},
									{
										id: "all" as const,
										title: t("vocabulary.setup.scopeAll"),
										hint: t("vocabulary.setup.scopeAllHint"),
									},
								] as const
							).map((option) => {
								const selected = scope === option.id;
								return (
									<button
										key={option.id}
										type="button"
										aria-pressed={selected}
										disabled={
											option.id === "due" &&
											wordCounts.ready + phraseCounts.ready === 0
										}
										onClick={() => onScopeChange(option.id)}
										className={cn(
											"flex cursor-pointer flex-col rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] disabled:cursor-default disabled:opacity-60",
											selected
												? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
												: "border-[rgba(23,32,51,0.1)] bg-white hover:border-[rgba(23,32,51,0.18)] hover:bg-[#FAFBFD]",
										)}
									>
										<span className="font-medium text-[#172033] text-sm">
											{option.title}
										</span>
										<span className="mt-0.5 text-[#5B6478] text-xs leading-snug">
											{option.hint}
										</span>
									</button>
								);
							})}
						</div>
					</div>

					<div className="space-y-2">
						<p className="font-medium text-[#172033] text-sm">
							{t("vocabulary.setup.modeLabel")}
						</p>
						<div className="grid grid-cols-2 gap-2">
							{(
								[
									{
										id: "recall" as const,
										title: t("vocabulary.setup.modeRecall"),
										hint: t("vocabulary.setup.modeRecallHint"),
									},
									{
										id: "recognize" as const,
										title: t("vocabulary.setup.modeRecognize"),
										hint: t("vocabulary.setup.modeRecognizeHint"),
									},
								] as const
							).map((option) => {
								const selected = direction === option.id;
								return (
									<button
										key={option.id}
										type="button"
										aria-pressed={selected}
										onClick={() => onDirectionChange(option.id)}
										className={cn(
											"flex cursor-pointer flex-col rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] disabled:cursor-default disabled:opacity-60",
											selected
												? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
												: "border-[rgba(23,32,51,0.1)] bg-white hover:border-[rgba(23,32,51,0.18)] hover:bg-[#FAFBFD]",
										)}
									>
										<span className="font-medium text-[#172033] text-sm">
											{option.title}
										</span>
										<span className="mt-0.5 text-[#5B6478] text-xs leading-snug">
											{option.hint}
										</span>
									</button>
								);
							})}
						</div>
					</div>

					{maxCount > 1 ? (
						<div className="space-y-2">
							<p className="font-medium text-[#172033] text-sm">
								{t("vocabulary.setup.countLabel")}
							</p>
							<div className="flex gap-2">
								{counts.map((n) => {
									const selected = effectiveCount === n;
									return (
										<button
											key={n}
											type="button"
											aria-pressed={selected}
											onClick={() => onCardCountChange(n)}
											className={cn(
												"flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border font-semibold text-sm tabular-nums outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
												selected
													? "border-[#28A4FE] bg-[#EEF7FF] text-[#0062CC] shadow-[0_0_0_1px_#28A4FE]"
													: "border-[rgba(23,32,51,0.1)] bg-white text-[#5B6478] hover:border-[rgba(23,32,51,0.18)] hover:text-[#172033]",
											)}
										>
											{n}
										</button>
									);
								})}
							</div>
						</div>
					) : null}
				</div>

				{availableCount === 0 ? (
					<p aria-live="polite" className="text-[#5B6478] text-sm">
						{t("vocabulary.setup.noCards")}
					</p>
				) : null}
				<DialogFooter className="shrink-0 flex-row flex-wrap items-center justify-end">
					<DialogClose asChild>
						<Button
							type="button"
							variant="outline"
							className="h-11 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
						>
							{t("vocabulary.setup.cancel")}
						</Button>
					</DialogClose>
					<Button
						type="button"
						onClick={onStart}
						disabled={!canStart}
						className="h-11 flex-1 cursor-pointer rounded-xl bg-[#0062CC] font-semibold text-white tabular-nums hover:bg-[#0056B3] sm:flex-none"
					>
						{effectiveCount > 0
							? t("vocabulary.setup.startCount", { count: effectiveCount })
							: t("vocabulary.setup.start")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
