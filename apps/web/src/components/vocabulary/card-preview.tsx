import { useTranslation } from "@english.now/i18n";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogTitle } from "@/components/ui/dialog";
import { LayersIcon, SquarePenIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { ClipControls } from "./card-example";
import { CardAnswer, CardLabel } from "./learning-card";
import MasteryIndicator from "./mastery-indicator";
import { isReviewDue, itemToFlashcard, type VocabItem } from "./types";

export default function CardPreview({
	item,
	audio,
	scheduleLabel,
	onEdit,
	onPractice,
}: {
	item: VocabItem;
	audio: ClipControls;
	scheduleLabel: string | null;
	onEdit: () => void;
	onPractice: () => void;
}) {
	const { t } = useTranslation(["app", "common"]);
	const card = itemToFlashcard(item);
	const due = isReviewDue(item);

	return (
		<>
			<div className="flex shrink-0 items-center gap-1 py-3 ps-5 pe-3 text-sm sm:ps-7 sm:pe-5">
				<CardLabel card={card} />
				<DialogClose asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-label={t("vocabulary.itemRow.edit")}
						title={t("vocabulary.itemRow.edit")}
						className="ms-auto size-11 cursor-pointer rounded-full text-[#5B6478] hover:bg-[#F5F7FA]"
						onClick={onEdit}
					>
						<SquarePenIcon className="size-[18px]" />
					</Button>
				</DialogClose>
				<DialogClose asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-label={t("actions.close", { ns: "common" })}
						className="size-11 cursor-pointer rounded-full text-[#5B6478] hover:bg-[#F5F7FA]"
					>
						<XIcon className="size-5" />
					</Button>
				</DialogClose>
			</div>
			<div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-2 pb-6 text-center sm:px-7 sm:pb-7">
				<CardAnswer card={card} audio={audio} title={DialogTitle} />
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
				<DialogClose asChild>
					<Button
						type="button"
						onClick={onPractice}
						className="h-auto min-h-11 max-w-full cursor-pointer whitespace-normal rounded-xl bg-[#0062CC] font-semibold text-white hover:bg-[#0056B3] min-[360px]:has-[>svg]:px-4"
					>
						<LayersIcon className="size-[18px]" />
						{t("vocabulary.detail.practiceCard")}
					</Button>
				</DialogClose>
			</div>
		</>
	);
}
