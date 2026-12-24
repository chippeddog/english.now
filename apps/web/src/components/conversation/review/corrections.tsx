import { getSound } from "@english.now/api/services/english-sounds";
import {
	criterionOf,
	isUpgrade,
	REPORT_SKILLS,
} from "@english.now/api/services/report-criteria";
import {
	compareLines,
	findText,
	messageOf,
} from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CefrBadge } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Slip } from "@/components/mistake-bank/slip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
	CheckCircleIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	HistoryIcon,
	LockIcon,
	MessagesIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { ReviewProblem } from "@/types/conversation-review";
import { shortDate } from "./format";
import { Listen, useReportAudio } from "./report-audio";
import {
	type BankEntry,
	CorrectionLink,
	ReportLink,
	useReport,
} from "./report-context";
import { SavePhrase } from "./save-phrase";
import { SkillChip } from "./skills";
import { ProblemWords, SoundTile } from "./sounds";

/** The better line, with what changed or the phrase to learn in blue. */
function BetterLine({ problem }: { problem: ReviewProblem }) {
	const { sourceText, suggestedText, vocabularyItems } = problem;
	const { start, end } =
		findText(vocabularyItems?.[0] ?? "", suggestedText) ??
		compareLines(sourceText, suggestedText).after;
	return (
		<>
			{suggestedText.slice(0, start)}
			<strong className="font-semibold text-cobalt">
				{suggestedText.slice(start, end)}
			</strong>
			{suggestedText.slice(end)}
		</>
	);
}

/** Both versions in one line: the slip struck out, then the fix. */
function FixedLine({ sourceText, suggestedText }: ReviewProblem) {
	const { before, after } = compareLines(sourceText, suggestedText);
	const lead = suggestedText.slice(0, after.start);
	const slip = sourceText.slice(before.start, before.end);
	const fix = suggestedText.slice(after.start, after.end);
	const rest = suggestedText.slice(after.end);
	return (
		<>
			{lead}
			{slip && (
				<>
					{/\S$/.test(lead) && " "}
					<del className="text-slate-ink decoration-[#F43F5E] decoration-[1.5px]">
						{slip}
					</del>
					{(fix || /^\p{L}/u.test(rest)) && " "}
				</>
			)}
			{fix && (
				<ins className="font-semibold text-cobalt no-underline">{fix}</ins>
			)}
			{rest}
		</>
	);
}

/** A short status next to a correction. New ones need none. */
export function BankPill({ entry }: { entry?: BankEntry }) {
	const { t } = useTranslation("app");
	if (!entry || (entry.due && entry.count < 2)) return null;
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-xs",
				entry.due
					? "bg-amber-50 text-amber-800"
					: "bg-emerald-50 text-emerald-800",
			)}
		>
			{entry.due ? (
				t("bank.occurrences", { count: entry.count })
			) : (
				<>
					<CheckIcon className="size-3.5" />
					{t(entry.mastered ? "bank.mastered" : "report.practiced")}
				</>
			)}
		</span>
	);
}

const row =
	"block outline-none hover:bg-[#FAFBFD] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-inset";
const list =
	"divide-y divide-rule overflow-hidden rounded-2xl border border-rule";

export function MistakeList({ problems }: { problems: ReviewProblem[] }) {
	const { bank } = useReport();
	return (
		<ul className={list}>
			{problems.map((problem) => (
				<li key={problem.id}>
					<CorrectionLink
						id={problem.id}
						className={cn(row, "flex items-center gap-3 px-4 py-3.5")}
					>
						<span className="min-w-0 flex-1">
							<span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
								<span
									lang="en"
									dir="auto"
									className="font-semibold text-[15px]"
								>
									{problem.skillSubtype || problem.title}
								</span>
								<BankPill entry={bank.get(problem.id)} />
							</span>
							<span
								lang="en"
								dir="ltr"
								className="mt-1 block text-[15px] leading-relaxed [overflow-wrap:anywhere]"
							>
								<FixedLine {...problem} />
							</span>
						</span>
						<ChevronRightIcon className="size-[18px] shrink-0 text-[#8892A4] rtl:rotate-180" />
					</CorrectionLink>
				</li>
			))}
		</ul>
	);
}

const columns =
	"grid grid-cols-[2.25rem_minmax(0,1fr)_1.125rem] gap-x-3 sm:grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1.15fr)_1.125rem] sm:gap-x-4";

export function UpgradeList({ problems }: { problems: ReviewProblem[] }) {
	const { t } = useTranslation("app");
	const { bank } = useReport();
	return (
		<div className={list}>
			<div
				aria-hidden
				className={cn(
					columns,
					"bg-mist px-4 py-2 font-medium text-[13px] text-slate-ink max-sm:hidden",
				)}
			>
				<span>{t("report.level")}</span>
				<span>{t("report.youSaid")}</span>
				<span>{t("report.suggest")}</span>
			</div>
			<ul className="divide-y divide-rule">
				{problems.map((problem) => (
					<li key={problem.id}>
						<CorrectionLink
							id={problem.id}
							className={cn(
								row,
								columns,
								"items-start gap-y-1 px-4 py-3.5 text-[15px] leading-relaxed",
							)}
						>
							<span>
								{problem.level && <CefrBadge level={problem.level} />}
							</span>
							<span lang="en" dir="ltr" className="text-slate-ink">
								<span className="sr-only">{t("report.youSaid")} </span>
								{problem.sourceText}
							</span>
							<span
								lang="en"
								dir="ltr"
								className="[overflow-wrap:anywhere] max-sm:col-start-2"
							>
								<span className="sr-only">{t("report.suggest")} </span>
								<BetterLine problem={problem} />
								{bank.get(problem.id)?.due === false && (
									<span className="mt-1 block">
										<BankPill entry={bank.get(problem.id)} />
									</span>
								)}
							</span>
							<ChevronRightIcon className="col-start-3 row-start-1 mt-[3px] size-[18px] text-[#8892A4] sm:col-start-4 rtl:rotate-180" />
						</CorrectionLink>
					</li>
				))}
			</ul>
		</div>
	);
}

/** Corrections that a free preview leaves out. */
export function HiddenCorrections({
	count,
	all = false,
}: {
	count: number;
	/** Nothing of this kind is shown at all. */
	all?: boolean;
}) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	return (
		<button
			type="button"
			onClick={openDialog}
			className="flex min-h-12 w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-ice px-4 py-2 text-start font-medium text-[15px] text-cobalt outline-none hover:bg-[#DEEEFF] focus-visible:ring-[3px] focus-visible:ring-signal/40"
		>
			<LockIcon className="size-[18px] shrink-0" />
			{t(all ? "report.hiddenAll" : "report.hidden", { count })}
			<ChevronRightIcon className="ms-auto size-[18px] shrink-0 rtl:rotate-180" />
		</button>
	);
}

function skillOf(problem: ReviewProblem) {
	const criterion = criterionOf(problem);
	return (
		REPORT_SKILLS.find(({ criteria }) => criteria.includes(criterion))?.skill ??
		"grammar"
	);
}

/** Where the mistake bank stands with this correction. */
function BankStatus({ entry }: { entry: BankEntry }) {
	const { t, i18n } = useTranslation("app");
	const Icon = entry.due ? HistoryIcon : CheckCircleIcon;
	return (
		<p className="flex items-start gap-2 border-rule border-t pt-4 text-slate-ink text-sm leading-relaxed">
			<Icon
				className={cn(
					"mt-0.5 size-[18px] shrink-0",
					!entry.due && "text-emerald-600",
				)}
			/>
			<span>
				{entry.count > 1 && (
					<span className="font-medium text-ink">
						{t("bank.occurrences", { count: entry.count })}.{" "}
					</span>
				)}
				{entry.due
					? t("report.inBank")
					: entry.mastered || !entry.nextReviewAt
						? t("bank.mastered")
						: t("bank.next", {
								date: shortDate(entry.nextReviewAt, i18n.language),
							})}
			</span>
		</p>
	);
}

function LanguageDetail({ problem }: { problem: ReviewProblem }) {
	const { t } = useTranslation("app");
	const { replies, view } = useReport();
	const message = messageOf(problem, replies);
	const upgrade = isUpgrade(problem);
	const same = problem.sourceText === problem.suggestedText;
	return (
		<>
			{!same && (
				<div className="flex items-start justify-between gap-3 ps-4 pe-3">
					<div className="min-w-0">
						<p className="mb-0.5 font-medium text-[13px] text-slate-ink">
							{t("report.youSaid")}
						</p>
						<p lang="en" dir="ltr" className="text-[17px] leading-relaxed">
							{upgrade ? (
								problem.sourceText
							) : (
								<Slip
									source={problem.sourceText}
									correction={problem.suggestedText}
								/>
							)}
						</p>
						{view === "feedback" && message && (
							<ReportLink
								id={`turn-${message.id}`}
								className="-ms-1 mt-0.5 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 font-medium text-cobalt text-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-signal/40"
							>
								<MessagesIcon className="size-4" />
								{t("report.inTranscript")}
							</ReportLink>
						)}
					</div>
					{message?.audioUrl && (
						<Listen
							id={`said-${problem.id}`}
							text=""
							url={message.audioUrl}
							label={t("tutor.yourRecording")}
							className="bg-mist text-slate-ink hover:bg-track"
						/>
					)}
				</div>
			)}
			<div className="flex items-start justify-between gap-3 rounded-2xl border border-[#28A4FE]/25 bg-ice py-3 ps-4 pe-3">
				<div className="min-w-0">
					<p className="mb-0.5 font-medium text-[13px] text-cobalt">
						{t(upgrade ? "report.native" : "report.correction")}
					</p>
					<p lang="en" dir="ltr" className="text-[17px] leading-relaxed">
						<BetterLine problem={problem} />
					</p>
				</div>
				<Listen
					id={`better-${problem.id}`}
					text={problem.suggestedText}
					label={t("report.listenCorrection")}
					className="bg-white"
				/>
			</div>
			<p
				lang="en"
				dir="ltr"
				className="text-pretty text-[15px] text-slate-ink leading-relaxed"
			>
				{problem.explanation.replaceAll("**", "")}
			</p>
		</>
	);
}

function Correction({ problem }: { problem: ReviewProblem }) {
	const { t } = useTranslation("app");
	const { sessionId, problems, bank } = useReport();
	const { stop } = useReportAudio();
	useEffect(() => stop, [stop]);
	const entry = bank.get(problem.id);
	const spoken = problem.type === "pronunciation";
	const sound = getSound(problem.phoneme);
	const phrase = problem.vocabularyItems?.[0];
	const index = problems.indexOf(problem);
	const step = (to?: ReviewProblem, forward = false) => {
		const Icon = forward ? ChevronRightIcon : ChevronLeftIcon;
		const label = t(forward ? "report.next" : "report.previous");
		return to ? (
			<Button asChild variant="ghost" size="icon">
				<CorrectionLink id={to.id} aria-label={label} title={label}>
					<Icon className="size-5 rtl:rotate-180" />
				</CorrectionLink>
			</Button>
		) : (
			<span className="grid size-10 place-items-center text-[#C3CAD6]">
				<Icon className="size-5 rtl:rotate-180" />
			</span>
		);
	};
	return (
		<>
			<div className="flex items-center gap-3 pe-10">
				{sound ? (
					<SoundTile ipa={sound.ipa} />
				) : (
					<SkillChip skill={skillOf(problem)} />
				)}
				<div className="min-w-0">
					<DialogTitle lang="en" dir="auto" className="pe-0">
						{sound
							? t("report.asIn", { word: sound.word })
							: problem.skillSubtype || problem.title}
					</DialogTitle>
					<p className="text-slate-ink text-sm">
						{t(`report.skills.${skillOf(problem)}`)}
					</p>
				</div>
			</div>
			{spoken ? (
				<>
					<p
						lang="en"
						dir="ltr"
						className="text-pretty text-[15px] leading-relaxed"
					>
						{problem.explanation}
					</p>
					<ProblemWords problem={problem} />
				</>
			) : (
				<LanguageDetail problem={problem} />
			)}
			{entry && <BankStatus entry={entry} />}
			<div className="flex flex-wrap items-center gap-2">
				{entry?.due && (
					<Button asChild variant="cobalt" size="lg">
						<Link
							to="/mistake-bank/practice"
							search={{ session: sessionId, item: entry.key }}
						>
							{t("bank.practice")}
						</Link>
					</Button>
				)}
				{problem.type === "vocabulary" && phrase && (
					<SavePhrase sessionId={sessionId} text={phrase} />
				)}
				{problems.length > 1 && index >= 0 && (
					<div className="ms-auto flex items-center text-slate-ink text-sm">
						{step(problems[index - 1])}
						<span className="min-w-12 text-center tabular-nums">
							{t("report.position", {
								current: index + 1,
								total: problems.length,
							})}
						</span>
						{step(problems[index + 1], true)}
					</div>
				)}
			</div>
		</>
	);
}

export function CorrectionDialog({
	problem,
	close,
}: {
	problem?: ReviewProblem;
	close: () => void;
}) {
	// Keep the last correction in place while the dialog fades out.
	const [shown, setShown] = useState(problem);
	if (problem && problem !== shown) setShown(problem);
	return (
		<Dialog open={Boolean(problem)} onOpenChange={(open) => !open && close()}>
			{shown && (
				<DialogContent
					aria-describedby={undefined}
					className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto overscroll-contain p-5 sm:max-w-[540px] sm:p-6"
				>
					<Correction key={shown.id} problem={shown} />
				</DialogContent>
			)}
		</Dialog>
	);
}
