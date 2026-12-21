import { useTranslation } from "@english.now/i18n";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import {
	CheckIcon,
	PlusIcon,
	RotateCcwIcon,
	VolumeIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function VocabularyOnboardingEmpty({
	onAddWord,
	onAddPhrase,
}: {
	onAddWord: () => void;
	onAddPhrase: () => void;
}) {
	const { t } = useTranslation("app");

	return (
		<Panel className="overflow-hidden p-6 sm:p-8">
			<div className="mx-auto flex max-w-md flex-col items-center text-center">
				{/* Living word card fragment matching the product's signature visual grammar */}
				<div
					aria-hidden="true"
					className="relative mb-6 w-full max-w-[300px] pt-3"
				>
					<div className="absolute inset-x-4 top-0 h-20 rounded-2xl border border-[rgba(23,32,51,0.06)] bg-[#F5F7FA]" />
					<div className="relative rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white p-4 text-left shadow-[0_10px_24px_-12px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.04)]">
						<div className="flex items-center justify-between gap-2">
							<span className="rounded-md bg-[#F5F7FA] px-2 py-0.5 font-medium text-[#5B6478] text-[11px]">
								{t("vocabulary.empty.sampleTag")}
							</span>
						</div>

						<div className="mt-2.5 flex items-center gap-2">
							<span className="font-semibold text-[#172033] text-base tracking-[-0.015em]">
								{t("vocabulary.empty.sampleWord")}
							</span>
							<span className="text-[#8892A4] text-xs">
								{t("vocabulary.empty.sampleIpa")}
							</span>
							<span className="ml-auto flex size-6 items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC]">
								<VolumeIcon className="size-3.5" />
							</span>
						</div>

						<p className="mt-1 text-[#5B6478] text-xs leading-relaxed">
							{t("vocabulary.empty.sampleDefinition")}
						</p>

						<div className="mt-3 flex items-center justify-between border-[rgba(23,32,51,0.06)] border-t pt-2.5 text-[11px]">
							<span className="flex items-center gap-1.5 font-medium text-[#16A34A]">
								<span className="flex size-3.5 items-center justify-center rounded-full bg-[#22C55E] text-white">
									<CheckIcon className="size-2.5" strokeWidth={3} />
								</span>
								{t("vocabulary.empty.sampleSource")}
							</span>
							<span className="text-[#8892A4]">
								{t("vocabulary.itemRow.inDays", { count: 3 })}
							</span>
						</div>
					</div>
				</div>

				<h2 className="text-balance font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em] sm:text-[28px]">
					{t("vocabulary.empty.title")}
				</h2>
				<p className="mt-2.5 max-w-[42ch] text-[#5B6478] text-sm leading-relaxed">
					{t("vocabulary.empty.description")}
				</p>

				<div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
					<Button
						type="button"
						variant="gradientBlue"
						onClick={onAddWord}
						className="h-10 cursor-pointer rounded-xl px-4 font-semibold text-sm active:scale-[0.98]"
					>
						<PlusIcon className="size-4" />
						{t("vocabulary.empty.addWord")}
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={onAddPhrase}
						className="h-10 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white px-4 font-medium text-[#172033] text-sm hover:bg-[#F5F7FA] active:scale-[0.98]"
					>
						<PlusIcon className="size-4 text-[#5B6478]" />
						{t("vocabulary.empty.addPhrase")}
					</Button>
				</div>
			</div>
		</Panel>
	);
}

export function LexiconFilteredEmpty({
	searchQuery,
	hasFilters,
	emptyTabKind,
	onAddForTab,
	onQuickAddQuery,
	onResetFilters,
}: {
	searchQuery: string;
	hasFilters: boolean;
	emptyTabKind?: "word" | "phrase";
	onAddForTab?: (kind: "word" | "phrase") => void;
	onQuickAddQuery: (query: string, kind: "word" | "phrase") => void;
	onResetFilters: () => void;
}) {
	const { t } = useTranslation("app");
	const trimmed = searchQuery.trim();
	const looksLikePhrase = /\s+/.test(trimmed);
	const canQuickAdd = trimmed.length >= 2 && /^[a-zA-Z\s'-]+$/.test(trimmed);

	const title = trimmed
		? t("vocabulary.empty.searchEmptyTitle", { query: trimmed })
		: emptyTabKind === "word"
			? t("vocabulary.empty.emptyWordsTitle")
			: emptyTabKind === "phrase"
				? t("vocabulary.empty.emptyPhrasesTitle")
				: t("vocabulary.empty.filteredTitle");

	const description = trimmed
		? t("vocabulary.empty.searchEmptyDescription")
		: emptyTabKind === "word"
			? t("vocabulary.empty.emptyWordsDescription")
			: emptyTabKind === "phrase"
				? t("vocabulary.empty.emptyPhrasesDescription")
				: t("vocabulary.empty.filteredDescription");

	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center border-t px-5 py-10 text-center",
				RULE,
			)}
		>
			<p className="font-semibold text-[#172033] text-sm">{title}</p>
			<p className="mt-1 max-w-[38ch] text-[#5B6478] text-sm leading-relaxed">
				{description}
			</p>

			<div className="mt-4 flex flex-wrap items-center justify-center gap-2">
				{emptyTabKind && onAddForTab ? (
					<button
						type="button"
						onClick={() => onAddForTab(emptyTabKind)}
						className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#EEF7FF] px-3.5 font-medium text-[#0062CC] text-xs outline-none transition-colors hover:bg-[#E1F1FF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<PlusIcon className="size-3.5" />
						{emptyTabKind === "word"
							? t("vocabulary.empty.addWord")
							: t("vocabulary.empty.addPhrase")}
					</button>
				) : null}

				{canQuickAdd ? (
					<button
						type="button"
						onClick={() =>
							onQuickAddQuery(trimmed, looksLikePhrase ? "phrase" : "word")
						}
						className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#EEF7FF] px-3.5 font-medium text-[#0062CC] text-xs outline-none transition-colors hover:bg-[#E1F1FF] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<PlusIcon className="size-3.5" />
						{looksLikePhrase
							? t("vocabulary.empty.addQueryAsPhrase", { query: trimmed })
							: t("vocabulary.empty.addQueryAsWord", { query: trimmed })}
					</button>
				) : null}

				{hasFilters ? (
					<button
						type="button"
						onClick={onResetFilters}
						className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3.5 font-medium text-[#172033] text-xs outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<RotateCcwIcon className="size-3.5 text-[#5B6478]" />
						{t("vocabulary.empty.resetFilters")}
					</button>
				) : null}
			</div>
		</div>
	);
}
