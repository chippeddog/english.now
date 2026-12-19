import { getCallTutor } from "@english.now/api/services/call-tutors";
import { getConversationSessionMeta } from "@english.now/api/services/conversation-mode";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	LoaderIcon,
	LockIcon,
	PlusIcon,
} from "@/components/ui/icons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	anchorFeedback,
	groupFeedback,
	messageIdForProblemFocus,
} from "@/lib/conversation-review-ui";
import { cn } from "@/lib/utils";
import type {
	ReviewProblem,
	ReviewResponse,
} from "@/types/conversation-review";
import { useTRPC } from "@/utils/trpc";
import { ReviewSection } from "./primitives/issue-card-shell";
import { SpeechSummary } from "./pronunciation-phoneme-drill";
import { ReportAudio } from "./report-audio";
import { ReviewTaskCard } from "./review-task-card";
import { ScoreSummary, SessionHeading } from "./session-summary";
import { TranscriptReviewRail } from "./transcript-review-rail";

export function ConversationReviewScreen({
	session,
	messages,
	feedback,
	error,
	retrying,
	onRetry,
}: {
	session: ReviewResponse["session"];
	messages: ReviewResponse["messages"];
	feedback?: ReviewResponse;
	error: boolean;
	retrying: boolean;
	onRetry: () => void;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const { openDialog } = useUpgradeDialog();
	const [page, setPage] = useState("report");
	const [expanded, setExpanded] = useState(false);
	const [practiceId, setPracticeId] = useState<string>();
	const root = useRef<HTMLDivElement>(null);
	const sessionId = session.id;
	const tutor = getCallTutor(session.tutorId);
	const meta = getConversationSessionMeta(session);
	const failed =
		error ||
		feedback?.reviewStatus === "failed" ||
		(feedback?.reviewStatus === "completed" && !feedback.review);
	const ready =
		feedback?.reviewStatus === "completed" && !failed ? feedback.review : null;
	const tooShort = ready?.availability === "not_enough_messages";
	const review = tooShort ? null : ready;
	const pending = !failed && !ready;
	const transcript = useMemo(
		() =>
			messages.filter(
				(m) =>
					(m.role === "assistant" || m.role === "user") && m.content.trim(),
			),
		[messages],
	);
	const problems = useMemo(
		() => anchorFeedback(review?.problems ?? [], transcript),
		[review, transcript],
	);
	const groups = useMemo(() => groupFeedback(problems), [problems]);
	const taskMap = useMemo(
		() => new Map(review?.tasks.map((task) => [task.problemId, task])),
		[review],
	);
	const attemptMap = useMemo(
		() =>
			new Map(feedback?.attempts.map((attempt) => [attempt.taskId, attempt])),
		[feedback],
	);
	const recordings = useMemo(
		() => new Map(transcript.map((m) => [m.id, m.audioUrl])),
		[transcript],
	);
	const hidden =
		!!review &&
		!!feedback?.reportAccess.locked &&
		review.stats.totalProblems > problems.length;
	const saveTask = useMutation(
		trpc.conversation.saveReviewTaskResult.mutationOptions({
			scope: { id: sessionId },
			onSuccess: (result) =>
				queryClient.setQueryData(
					trpc.conversation.getReview.queryKey({ sessionId }),
					result,
				),
			onError: () => toast.error(t("report.saveError")),
		}),
	);

	const exercises = [
		...groups.mistakes,
		...groups.extra,
		...groups.rephrases,
		...groups.pronunciation,
		...groups.phrases,
	].flatMap((problem) => {
		const task = taskMap.get(problem.id);
		if (!task) return [];
		const status = attemptMap.get(task.id)?.status;
		return status === "completed" ? [] : [{ problemId: problem.id, status }];
	});
	const next = exercises.find((e) => e.status !== "skipped") ?? exercises[0];

	function startPractice() {
		if (!next) return;
		setPracticeId(next.problemId);
		navigate("report", `feedback-${next.problemId}`);
	}

	function navigate(next: string, target?: string) {
		if (
			next === "report" &&
			target &&
			groups.extra.some((p) => target === `feedback-${p.id}`)
		)
			setExpanded(true);
		setPage(next);
		requestAnimationFrame(() => {
			const element = target ? document.getElementById(target) : null;
			element?.focus({ preventScroll: true });
			(element ?? root.current)?.scrollIntoView({
				block: element ? "center" : "start",
			});
		});
	}
	const showTranscript = (id: string) => navigate("transcript", `turn-${id}`);
	function card(problem: ReviewProblem) {
		const task = taskMap.get(problem.id);
		return (
			<ReviewTaskCard
				key={problem.id}
				sessionId={sessionId}
				open={practiceId === problem.id}
				onOpenChange={(open) => setPracticeId(open ? problem.id : undefined)}
				problem={problem}
				task={task}
				attempt={task && attemptMap.get(task.id)}
				saving={saveTask.isPending && saveTask.variables?.taskId === task?.id}
				onSave={(input) => saveTask.mutate({ sessionId, ...input })}
				audioUrl={recordings.get(messageIdForProblemFocus(problem) ?? "")}
				onTranscript={showTranscript}
			/>
		);
	}
	const mistakesTitle =
		groups.mistakes.length === 3 ? t("report.topThree") : t("report.mistakes");
	const sections = [
		{
			id: "mistakes",
			title: mistakesTitle,
			show: groups.mistakes.length > 0,
		},
		{
			id: "native",
			title: t("report.rephrases"),
			show: groups.rephrases.length > 0,
		},
		{
			id: "speech",
			title: t("tutor.scores.pronunciation"),
			show: !!review?.speech || groups.pronunciation.length > 0,
		},
	].filter((s) => s.show);
	const hasSummary =
		review &&
		(review.overallScore != null ||
			Object.values(review.scores).some((s) => s != null) ||
			review.strength);
	return (
		<Tabs
			ref={root}
			value={page}
			onValueChange={(value) => navigate(value)}
			className="min-h-full flex-none bg-[#F5F7FA] pb-16 text-[#172033]"
		>
			<nav className="sticky top-0 z-10 border-[#172033]/[0.06] border-b bg-[#F5F7FA]">
				<div className="mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-3 sm:px-6">
					<Link
						to="/practice/tutor"
						aria-label={t("call.backToPractice")}
						className="flex min-h-11 min-w-11 items-center justify-center gap-1 justify-self-start rounded-full bg-white text-[#5B6478] text-sm hover:text-[#0062CC] sm:bg-transparent"
					>
						<ChevronLeftIcon className="size-5 rtl:rotate-180" />
						<span className="hidden sm:inline">{t("call.backToPractice")}</span>
					</Link>
					<TabsList
						aria-label={t("report.title")}
						className="grid h-auto grid-cols-2 rounded-full bg-[#172033]/[0.08] p-1"
					>
						{(["report", "transcript"] as const).map((value) => (
							<TabsTrigger
								key={value}
								value={value}
								className="min-h-9 cursor-pointer rounded-full px-3 font-semibold text-[#5B6478] text-sm data-[state=active]:bg-white data-[state=active]:text-[#172033] data-[state=active]:shadow-sm sm:px-7"
							>
								{t(`report.${value}`)}
							</TabsTrigger>
						))}
					</TabsList>
					<Link
						to="/practice/tutor"
						aria-label={t("tutor.new")}
						className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 justify-self-end rounded-full border border-[#172033]/10 bg-white font-medium text-[#172033] text-sm hover:text-[#0062CC] sm:px-4"
					>
						<PlusIcon className="size-[18px]" />
						<span className="hidden sm:inline">{t("tutor.new")}</span>
					</Link>
				</div>
			</nav>
			<div className="mx-auto max-w-5xl px-3 pt-6 sm:px-6 sm:pt-8">
				<SessionHeading
					title={meta.title}
					tutor={tutor}
					duration={session.durationSeconds}
					messages={transcript}
				/>
				<TabsContent value="report" className="mt-0">
					<ReportAudio>
						<div
							className={cn(
								"mx-auto grid items-start gap-4 lg:gap-6",
								hasSummary
									? "max-w-2xl lg:max-w-none lg:grid-cols-[minmax(0,0.83fr)_minmax(0,1.4fr)]"
									: "max-w-2xl",
							)}
						>
							{hasSummary && feedback && (
								<aside className="min-w-0 lg:sticky lg:top-24">
									<ScoreSummary
										review={review}
										progress={feedback.practiceProgress}
										onPractice={next ? startPractice : undefined}
										preview={hidden}
										onTranscript={showTranscript}
									/>
									{(groups.mistakes.length > 0 ||
										groups.rephrases.length > 0) && (
										<div className="mt-3 flex flex-wrap gap-x-4 px-2">
											{groups.mistakes.length > 0 && (
												<Link
													to="/mistake-bank"
													className="flex min-h-10 items-center gap-1 font-medium text-[#0062CC] text-sm hover:underline"
												>
													{t("bank.open")}
													<ChevronRightIcon className="size-4 rtl:rotate-180" />
												</Link>
											)}
											{groups.rephrases.length > 0 && (
												<Link
													to="/mistake-bank"
													search={{ tab: "phrases" }}
													className="flex min-h-10 items-center gap-1 font-medium text-[#0062CC] text-sm hover:underline"
												>
													{t("bank.viewDeck")}
													<ChevronRightIcon className="size-4 rtl:rotate-180" />
												</Link>
											)}
										</div>
									)}
									{sections.length > 1 && (
										<div className="mt-4 hidden px-2 lg:block">
											{sections.map((s) => (
												<button
													type="button"
													key={s.id}
													onClick={() =>
														document
															.getElementById(s.id)
															?.scrollIntoView({ block: "start" })
													}
													className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3 font-medium text-[#5B6478] text-[15px] hover:bg-white hover:text-[#0062CC]"
												>
													{s.title}
													<ChevronRightIcon className="size-4 rtl:rotate-180" />
												</button>
											))}
										</div>
									)}
								</aside>
							)}
							<div className="min-w-0 space-y-4 lg:space-y-5">
								{pending ? (
									<div aria-live="polite" className="rounded-3xl bg-white p-6">
										<p className="flex items-center gap-2 font-medium">
											<LoaderIcon className="size-5 text-[#0062CC] motion-safe:animate-spin" />
											{t("call.preparingReview")}
										</p>
										<div
											aria-hidden
											className="my-6 space-y-3 motion-safe:animate-pulse"
										>
											<div className="h-7 rounded-full bg-[#EEF1F5]" />
											<div className="h-4 w-2/3 rounded-full bg-[#EEF1F5]" />
										</div>
										<Button
											variant="outline"
											onClick={() => navigate("transcript")}
										>
											{t("report.openTranscript")}
										</Button>
									</div>
								) : failed || tooShort ? (
									<ReviewSection
										title={t(failed ? "tutor.reviewFailed" : "tutor.tooShort")}
										detail={t(
											failed ? "tutor.reviewFailedBody" : "tutor.tooShortBody",
										)}
									>
										<div className="mt-5 flex flex-wrap gap-2">
											{failed && (
												<Button onClick={onRetry} disabled={retrying}>
													{retrying && (
														<LoaderIcon className="size-4 motion-safe:animate-spin" />
													)}
													{t("tutor.retry")}
												</Button>
											)}
											<Button
												variant="outline"
												onClick={() => navigate("transcript")}
											>
												{t("report.openTranscript")}
											</Button>
										</div>
									</ReviewSection>
								) : (
									<>
										{groups.mistakes.length > 0 ? (
											<ReviewSection id="mistakes" title={mistakesTitle}>
												{groups.mistakes.map(card)}
												{expanded && groups.extra.map(card)}
												{groups.extra.length > 0 && (
													<button
														type="button"
														className="min-h-11 w-full cursor-pointer pt-3 font-medium text-[#0062CC] text-sm"
														aria-expanded={expanded}
														onClick={() => setExpanded(!expanded)}
													>
														{t(expanded ? "report.less" : "report.more", {
															count: groups.extra.length,
														})}
													</button>
												)}
											</ReviewSection>
										) : (
											!hidden && (
												<ReviewSection title={t("report.clean")}>
													<p className="mt-2 text-[#5B6478] text-[15px]">
														{t("report.cleanBody")}
													</p>
												</ReviewSection>
											)
										)}
										{groups.rephrases.length > 0 && (
											<ReviewSection
												id="native"
												title={t("report.rephrases")}
												detail={t("report.rephrasesBody")}
											>
												{groups.rephrases.map(card)}
											</ReviewSection>
										)}
										{(review?.speech || groups.pronunciation.length > 0) && (
											<ReviewSection
												id="speech"
												title={t("tutor.scores.pronunciation")}
												detail={
													review?.speech?.assessedReplies
														? t("report.assessed", {
																count: review.speech.assessedReplies,
															})
														: undefined
												}
											>
												{review?.speech && (
													<SpeechSummary speech={review.speech} />
												)}
												{groups.pronunciation.map(card)}
											</ReviewSection>
										)}
										{groups.phrases.length > 0 && (
											<ReviewSection title={t("report.phrases")}>
												{groups.phrases.map(card)}
											</ReviewSection>
										)}
										{hidden && (
											<button
												type="button"
												onClick={() => openDialog()}
												className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0062CC] p-4 font-medium text-white hover:bg-[#0056B3]"
											>
												<LockIcon className="size-4" />
												{t("report.unlock")}
											</button>
										)}
									</>
								)}
							</div>
						</div>
					</ReportAudio>
				</TabsContent>
				<TabsContent value="transcript" className="mx-auto mt-0 max-w-2xl">
					<ReportAudio>
						<TranscriptReviewRail
							tutor={tutor}
							messages={transcript}
							problems={problems}
							onFeedback={(id) => navigate("report", `feedback-${id}`)}
						/>
					</ReportAudio>
				</TabsContent>
			</div>
		</Tabs>
	);
}
