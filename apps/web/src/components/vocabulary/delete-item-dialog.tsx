import { useTranslation } from "@english.now/i18n";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DeleteItemDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
	itemLabel?: string;
};

export default function DeleteItemDialog({
	open,
	onOpenChange,
	onConfirm,
	itemLabel,
}: DeleteItemDialogProps) {
	const { t } = useTranslation("app");

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent className="w-full max-w-sm rounded-3xl border-[rgba(23,32,51,0.08)] p-6">
				<AlertDialogHeader>
					<AlertDialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] tracking-[-0.025em]">
						{t("vocabulary.itemRow.deleteTitle")}
					</AlertDialogTitle>
					<AlertDialogDescription className="text-[#5B6478] text-sm leading-relaxed">
						{itemLabel
							? t("vocabulary.itemRow.deleteDescription", { text: itemLabel })
							: t("vocabulary.itemRow.deleteDescriptionFallback")}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter className="mt-2">
					<AlertDialogCancel
						variant="outline"
						className="cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] text-sm hover:bg-[#F5F7FA]"
					>
						{t("vocabulary.itemRow.cancel")}
					</AlertDialogCancel>
					<AlertDialogAction
						className="cursor-pointer rounded-xl font-medium text-sm"
						variant="destructive"
						onClick={onConfirm}
					>
						{t("vocabulary.itemRow.delete")}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
