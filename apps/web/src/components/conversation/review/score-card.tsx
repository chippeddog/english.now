import { REPORT_SKILLS } from "@english.now/api/services/report-criteria";
import { scoreChange, wasSpoken } from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { lessonMinutes } from "@/components/mistake-bank/lesson";
import { Button } from "@/components/ui/button";
import {
	ArrowUpIcon,
	CheckCircleIcon,
	ChevronRightIcon,
	LoaderIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ReviewResponse, ReviewSkill } from "@/types/conversation-review";
import { HiddenCorrections } from "./corrections";
import { shortDate } from "./format";
import { ReportLink, useReport } from "./report-context";
import { SkillRadar } from "./skill-radar";
import { SkillChip } from "./skills";

const card = "rounded-2xl border border-rule bg-white p-5";

export function PreparingCard() {
	const { t } = useTranslation("app");
	return (
		<div className={card}>
			<p aria-live="polite" className="flex items-center gap-2.5 font-medium">
				<LoaderIcon className="size-5 text-cobalt motion-safe:animate-spin" />
				{t("call.preparingReview")}
			</p>
			<div className="pt-6 pb-2 motion-safe:animate-pulse">
				<SkillRadar
					scores={REPORT_SKILLS.map(({ skill }) => ({ skill }))}
					className="lg:max-w-[250px]"
				/>
			</div>
		</div>
	);
}

export function NoticeCard({
	title,
	body,
	children,
}: {
	title: string;
	body: string;
	children?: ReactNode;
}) {
	return (
		<div className={card}>
			<h2 className="font-semibold text-[17px] tracking-[-0.012em]">{title}</h2>
			<p className="mt-1.5 text-pretty text-[15px] text-slate-ink leading-relaxed">
				{body}
			</p>
			{children && <div className="mt-4">{children}</div>}
		</div>
	);
}

function Change({ value }: { value: number }) {
	const { t } = useTranslation("app");
	if (!value) return null;
	const count = Math.abs(value);
	const label = t(value > 0 ? "report.up" : "report.down", { count });
	return (
		<span
			title={label}
			className={cn(
				"inline-flex items-center gap-0.5 font-medium text-[13px] tabular-nums",
				value > 0 ? "text-emerald-700" : "text-slate-ink",
			)}
		>
			<ArrowUpIcon
				strokeWidth={2.5}
				className={cn("size-3.5", value < 0 && "rotate-180")}
			/>
			<span aria-hidden>{count}</span>
			<span className="sr-only">{label}</span>
		</span>
	);
}

/** Everything the bank wants practiced from this session. */
export function PracticeSession() {
	const { t, i18n } = useTranslation("app");
	const { sessionId, lesson, bank } = useReport();
	if (!lesson) return <Skeleton className="h-12 rounded-full bg-mist" />;
	if (lesson.length)
		return (
			<Button
				asChild
				variant="cobalt"
				size="xl"
				className="w-full rounded-full text-base"
			>
				<Link to="/mistake-bank/practice" search={{ session: sessionId }}>
					{t("report.practice")}
					<span className="font-normal text-white/85">
						{t("bank.minutes", { count: lessonMinutes(lesson) })}
					</span>
				</Link>
			</Button>
		);
	if (!bank.size) return null;
	const next = Array.from(bank.values())
		.flatMap(({ nextReviewAt }) => nextReviewAt ?? [])
		.sort()[0];
	return (
		<p className="flex items-start gap-2 text-[15px] leading-relaxed">
			<CheckCircleIcon
				variant="filled"
				className="mt-0.5 size-5 shrink-0 text-emerald-600"
			/>
			<span>
				{t("report.caughtUp")}{" "}
				{next && (
					<span className="text-slate-ink">
						{t("bank.next", { date: shortDate(next, i18n.language) })}
					</span>
				)}
			</span>
		</p>
	);
}

export function ScoreCard({
	skills,
	previous,
	active,
	hidden,
}: {
	skills: Array<{ skill: ReviewSkill; score?: number }>;
	previous: ReviewResponse["previous"];
	/** The skill being read in the feedback. */
	active?: ReviewSkill;
	/** Corrections left out of a free preview. */
	hidden: number;
}) {
	const { t, i18n } = useTranslation("app");
	const { review, replies } = useReport();
	const { overallScore, version } = review;
	const scored = skills.filter(({ score }) => score !== undefined);
	const comparable =
		previous && scored.every(({ skill }) => previous.scores[skill] != null);
	const unscored = version === 2 && review.scores.pronunciation == null;
	return (
		<section
			aria-label={t("report.title")}
			className={cn(
				card,
				"lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]",
			)}
		>
			{overallScore != null && (
				<div className="flex items-end justify-between gap-3">
					<h2 className="font-semibold text-[17px] tracking-[-0.012em]">
						{t("report.overall")}
					</h2>
					<p className="font-semibold text-[40px] leading-[0.85] tracking-[-0.03em]">
						{overallScore}
						<span className="font-normal text-base text-slate-ink tracking-normal">
							/100
						</span>
					</p>
				</div>
			)}
			{/* Fewer than three points don't make a shape. */}
			{scored.length >= 3 && (
				<div className="pt-6">
					<SkillRadar
						scores={scored}
						previous={comparable ? previous.scores : undefined}
						active={active}
						className={cn(
							"lg:max-w-[250px] lg:[@media(max-height:760px)]:max-w-[205px]",
							// Leave room for what the preview hides.
							hidden > 0 && "lg:[@media(max-height:860px)]:max-w-[205px]",
						)}
					/>
					{comparable && (
						<p className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-slate-ink">
							<span className="flex items-center gap-1.5">
								<span
									aria-hidden
									className="h-0.5 w-4 rounded-full bg-sky-bottom"
								/>
								{t("report.thisSession")}
							</span>
							<span className="flex items-center gap-1.5">
								<span
									aria-hidden
									className="w-4 border-[#8892A4] border-t-2 border-dashed"
								/>
								{t("report.lastSession", {
									date: shortDate(previous.date, i18n.language),
								})}
							</span>
						</p>
					)}
				</div>
			)}
			{skills.length > 0 && (
				<ul className="-mx-2 mt-3">
					{skills.map(({ skill, score }) => (
						<li key={skill}>
							<ReportLink
								view="feedback"
								id={skill}
								aria-current={active === skill ? "location" : undefined}
								className={cn(
									"flex min-h-11 items-center gap-3 rounded-xl px-2 outline-none hover:bg-mist focus-visible:ring-[3px] focus-visible:ring-signal/40 focus-visible:ring-inset lg:min-h-10",
									active === skill && "bg-mist",
								)}
							>
								<SkillChip
									skill={skill}
									className="size-8 [&_svg]:size-[17px]"
								/>
								<span className="min-w-0 flex-1 font-medium text-[15px]">
									{t(`report.skills.${skill}`)}
								</span>
								{score !== undefined && (
									<>
										<Change
											value={scoreChange(score, previous?.scores[skill])}
										/>
										<span className="min-w-7 text-end font-semibold text-[17px] tabular-nums">
											{score}
										</span>
									</>
								)}
								<ChevronRightIcon className="size-4 text-[#8892A4] rtl:rotate-180" />
							</ReportLink>
						</li>
					))}
				</ul>
			)}
			{unscored && (
				<p className="mt-2 text-pretty text-slate-ink text-sm leading-relaxed">
					{t(replies.some(wasSpoken) ? "report.unscored" : "report.typed")}
				</p>
			)}
			<div className="mt-4 space-y-2">
				<PracticeSession />
				{hidden > 0 && <HiddenCorrections count={hidden} />}
				<Link
					to="/mistake-bank"
					className="mx-auto flex min-h-10 w-fit items-center rounded-lg px-2 font-medium text-cobalt text-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-signal/40 lg:min-h-9"
				>
					{t("bank.open")}
				</Link>
			</div>
		</section>
	);
}
