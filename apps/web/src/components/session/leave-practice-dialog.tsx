import { useNavigate } from "@tanstack/react-router";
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

export default function LeavePracticeDialog({
	leaveDialogOpen,
	setLeaveDialogOpen,
}: {
	leaveDialogOpen: boolean;
	setLeaveDialogOpen: (open: boolean) => void;
}) {
	const navigate = useNavigate();

	return (
		<AlertDialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Leave practice?</AlertDialogTitle>
					<AlertDialogDescription>
						You can leave this session now and continue it later from the home
						page.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Continue</AlertDialogCancel>
					<AlertDialogAction onClick={() => navigate({ to: "/dashboard" })}>
						Leave for now
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
