import { useTranslation } from "react-i18next";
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

export type DeleteSessionTarget = {
	id: string;
	type: "conversation" | "pronunciation" | "grammar";
	title: string;
};

type DeleteSessionDialogProps = {
	target: DeleteSessionTarget | null;
	isPending: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: (target: DeleteSessionTarget) => void;
};

export default function DeleteSessionDialog({
	target,
	isPending,
	onOpenChange,
	onConfirm,
}: DeleteSessionDialogProps) {
	const { t } = useTranslation("app");

	return (
		<AlertDialog open={target !== null} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{t("practice.deleteSession")}</AlertDialogTitle>
					<AlertDialogDescription>
						{t("practice.deleteConfirmation", {
							title: target?.title,
						})}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>{t("practice.cancel")}</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={isPending}
						onClick={() => {
							if (target) {
								onConfirm(target);
							}
						}}
					>
						{isPending ? t("practice.deleting") : t("practice.delete")}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
