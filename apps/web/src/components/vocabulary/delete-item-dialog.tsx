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
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{t("vocabulary.itemRow.deleteTitle")}</AlertDialogTitle>
					<AlertDialogDescription>
						{itemLabel
							? t("vocabulary.itemRow.deleteDescription", { text: itemLabel })
							: t("vocabulary.itemRow.deleteDescriptionFallback")}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>{t("vocabulary.itemRow.cancel")}</AlertDialogCancel>
					<AlertDialogAction variant="destructive" onClick={onConfirm}>
						{t("vocabulary.itemRow.delete")}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
