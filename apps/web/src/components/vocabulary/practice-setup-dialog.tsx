import { useTranslation } from "@english.now/i18n";
import { BookOpen, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const ITEM_COUNTS = [5, 10, 15, 20] as const;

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

	const effectiveCount =
		!isPro && reviewsRemaining != null
			? Math.min(availableCount, cardCount, reviewsRemaining)
			: Math.min(availableCount, cardCount);

	const canStart = availableCount > 0 && includeKinds.length > 0;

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
			<DialogContent className="rounded-3xl border-[rgba(23,32,51,0.08)] p-6 sm:max-w-md">
				<DialogHeader className="text-left">
					<DialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em]">
						{t("vocabulary.setup.title")}
					</DialogTitle>
					<DialogDescription className="text-[#5B6478] text-sm leading-relaxed">
						{reviewNote ?? t("vocabulary.setup.description")}
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-5 pt-1">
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
										onClick={() => onToggleKind(option.id)}
										className={cn(
											"flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
											selected
												? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
												: "border-[rgba(23,32,51,0.1)] bg-white hover:border-[rgba(23,32,51,0.18)] hover:bg-[#FAFBFD]",
										)}
									>
										<Checkbox
											checked={selected}
											tabIndex={-1}
											aria-hidden="true"
											className="pointer-events-none data-[state=checked]:border-[#1D92FB] data-[state=checked]:bg-[#1D92FB]"
										/>
										<div className="min-w-0 flex-1">
											<span className="flex items-center gap-1.5 font-medium text-[#172033] text-sm">
												<Icon className="size-3.5 shrink-0 text-[#5B6478]" />
												<span className="truncate">{option.label}</span>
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
										onClick={() => onScopeChange(option.id)}
										className={cn(
											"flex cursor-pointer flex-col rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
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
										onClick={() => onDirectionChange(option.id)}
										className={cn(
											"flex cursor-pointer flex-col rounded-xl border p-3 text-left outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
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
							{t("vocabulary.setup.countLabel")}
						</p>
						<div className="grid grid-cols-4 gap-2">
							{ITEM_COUNTS.map((n) => {
								const selected = cardCount === n;
								return (
									<button
										key={n}
										type="button"
										onClick={() => onCardCountChange(n)}
										className={cn(
											"flex h-10 cursor-pointer items-center justify-center rounded-xl border font-semibold text-sm tabular-nums outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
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
				</div>

				<DialogFooter className="pt-2">
					<DialogClose asChild>
						<Button
							type="button"
							variant="outline"
							className="cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
						>
							{t("vocabulary.setup.cancel")}
						</Button>
					</DialogClose>
					<Button
						type="button"
						variant="gradientBlue"
						onClick={onStart}
						disabled={!canStart}
						className="cursor-pointer rounded-xl font-semibold tabular-nums"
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
