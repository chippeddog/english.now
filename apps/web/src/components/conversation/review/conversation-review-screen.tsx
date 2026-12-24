import { getCallTutor } from "@english.now/api/services/call-tutors";
import { getConversationSessionMeta } from "@english.now/api/services/conversation-mode";
import {
	inReadingOrder,
	inTalkOrder,
} from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { lessonItems } from "@/components/mistake-bank/lesson";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, ClockIcon, PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type {
	ReviewMessage,
	ReviewResponse,
	ReviewSkill,
} from "@/types/conversation-review";
import { useTRPC } from "@/utils/trpc";
import { CorrectionDialog } from "./corrections";
import { Feedback, shownSkills } from "./feedback";
import { clock, shortDate } from "./format";
import { ReportAudio } from "./report-audio";
import {
	type BankEntry,
	type Place,
	ReportContext,
	ReportLink,
	useReport,
} from "./report-context";
import {
	NoticeCard,
	PracticeSession,
	PreparingCard,
	ScoreCard,
} from "./score-card";
import { SkillChip } from "./skills";
import { ReportTranscript } from "./transcript";
import { useReportScroll, useSkillInView } from "./use-report-scroll";

const navLink =
	"flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full text-sm outline-none hover:text-cobalt focus-visible:ring-[3px] focus-visible:ring-signal/40";

function ViewTabs() {
	const { t } = useTranslation("app");
	const { view } = useReport();
	return (
		<div className="grid grid-cols-2 rounded-full bg-track p-1">
			{([undefined, "feedback"] as const).map((target) => (
				<ReportLink
					key={target ?? "overview"}
					view={target}
					aria-current={view === target ? "page" : undefined}
					className={cn(
						"flex min-h-9 items-center justify-center rounded-full px-3.5 font-semibold text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-signal/40 sm:px-6",
						view === target
							? "bg-white text-ink shadow-[0_1px_2px_rgb(23_32_51/0.12)]"
							: "text-slate-ink hover:text-ink",
					)}
				>
					{t(`report.${target ?? "overview"}`)}
				</ReportLink>
			))}
		</div>
	);
}

/** On small screens, the score card's list of skills shrinks to this bar. */
function SkillBar({
	skills,
	active,
}: {
	skills: Array<{ skill: ReviewSkill; score?: number }>;
	active?: ReviewSkill;
}) {
	const { t } = useTranslation("app");
	return (
		<nav
			aria-label={t("report.skillsNav")}
			className="-mx-4 sm:-mx-6 sticky top-[61px] z-10 mb-6 border-rule border-b bg-white px-4 py-2 sm:px-6 lg:hidden"
		>
			<ul className="grid auto-cols-fr grid-flow-col gap-1">
				{skills.map(({ skill, score }) => (
					<li key={skill}>
						<ReportLink
							view="feedback"
							id={skill}
							aria-label={t(`report.skills.${skill}`)}
							title={t(`report.skills.${skill}`)}
							aria-current={active === skill ? "location" : undefined}
							className={cn(
								"flex min-h-11 items-center justify-center gap-1.5 rounded-xl font-semibold text-sm tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-signal/40",
								active === skill ? "bg-track" : "text-slate-ink",
							)}
						>
							<SkillChip
								skill={skill}
								className="size-7 rounded-lg [&_svg]:size-4"
							/>
							{score}
						</ReportLink>
					</li>
				))}
			</ul>
		</nav>
	);
}

function SessionHeading({
	session,
	replies,
	className,
}: {
	session: ReviewResponse["session"];
	replies: ReviewMessage[];
	className?: string;
}) {
	const { t, i18n } = useTranslation("app");
	const tutor = getCallTutor(session.tutorId);
	const words = replies.reduce(
		(sum, { content }) =>
			sum +
			(content.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length,
		0,
	);
	return (
		<header className={className}>
			<h1 className="max-w-[28ch] text-balance font-geist-serif text-[32px] leading-[1.1] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-4xl">
				{getConversationSessionMeta(session).title}
			</h1>
			<div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-ink text-sm tabular-nums">
				<span className="flex items-center gap-2 font-medium text-ink">
					<img
						alt=""
						src={`/images/home/tutor-${tutor.id}.jpg`}
						className="size-7 rounded-full object-cover object-top"
					/>
					{tutor.name}
				</span>
				<time dateTime={session.createdAt}>
					{shortDate(session.createdAt, i18n.language)}
				</time>
				{session.durationSeconds ? (
					<span className="flex items-center gap-1.5">
						<ClockIcon className="size-4" />
						{clock(session.durationSeconds)}
					</span>
				) : null}
				{words > 0 && <span>{t("report.words", { count: words })}</span>}
			</div>
		</header>
	);
}

/** The mistake bank entry behind each correction. */
function byProblem(entries: BankEntry[] = []) {
	return new Map(
		entries.flatMap((entry) =>
			entry.problemIds.map((id) => [id, entry] as const),
		),
	);
}

export function ConversationReviewScreen({
	session,
	messages,
	feedback,
	error,
	retrying,
	onRetry,
	view: requested,
	item,
}: {
	session: ReviewResponse["session"];
	messages: ReviewResponse["messages"];
	feedback?: ReviewResponse;
	error: boolean;
	retrying: boolean;
	onRetry: () => void;
	/** The part of the report that the URL asks for. */
	view: Place["view"];
	/** The correction that the URL asks for. */
	item?: string;
}) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const navigate = useNavigate({ from: "/conversation/$sessionId" });
	const hash = useLocation({ select: (location) => location.hash });
	const sessionId = session.id;
	const tutor = getCallTutor(session.tutorId);
	const status = feedback?.reviewStatus;
	const failed =
		error ||
		status === "failed" ||
		(status === "completed" && !feedback?.review);
	const ready =
		!failed && status === "completed" ? (feedback?.review ?? null) : null;
	const tooShort = ready?.availability === "not_enough_messages";
	const review = tooShort ? null : ready;
	const view = review ? requested : undefined;

	const transcript = useMemo(
		() =>
			messages.filter(
				({ role, content }) =>
					(role === "assistant" || role === "user") && content.trim(),
			),
		[messages],
	);
	const replies = useMemo(
		() => transcript.filter(({ role }) => role === "user"),
		[transcript],
	);
	const problems = useMemo(() => {
		const all = review?.problems ?? [];
		return view === "feedback"
			? inReadingOrder(all)
			: inTalkOrder(all, replies);
	}, [review, replies, view]);
	const skills = useMemo(
		() => (review ? shownSkills(review, problems) : []),
		[review, problems],
	);
	const { data: bank, isError: bankFailed } = useQuery({
		...trpc.mistakeBank.session.queryOptions({ sessionId }),
		enabled: Boolean(review),
		staleTime: 0,
		retry: 1,
	});
	const { root, goTo } = useReportScroll(view, { view: requested, id: hash });
	const active = useSkillInView(
		skills.map(({ skill }) => skill),
		{ enabled: view === "feedback", hash },
	);
	const report = useMemo(
		() =>
			review && {
				sessionId,
				tutor,
				view,
				goTo,
				review,
				problems,
				replies,
				bank: byProblem(
					bank && [...bank.patterns, ...bank.phrases, ...bank.sounds],
				),
				lesson: bank
					? lessonItems(bank, { session: sessionId })
					: bankFailed
						? []
						: undefined,
			},
		[sessionId, tutor, view, goTo, review, problems, replies, bank, bankFailed],
	);

	return (
		<ReportContext.Provider value={report}>
			<ReportAudio>
				<div ref={root} className="min-h-full shrink-0 bg-white pb-20 text-ink">
					<nav
						aria-label={t("report.title")}
						className="sticky top-0 z-20 border-rule border-b bg-white"
					>
						<div className="mx-auto grid min-h-15 max-w-[1168px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-4">
							<Link
								to="/practice/tutor"
								aria-label={t("call.backToPractice")}
								className={cn(
									navLink,
									"justify-self-start text-slate-ink sm:pe-3",
								)}
							>
								<ChevronLeftIcon className="size-5 rtl:rotate-180" />
								<span className="hidden md:inline">
									{t("call.backToPractice")}
								</span>
							</Link>
							{report ? <ViewTabs /> : <span />}
							<Link
								to="/practice/tutor"
								aria-label={t("tutor.new")}
								className={cn(navLink, "justify-self-end font-medium sm:px-3")}
							>
								<PlusIcon className="size-[18px]" />
								<span className="hidden md:inline">{t("tutor.new")}</span>
							</Link>
						</div>
					</nav>
					<div className="mx-auto max-w-[1168px] px-4 sm:px-6">
						{view === "feedback" && (
							<SkillBar skills={skills} active={active} />
						)}
						<div
							className={cn(
								"grid items-start gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:pt-10",
								view !== "feedback" && "pt-7",
							)}
						>
							<SessionHeading
								session={session}
								replies={replies}
								className={cn(view === "feedback" && "max-lg:sr-only")}
							/>
							<aside
								className={cn(
									"lg:sticky lg:top-[85px] lg:col-start-2 lg:row-span-2 lg:row-start-1",
									view === "feedback" && "max-lg:hidden",
								)}
							>
								{report ? (
									<ScoreCard
										skills={skills}
										previous={feedback?.previous ?? null}
										active={active}
										hidden={
											feedback?.reportAccess.locked
												? report.review.stats.totalProblems - problems.length
												: 0
										}
									/>
								) : failed ? (
									<NoticeCard
										title={t("tutor.reviewFailed")}
										body={t("tutor.reviewFailedBody")}
									>
										<Button
											variant="cobalt"
											size="lg"
											loading={retrying}
											onClick={onRetry}
										>
											{t("tutor.retry")}
										</Button>
									</NoticeCard>
								) : tooShort ? (
									<NoticeCard
										title={t("tutor.tooShort")}
										body={t("tutor.tooShortBody")}
									/>
								) : (
									<PreparingCard />
								)}
							</aside>
							<div className="min-w-0">
								{report && view === "feedback" ? (
									<>
										<Feedback skills={skills} />
										<div className="mt-2 lg:hidden">
											<PracticeSession />
										</div>
									</>
								) : (
									<ReportTranscript
										tutor={tutor}
										messages={transcript}
										problems={problems}
										strength={review?.strength}
										focused={
											hash.startsWith("turn-") ? hash.slice(5) : undefined
										}
									/>
								)}
							</div>
						</div>
					</div>
				</div>
				{report && (
					<CorrectionDialog
						problem={problems.find(({ id }) => id === item)}
						close={() =>
							void navigate({
								to: ".",
								search: ({ item: _, ...rest }) => rest,
								hash: true,
								replace: true,
								resetScroll: false,
								hashScrollIntoView: false,
							})
						}
					/>
				)}
			</ReportAudio>
		</ReportContext.Provider>
	);
}
