import type { CallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useMemo } from "react";
import { ChevronRightIcon } from "@/components/ui/icons";
import { highlightsForUserMessage } from "@/lib/conversation-review-ui";
import { cn } from "@/lib/utils";
import type {
	ReviewProblem,
	ReviewResponse,
} from "@/types/conversation-review";
import { Listen } from "./report-audio";
import { TranscriptHighlightedText } from "./transcript-highlighted-text";

export function TranscriptReviewRail({
	tutor,
	messages,
	problems,
	onFeedback,
}: {
	tutor: CallTutor;
	messages: ReviewResponse["messages"];
	problems: ReviewProblem[];
	onFeedback: (id: string) => void;
}) {
	const { t } = useTranslation("app");
	const userIds = useMemo(
		() => new Set(messages.filter((m) => m.role === "user").map((m) => m.id)),
		[messages],
	);
	return (
		<section
			aria-label={t("tutor.transcript")}
			className="space-y-5 rounded-3xl bg-white p-4 ring-1 ring-[#172033]/[0.06] sm:p-7"
		>
			{messages.length === 0 && (
				<p className="py-8 text-center text-[#5B6478]">
					{t("tutor.noTranscript")}
				</p>
			)}
			{messages.map((message) => {
				const user = message.role === "user";
				const highlights = user
					? highlightsForUserMessage(
							problems,
							message.id,
							message.content,
							userIds,
						)
					: [];
				const linked = [
					...new Map(highlights.map((h) => [h.problemId, h.kind])),
				];
				return (
					<article
						key={message.id}
						id={`turn-${message.id}`}
						tabIndex={-1}
						className={cn(
							"flex scroll-mt-24 flex-col items-start rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#0062CC]",
							user && "items-end",
						)}
					>
						<div className="mb-1.5 flex items-center gap-2 font-medium text-[#5B6478] text-sm">
							{!user && (
								<img
									src={`/images/home/tutor-${tutor.id}.jpg`}
									alt=""
									className="size-6 rounded-full object-cover object-top"
								/>
							)}
							{user ? t("tutor.you") : tutor.name}
						</div>
						<div
							className={cn(
								"flex max-w-[94%] items-center gap-2 sm:max-w-[88%]",
								user && "flex-row-reverse",
							)}
						>
							<p
								lang="en"
								dir="ltr"
								className={cn(
									"min-w-0 whitespace-pre-wrap rounded-[18px] px-4 py-3 text-[16px] leading-relaxed [overflow-wrap:anywhere]",
									user
										? "rounded-br-md bg-[#0062CC] text-white"
										: "rounded-bl-md bg-[#F0F2F6] text-[#172033]",
								)}
							>
								<TranscriptHighlightedText
									text={message.content}
									highlights={highlights}
								/>
							</p>
							{(message.audioUrl || !user) && (
								<Listen
									id={message.id}
									url={message.audioUrl}
									text={message.content}
									label={t(user ? "tutor.yourRecording" : "tutor.listen")}
									className="bg-transparent text-[#5B6478]"
								/>
							)}
						</div>
						{linked.length > 0 && (
							<div className="mt-1 flex flex-wrap justify-end gap-x-3">
								{linked.map(([id, kind]) => (
									<button
										key={id}
										type="button"
										onClick={() => onFeedback(id)}
										className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl px-1.5 font-medium text-[#0062CC] text-sm hover:bg-[#EEF7FF]"
									>
										{kind === "mistake"
											? problems.find((p) => p.id === id)?.skillSubtype ||
												t("report.correction")
											: kind === "rephrase"
												? t("report.native")
												: t("tutor.scores.pronunciation")}
										<ChevronRightIcon className="size-4 rtl:rotate-180" />
									</button>
								))}
							</div>
						)}
					</article>
				);
			})}
		</section>
	);
}
