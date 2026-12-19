import { useTranslation } from "@english.now/i18n";
import type { TFunction } from "i18next";
import { Layers, SquarePen } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisIcon, TrashIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ListenButton } from "./card-example";
import CardPreview from "./card-preview";
import DeleteItemDialog from "./delete-item-dialog";
import MasteryIndicator from "./mastery-indicator";
import { isReviewDue, type VocabItem } from "./types";
import type { useVocabularyAudio } from "./use-vocabulary-audio";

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
	audio: ReturnType<typeof useVocabularyAudio>;
	onPracticeSingle: () => void;
	onEdit: () => void;
	onDelete: () => void;
}

export default function LexiconItemRow({
	item,
	showKindTag,
	audio,
	onPracticeSingle,
	onEdit,
	onDelete,
}: LexiconItemRowProps) {
	const { t } = useTranslation("app");
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

	const definition = item.kind === "word" ? item.definition : item.meaning;
	const isDueReview = isReviewDue(item);
	const scheduleLabel = formatReviewTimeLabel(t, item.nextReviewAt, item.isDue);
	const status =
		item.mastery === "new"
			? t("vocabulary.mastery.new")
			: isDueReview
				? t("vocabulary.itemRow.dueShort")
				: scheduleLabel;

	return (
		<li className="list-none">
			<div className="flex items-center gap-2 px-2.5 transition-colors hover:bg-[#FAFBFD] sm:gap-3 sm:px-4">
				<ListenButton
					audio={audio}
					clip={{
						id: `item-${item.kind}-${item.id}`,
						text: item.primaryText,
						audioUrl: item.audioUrl,
					}}
					className="size-10 rounded-xl bg-[#F5F7FA] text-[#5B6478] hover:bg-[#EEF7FF] hover:text-[#0062CC]"
				/>
				<Dialog onOpenChange={audio.stop}>
					<DialogTrigger asChild>
						<button
							type="button"
							className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl py-3.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-[#0062CC]"
						>
							<span className="min-w-0 flex-1">
								<span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<span
										lang="en"
										dir="ltr"
										className="font-semibold text-[#172033] text-[15px] leading-snug tracking-[-0.01em] [overflow-wrap:anywhere]"
									>
										{item.primaryText}
									</span>
									{item.ipa ? (
										<span
											dir="ltr"
											lang="en"
											className="hidden text-[#5B6478] text-xs [overflow-wrap:anywhere] sm:inline"
										>
											{item.ipa}
										</span>
									) : null}
									{showKindTag && item.kind === "phrase" ? (
										<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#5B6478] text-[11px]">
											{t("vocabulary.detail.phraseTag")}
										</span>
									) : null}
								</span>
								<span className="mt-0.5 line-clamp-1 text-[#5B6478] text-sm leading-snug [overflow-wrap:anywhere]">
									<bdi>{item.translation || definition}</bdi>
								</span>
							</span>
							<span className="flex shrink-0 items-center gap-1.5">
								<span
									className={cn(
										"text-xs tabular-nums",
										isDueReview
											? "font-medium text-[#9A4506]"
											: "text-[#5B6478]",
										!item.isDue && "hidden sm:inline",
									)}
								>
									{status}
								</span>
								<MasteryIndicator mastery={item.mastery} isDue={isDueReview} />
							</span>
						</button>
					</DialogTrigger>
					<DialogContent
						showCloseButton={false}
						aria-describedby={undefined}
						className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden bg-white p-0 sm:max-w-[34rem]"
					>
						<CardPreview
							item={item}
							audio={audio}
							scheduleLabel={scheduleLabel}
							onEdit={onEdit}
							onPractice={onPracticeSingle}
						/>
					</DialogContent>
				</Dialog>
				<div className="shrink-0">
					<DropdownMenu modal={false}>
						<DropdownMenuTrigger asChild>
							<button
								type="button"
								aria-label={`${t("nav.more")} — ${item.primaryText}`}
								className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#5B6478] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-2 focus-visible:ring-[#0062CC] data-[state=open]:bg-[#EEF7FF] data-[state=open]:text-[#0062CC]"
							>
								<EllipsisIcon variant="filled" className="size-5" />
							</button>
						</DropdownMenuTrigger>
						<DropdownMenuContent
							align="end"
							className="min-w-44 rounded-2xl border-[rgba(23,32,51,0.09)] p-1.5 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]"
						>
							<DropdownMenuItem
								onSelect={onPracticeSingle}
								className="min-h-10 cursor-pointer gap-2.5 rounded-[10px] px-2.5 focus:bg-[#F5F7FA]"
							>
								<Layers className="size-4" />
								{t("vocabulary.detail.practiceCard")}
							</DropdownMenuItem>
							<DropdownMenuItem
								onSelect={onEdit}
								className="min-h-10 cursor-pointer gap-2.5 rounded-[10px] px-2.5 focus:bg-[#F5F7FA]"
							>
								<SquarePen className="size-4" />
								{t("vocabulary.itemRow.edit")}
							</DropdownMenuItem>
							<DropdownMenuSeparator className="mx-2 bg-[rgba(23,32,51,0.08)]" />
							<DropdownMenuItem
								variant="destructive"
								onSelect={() => setDeleteDialogOpen(true)}
								className="min-h-10 cursor-pointer gap-2.5 rounded-[10px] px-2.5"
							>
								<TrashIcon className="size-4" />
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
