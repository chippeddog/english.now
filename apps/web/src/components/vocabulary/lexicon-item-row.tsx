import { useTranslation } from "@english.now/i18n";
import type { TFunction } from "i18next";
import {
	Loader2,
	MoreHorizontalIcon,
	Pencil,
	Play,
	Square,
	Trash2,
	Volume2,
} from "lucide-react";
import { useState } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import DeleteItemDialog from "./delete-item-dialog";
import MasteryIndicator from "./mastery-indicator";
import { isItemReadyForReview, type VocabItem } from "./types";
import type { PlayVocabularyClipInput } from "./use-vocabulary-audio";

export function formatReviewTimeLabel(
	t: TFunction<"app">,
	nextReviewAt?: string | null,
	isDue?: boolean,
): string | null {
	if (isDue) return t("vocabulary.itemRow.dueNow");
	if (!nextReviewAt) return null;

	const dueAt = new Date(nextReviewAt);
	const diffMs = dueAt.getTime() - Date.now();

	if (diffMs <= 0) return t("vocabulary.itemRow.dueNow");

	const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
	if (diffHours < 24) {
		return t("vocabulary.itemRow.inHours", { count: diffHours });
	}

	const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
	if (diffDays === 1) return t("vocabulary.itemRow.tomorrow");
	return t("vocabulary.itemRow.inDays", { count: diffDays });
}

export interface LexiconItemRowProps {
	item: VocabItem;
	showKindTag: boolean;
	activeAudioId: string | null;
	loadingAudioId: string | null;
	onPlayAudio: (clip: PlayVocabularyClipInput) => void;
	onPracticeSingle: () => void;
	onEdit: () => void;
	onDelete: () => void;
}

export default function LexiconItemRow({
	item,
	showKindTag,
	activeAudioId,
	loadingAudioId,
	onPlayAudio,
	onPracticeSingle,
	onEdit,
	onDelete,
}: LexiconItemRowProps) {
	const { t } = useTranslation("app");
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

	const mainAudioId = `item-${item.kind}-${item.id}`;
	const isMainPlaying = activeAudioId === mainAudioId;
	const isMainLoading = loadingAudioId === mainAudioId;

	const primaryGloss =
		item.kind === "word"
			? (item.translation ?? item.definition)
			: (item.translation ?? item.meaning);

	const ready = isItemReadyForReview(item);
	const isDueReview = item.mastery !== "new" && ready;
	const scheduleLabel = formatReviewTimeLabel(t, item.nextReviewAt, item.isDue);

	return (
		<li className="list-none">
			<div className="flex items-center gap-2.5 px-3.5 py-3 transition-colors duration-150 hover:bg-[#FAFBFD] sm:gap-3 sm:px-4">
				<button
					type="button"
					onClick={() =>
						onPlayAudio({
							id: mainAudioId,
							text: item.primaryText,
							audioUrl: item.audioUrl,
						})
					}
					aria-label={
						isMainPlaying
							? t("vocabulary.detail.stopAudio")
							: t("vocabulary.detail.listen", { text: item.primaryText })
					}
					aria-pressed={isMainPlaying}
					className={cn(
						"flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] outline-none transition-colors duration-150 focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] active:scale-[0.96]",
						isMainPlaying
							? "bg-[#EEF7FF] text-[#0062CC] ring-1 ring-[#28A4FE]/25 ring-inset"
							: "bg-[#F5F7FA] text-[#5B6478] hover:bg-[#EEF7FF] hover:text-[#0062CC]",
					)}
				>
					{isMainLoading ? (
						<Loader2 className="size-4 motion-safe:animate-spin" />
					) : isMainPlaying ? (
						<Square className="size-3.5 fill-current" />
					) : (
						<Volume2 className="size-4" />
					)}
				</button>

				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
						<span
							lang="en"
							dir="ltr"
							className="font-semibold text-[#172033] text-[15px] leading-snug tracking-[-0.01em]"
						>
							{item.primaryText}
						</span>
						{item.ipa ? (
							<span
								lang="en"
								dir="ltr"
								className="text-[#8892A4] text-xs leading-none"
							>
								{item.ipa}
							</span>
						) : null}
						{showKindTag && item.kind === "phrase" ? (
							<span className="inline-flex h-5 items-center rounded-md bg-[#F5F7FA] px-1.5 font-medium text-[#5B6478] text-[11px]">
								{t("vocabulary.detail.phraseTag")}
							</span>
						) : null}
					</div>
					{primaryGloss ? (
						<p className="mt-0.5 line-clamp-1 text-[#5B6478] text-sm leading-snug">
							{primaryGloss}
						</p>
					) : null}
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{!isDueReview && item.mastery !== "new" && scheduleLabel ? (
						<span className="hidden text-[#8892A4] text-xs tabular-nums sm:inline">
							{scheduleLabel}
						</span>
					) : null}

					<MasteryIndicator mastery={item.mastery} isDue={isDueReview} />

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
						<DropdownMenuContent
							align="end"
							className="rounded-xl border-[rgba(23,32,51,0.09)] p-1 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]"
						>
							<DropdownMenuItem
								onSelect={onPracticeSingle}
								className="cursor-pointer rounded-lg text-[#172033]"
							>
								<Play className="size-3.5" />
								{t("vocabulary.detail.practiceCard")}
							</DropdownMenuItem>
							<DropdownMenuItem
								onSelect={onEdit}
								className="cursor-pointer rounded-lg text-[#172033]"
							>
								<Pencil className="size-3.5" />
								{t("vocabulary.itemRow.edit")}
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								variant="destructive"
								onSelect={() => setDeleteDialogOpen(true)}
								className="cursor-pointer rounded-lg"
							>
								<Trash2 className="size-3.5" />
								{t("vocabulary.itemRow.delete")}
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>

			<DeleteItemDialog
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
				itemLabel={item.primaryText}
				onConfirm={onDelete}
			/>
		</li>
	);
}

const SKELETON_KEYS = ["vs-1", "vs-2", "vs-3", "vs-4", "vs-5", "vs-6"] as const;

export function LexiconListSkeleton({ count = 6 }: { count?: number }) {
	return (
		<div className="divide-y divide-[rgba(23,32,51,0.06)] border-[rgba(23,32,51,0.08)] border-t">
			{SKELETON_KEYS.slice(0, count).map((key) => (
				<div
					key={key}
					className="flex items-center justify-between gap-3 px-4 py-3"
				>
					<div className="flex min-w-0 flex-1 items-center gap-3">
						<Skeleton className="size-9 shrink-0 rounded-[10px]" />
						<div className="min-w-0 flex-1 space-y-1.5">
							<div className="flex items-center gap-2">
								<Skeleton className="h-4 w-28 rounded" />
								<Skeleton className="h-3.5 w-14 rounded" />
							</div>
							<Skeleton className="h-3.5 w-44 rounded" />
						</div>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						<Skeleton className="size-5 rounded-full" />
					</div>
				</div>
			))}
		</div>
	);
}
