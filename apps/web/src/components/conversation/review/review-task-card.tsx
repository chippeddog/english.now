import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import {
	CheckCircleIcon,
	CheckIcon,
	ChevronDownIcon,
	MessagesIcon,
	MicIcon,
	SkipForwardIcon,
} from "@/components/ui/icons";
import {
	feedbackKind,
	messageIdForProblemFocus,
} from "@/lib/conversation-review-ui";
import { cn } from "@/lib/utils";
import type {
	ReviewAttempt,
	ReviewProblem,
	ReviewTask,
	SaveReviewResult,
} from "@/types/conversation-review";
import { GrammarIssueCard } from "./cards/grammar-issue-card";
import { PronunciationIssueCard } from "./cards/pronunciation-issue-card";
import { SavePhrase, VocabularyIssueCard } from "./cards/vocabulary-issue-card";
import { PracticeRecording } from "./practice-recording";
import { Listen } from "./report-audio";

export type TaskProps = {
	problem: ReviewProblem;
	task?: ReviewTask;
	attempt?: ReviewAttempt;
	onSave: (value: SaveReviewResult) => void;
	saving: boolean;
	sessionId: string;
	audioUrl?: string | null;
	onTranscript: (messageId: string) => void;
};

export function ReviewTaskCard(
	props: TaskProps & { open: boolean; onOpenChange: (open: boolean) => void },
) {
	const {
		problem,
		task,
		attempt,
		onSave,
		saving,
		sessionId,
		onTranscript,
		audioUrl,
	} = props;
	const { t } = useTranslation("app");
	const { open, onOpenChange: setOpen } = props;
	const [phrase, setPhrase] = useState(problem.suggestedText);
	const [draft, setDraft] = useState("");
	const kind = feedbackKind(problem);
	const messageId = messageIdForProblemFocus(problem);
	const practiceText = draft.trim() || phrase;
	const saveText =
		phrase === problem.suggestedText
			? task?.payload.phraseToSave || problem.suggestedText
			: phrase;
	const complete = attempt?.status === "completed";
	const save = (status: SaveReviewResult["status"]) => {
		if (!task) return;
		onSave({
			taskId: task.id,
			problemId: problem.id,
			type: task.type,
			status,
			result: { practiceText },
		});
	};
	return (
		<article
			id={`feedback-${problem.id}`}
			tabIndex={-1}
			className="scroll-mt-24 py-5 outline-none last:pb-0 focus-visible:ring-2 focus-visible:ring-[#0062CC]"
		>
			{kind === "pronunciation" ? (
				<PronunciationIssueCard {...props} />
			) : (
				<>
					{kind === "mistake" ? (
						<>
							<h3 className="mb-3 font-semibold text-[16px] tracking-tight">
								{problem.skillSubtype || t(`tutor.scores.${problem.type}`)}
							</h3>
							<GrammarIssueCard problem={problem} />
						</>
					) : (
						<VocabularyIssueCard
							problem={problem}
							phrase={phrase}
							onChange={setPhrase}
						/>
					)}
					{problem.explanation && (
						<p
							lang="en"
							dir="ltr"
							className="mt-3 text-[#5B6478] text-[15px] leading-relaxed"
						>
							{problem.explanation.replaceAll("**", "")}
						</p>
					)}
					<div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
						{task && (
							<button
								type="button"
								aria-expanded={open}
								onClick={() => setOpen(!open)}
								className={cn(
									"inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#EEF7FF] px-3.5 font-medium text-[#0062CC] text-sm hover:bg-[#DEEEFF]",
									complete && "bg-emerald-50 text-emerald-800",
								)}
							>
								{complete ? (
									<CheckCircleIcon className="size-4" />
								) : (
									<MicIcon className="size-4" />
								)}
								{t(attempt ? `report.${attempt.status}` : "report.practice")}
								<ChevronDownIcon
									className={cn("size-3.5", open && "rotate-180")}
								/>
							</button>
						)}
						{problem.type === "vocabulary" && (
							<SavePhrase sessionId={sessionId} text={saveText} />
						)}
						{messageId && (
							<button
								type="button"
								className="ms-auto inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-2 font-medium text-[#5B6478] text-sm hover:bg-[#F5F7FA] hover:text-[#0062CC]"
								onClick={() => onTranscript(messageId)}
							>
								<MessagesIcon className="size-4" />
								{t("report.transcript")}
							</button>
						)}
					</div>
					{open && task && (
						<div className="mt-3 rounded-2xl bg-[#F5F7FA] p-4">
							<p className="mb-3 text-[15px]">{t("report.repeat")}</p>
							{problem.practiceVariant === "personalize" && (
								<textarea
									value={draft}
									onChange={(e) => setDraft(e.target.value)}
									maxLength={300}
									aria-label={t("report.draft")}
									placeholder={t("report.draft")}
									className="mb-3 w-full rounded-xl border bg-white p-3"
								/>
							)}
							<div className="flex flex-wrap gap-2">
								<Listen
									id={`practice-${problem.id}`}
									text={practiceText}
									label={t("report.listenModel")}
									className="bg-white px-3"
								>
									{t("report.model")}
								</Listen>
								{audioUrl && (
									<Listen
										id={`original-${problem.id}`}
										text=""
										url={audioUrl}
										label={t("report.original")}
										className="bg-white px-3"
									>
										{t("report.original")}
									</Listen>
								)}
								<PracticeRecording
									disabled={saving}
									onPractice={() => {
										if (!complete) save("practiced");
									}}
								/>
							</div>
							<div className="mt-2 flex flex-wrap gap-4">
								<button
									type="button"
									className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 font-medium text-[#0062CC] text-sm"
									disabled={saving}
									onClick={() => {
										save(complete ? "practiced" : "completed");
										setOpen(false);
									}}
								>
									<CheckIcon className="size-4" />
									{t(complete ? "report.reopen" : "report.done")}
								</button>
								{!complete && attempt?.status !== "skipped" && (
									<button
										type="button"
										className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-[#5B6478] text-sm"
										disabled={saving}
										onClick={() => {
											save("skipped");
											setOpen(false);
										}}
									>
										<SkipForwardIcon className="size-4" />
										{t("report.skip")}
									</button>
								)}
							</div>
						</div>
					)}
				</>
			)}
		</article>
	);
}
