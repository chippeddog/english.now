import { useTranslation } from "@english.now/i18n";
import type { ElementType, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { LayersIcon, SquarePenIcon, XIcon } from "@/components/ui/icons";
import { useIsMobileSheet } from "@/hooks/use-is-mobile-sheet";
import { cn } from "@/lib/utils";
import type { ClipControls } from "./card-example";
import { CardAnswer, CardLabel } from "./learning-card";
import { formatReviewTimeLabel } from "./lexicon-item-row";
import MasteryIndicator from "./mastery-indicator";
import { isReviewDue, itemToFlashcard, type VocabItem } from "./types";

type CardPreviewProps = {
	item: VocabItem;
	audio: ClipControls;
	onEdit: (item: VocabItem) => void;
	onPractice: (item: VocabItem) => void;
};

/** One dialog for the whole list: a closed drawer in every row is not free. */
export default function CardPreviewDialog({
	open,
	onOpenChange,
	item,
	trigger,
	...cardProps
}: Omit<CardPreviewProps, "item"> & {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Kept after closing, so the card stays visible while it animates out. */
	item: VocabItem | null;
	trigger: RefObject<HTMLElement | null>;
}) {
	const isMobile = useIsMobileSheet(open);
	const rootProps = { open: open && item !== null, onOpenChange };
	const contentProps = {
		"aria-describedby": undefined,
		onCloseAutoFocus: (event: Event) => {
			event.preventDefault();
			// Editing or practising has already moved focus to its own dialog.
			if (document.activeElement?.closest('[role="dialog"]')) return;
			trigger.current?.focus({ preventScroll: true });
		},
	};
	const renderCard = (title: ElementType) =>
		item ? (
			<CardPreview
				{...cardProps}
				item={item}
				title={title}
				onClose={() => onOpenChange(false)}
			/>
		) : null;

	if (isMobile) {
		return (
			<Drawer {...rootProps} autoFocus>
				<DrawerContent
					{...contentProps}
					className="mx-auto w-full max-w-lg pb-[env(safe-area-inset-bottom)]"
				>
					{renderCard(DrawerTitle)}
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<Dialog {...rootProps}>
			<DialogContent
				{...contentProps}
				showCloseButton={false}
				className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden bg-white p-0 sm:max-w-[34rem]"
			>
				{renderCard(DialogTitle)}
			</DialogContent>
		</Dialog>
	);
}

function CardPreview({
	item,
	audio,
	title,
	onEdit,
	onPractice,
	onClose,
}: CardPreviewProps & { title: ElementType; onClose: () => void }) {
	const { t } = useTranslation(["app", "common"]);
	const card = itemToFlashcard(item);
	const due = isReviewDue(item);
	const scheduleLabel = formatReviewTimeLabel(t, item.nextReviewAt, item.isDue);

	return (
		<>
			<div className="flex shrink-0 items-center gap-1 py-3 ps-5 pe-3 text-sm sm:ps-7 sm:pe-5">
				<CardLabel card={card} />
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label={t("vocabulary.itemRow.edit")}
					title={t("vocabulary.itemRow.edit")}
					className="ms-auto size-11 cursor-pointer rounded-full text-[#5B6478] hover:bg-[#F5F7FA]"
					onClick={() => {
						onEdit(item);
						onClose();
					}}
				>
					<SquarePenIcon className="size-[18px]" />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label={t("actions.close", { ns: "common" })}
					className="size-11 cursor-pointer rounded-full text-[#5B6478] hover:bg-[#F5F7FA]"
					onClick={onClose}
				>
					<XIcon className="size-5" />
				</Button>
			</div>
			<div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-2 pb-6 text-center sm:px-7 sm:pb-7">
				<CardAnswer card={card} audio={audio} title={title} />
			</div>
			<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-[rgba(23,32,51,0.08)] border-t px-5 py-4 sm:px-7">
				<div className="flex items-center gap-2">
					<span aria-hidden>
						<MasteryIndicator mastery={item.mastery} isDue={due} />
					</span>
					<div className="text-sm">
						<p className="font-medium text-[#172033]">
							{t(`vocabulary.mastery.${item.mastery}`)}
						</p>
						{item.mastery !== "new" && scheduleLabel ? (
							<p
								className={cn(
									"text-xs",
									due ? "text-[#9A4506]" : "text-[#5B6478]",
								)}
							>
								{scheduleLabel}
							</p>
						) : null}
					</div>
				</div>
				<Button
					type="button"
					variant="cobalt"
					onClick={() => {
						onPractice(item);
						onClose();
					}}
					className="h-auto min-h-11 whitespace-normal rounded-xl min-[360px]:has-[>svg]:px-4"
				>
					<LayersIcon className="size-[18px]" />
					{t("vocabulary.detail.practiceCard")}
				</Button>
			</div>
		</>
	);
}
