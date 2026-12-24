import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { CheckIcon, FlagIcon, LoaderIcon } from "@/components/ui/icons";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

type ReportSessionType =
	| "conversation"
	| "pronunciation"
	| "lesson"
	| "grammar";

const ISSUE_CATEGORIES: Record<
	ReportSessionType,
	readonly { id: string; label: string }[]
> = {
	conversation: [
		{ id: "audio", label: "Audio issues" },
		{ id: "response", label: "Incorrect AI response" },
		{ id: "translation", label: "Translation problem" },
		{ id: "ui", label: "UI / display bug" },
		{ id: "other", label: "Other" },
	],
	pronunciation: [
		{ id: "audio", label: "Audio issues" },
		{ id: "translation", label: "Translation problem" },
		{ id: "ui", label: "UI / display bug" },
		{ id: "other", label: "Other" },
	],
	lesson: [
		{ id: "content", label: "Lesson content issue" },
		{ id: "exercise", label: "Exercise problem" },
		{ id: "explanation", label: "Explanation is confusing" },
		{ id: "ui", label: "UI / display bug" },
		{ id: "other", label: "Other" },
	],
	grammar: [
		{ id: "question", label: "Question is wrong" },
		{ id: "answer", label: "Answer is wrong" },
		{ id: "explanation", label: "Explanation is confusing" },
		{ id: "ui", label: "UI / display bug" },
		{ id: "other", label: "Other" },
	],
};

export default function ReportIssueDialog({
	sessionId,
	sessionType,
	onOpenChange,
}: {
	onOpenChange?: (open: boolean) => void;
	sessionId: string;
	sessionType: ReportSessionType;
}) {
	const trpc = useTRPC();
	const [flagOpen, setFlagOpen] = useState(false);
	const [selectedCategory, setSelectedCategory] = useState<string>("");
	const [feedbackText, setFeedbackText] = useState("");
	const [submitted, setSubmitted] = useState(false);

	const submitReport = useMutation(
		trpc.issueReport.submit.mutationOptions({
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	const handleSubmitFeedback = async () => {
		if (!selectedCategory) return;
		try {
			await submitReport.mutateAsync({
				sessionId,
				sessionType,
				category: selectedCategory,
				description: feedbackText || undefined,
			});
			setSubmitted(true);
		} catch (err) {
			console.error("Failed to submit feedback:", err);
		}
	};
	return (
		<Dialog
			open={flagOpen}
			onOpenChange={(open) => {
				setFlagOpen(open);
				onOpenChange?.(open);
				if (!open) {
					setSelectedCategory("");
					setFeedbackText("");
					setSubmitted(false);
				}
			}}
		>
			<DialogTrigger asChild>
				<Button
					aria-label="Report an issue"
					variant="ghost"
					size="icon"
					className="rounded-xl xl:size-11"
				>
					<FlagIcon className="size-4 xl:size-5" />
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				{submitted ? (
					<div className="flex flex-col items-center gap-3 py-8">
						<div className="flex size-10 items-center justify-center rounded-full border border-[#C6F64D] bg-radial from-[#EFFF9B] to-[#D8FF76]">
							<CheckIcon className="size-5 text-lime-700" />
						</div>
						<p className="font-medium text-zinc-900">
							Thanks for your feedback!
						</p>
					</div>
				) : (
					<>
						<DialogHeader>
							<DialogTitle>Report an issue</DialogTitle>
							<DialogDescription>
								Let us know what went wrong so we can improve the experience.
							</DialogDescription>
						</DialogHeader>
						<div className="flex flex-col gap-4 py-2">
							<div className="flex flex-wrap gap-2">
								{ISSUE_CATEGORIES[sessionType].map((cat) => (
									<button
										key={cat.id}
										type="button"
										onClick={() => setSelectedCategory(cat.id)}
										className={cn(
											"rounded-xl border px-3 py-1.5 text-sm transition-colors",
											selectedCategory === cat.id
												? "bg-linear-to-t from-[#202020] to-[#2F2F2F] text-white"
												: "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50",
										)}
									>
										{cat.label}
									</button>
								))}
							</div>
							<Textarea
								placeholder="Describe the issue (optional)..."
								value={feedbackText}
								onChange={(e) => setFeedbackText(e.target.value)}
								className="min-h-24 resize-none rounded-xl"
							/>
						</div>
						<DialogFooter className="mt-3">
							<DialogClose asChild>
								<Button
									variant="ghost"
									className="flex-1 rounded-xl italic sm:flex-none"
								>
									Cancel
								</Button>
							</DialogClose>
							<Button
								onClick={handleSubmitFeedback}
								disabled={!selectedCategory || submitReport.isPending}
								className="relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white italic shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] outline-none backdrop-blur transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)] dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none"
							>
								{submitReport.isPending ? (
									<LoaderIcon className="size-4 animate-spin" />
								) : (
									"Submit"
								)}
							</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
