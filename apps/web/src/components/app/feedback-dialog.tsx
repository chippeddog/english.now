import * as Sentry from "@sentry/tanstackstart-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";

export function FeedbackDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { data: session } = authClient.useSession();
	const [comments, setComments] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const message = comments.trim();

		if (!message) {
			toast.error("Please enter your feedback first.");
			return;
		}

		if (!Sentry.isEnabled()) {
			toast.error("Feedback is unavailable right now.");
			return;
		}

		setIsSubmitting(true);

		try {
			const eventId = Sentry.captureMessage("User Feedback");

			Sentry.captureFeedback({
				associatedEventId: eventId,
				email: session?.user.email ?? undefined,
				message,
				name: session?.user.name ?? undefined,
				source: "sidebar",
			});

			setComments("");
			onOpenChange(false);
			toast.success("Thanks for your feedback!");
		} catch {
			toast.error("Failed to send feedback.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<form onSubmit={handleSubmit} className="space-y-4">
					<DialogHeader>
						<DialogTitle>Leave feedback</DialogTitle>
						<DialogDescription>
							Tell us what worked, what did not, or what you would like to see
							next.
						</DialogDescription>
					</DialogHeader>
					<Textarea
						value={comments}
						onChange={(event) => setComments(event.target.value)}
						placeholder="Share your feedback..."
						className="min-h-32 resize-none"
					/>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting || !comments.trim()}>
							{isSubmitting ? "Sending..." : "Send feedback"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
