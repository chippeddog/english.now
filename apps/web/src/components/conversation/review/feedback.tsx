import { getSound } from "@english.now/api/services/english-sounds";
import {
	criterionOf,
	REPORT_SKILLS,
} from "@english.now/api/services/report-criteria";
import { skillScores } from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ProgressBar } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { CheckCircleIcon, InfoIcon } from "@/components/ui/icons";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import type {
	ReviewCriterion,
	ReviewData,
	ReviewProblem,
	ReviewSkill,
} from "@/types/conversation-review";
import {
	BankPill,
	HiddenCorrections,
	MistakeList,
	UpgradeList,
} from "./corrections";
import { Pace, Smoothness } from "./fluency";
import { useReport } from "./report-context";
import { SkillChip } from "./skills";
import { ProblemWords, SoundMap, SoundTile } from "./sounds";

type Part = ReviewCriterion | "soundMap" | "rhythm" | "pace" | "smoothness";

function Criterion({
	name,
	note,
	basis,
	children,
}: {
	name: Part;
	/** The report's own comment, always in English. */
	note?: string;
	/** What the part is based on. */
	basis?: string;
	children: ReactNode;
}) {
	const { t } = useTranslation("app");
	const title = t(`report.criteria.${name}.title`);
	return (
		<section className="mt-7 first-of-type:mt-4">
			<div className="flex items-center">
				<h3 className="font-semibold text-[17px] tracking-[-0.012em]">
					{title}
				</h3>
				<Popover>
					<PopoverTrigger
						aria-label={t("report.about", { name: title })}
						className="grid size-9 cursor-pointer place-items-center rounded-full text-slate-ink outline-none hover:text-cobalt focus-visible:ring-[3px] focus-visible:ring-signal/40"
					>
						<InfoIcon className="size-4" />
					</PopoverTrigger>
					<PopoverContent
						align="start"
						collisionPadding={16}
						className="rounded-2xl border-rule bg-white text-ink text-sm leading-relaxed shadow-[0_12px_32px_-12px_rgb(23_32_51/0.22)]"
					>
						{t(`report.criteria.${name}.about`)}
					</PopoverContent>
				</Popover>
			</div>
			{note && (
				<p
					lang="en"
					dir="ltr"
					className="max-w-[64ch] text-pretty text-[15px] text-slate-ink leading-relaxed"
				>
					{note}
				</p>
			)}
			{basis && <p className="text-[15px] text-slate-ink">{basis}</p>}
			<div className="mt-3 space-y-2.5">{children}</div>
		</section>
	);
}

function Clean({ text }: { text?: string }) {
	const { t } = useTranslation("app");
	return (
		<p className="flex items-start gap-2.5 text-[15px] leading-relaxed">
			<CheckCircleIcon
				variant="filled"
				className="mt-0.5 size-5 shrink-0 text-emerald-600"
			/>
			<span>
				<span className="font-medium">{text ?? t("report.clean")}</span>{" "}
				{!text && (
					<span className="text-slate-ink">{t("report.cleanBody")}</span>
				)}
			</span>
		</p>
	);
}

function Sounds() {
	const { t } = useTranslation("app");
	const { sessionId, problems, bank } = useReport();
	const sounds = problems.filter(({ type }) => type === "pronunciation");
	if (!sounds.length) return null;
	return (
		<ul className="divide-y divide-rule rounded-2xl border border-rule">
			{sounds.map((problem) => {
				const sound = getSound(problem.phoneme);
				const entry = bank.get(problem.id);
				return (
					<li key={problem.id} className="space-y-3 p-4">
						<div className="flex items-start gap-3">
							{sound && <SoundTile ipa={sound.ipa} />}
							<div className="min-w-0 flex-1">
								<h4 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold text-[15px]">
									{sound
										? t("report.asIn", { word: sound.word })
										: problem.title}
									<BankPill entry={entry} />
								</h4>
								<p
									lang="en"
									dir="ltr"
									className="mt-0.5 max-w-[60ch] text-pretty text-[15px] text-slate-ink leading-relaxed"
								>
									{problem.explanation}
								</p>
							</div>
						</div>
						<ProblemWords problem={problem} />
						{entry?.due && (
							<Button asChild variant="outline" className="rounded-full">
								<Link
									to="/mistake-bank/practice"
									search={{ session: sessionId, item: entry.key }}
								>
									{t("bank.practice")}
								</Link>
							</Button>
						)}
					</li>
				);
			})}
		</ul>
	);
}

function Pronunciation() {
	const { t } = useTranslation("app");
	const { review } = useReport();
	const { speech } = review;
	const rhythm = speech?.prosody ?? 0;
	const level = rhythm < 60 ? "low" : rhythm < 80 ? "middle" : "high";
	return (
		<>
			{speech?.sounds && speech.sounds.length > 0 && (
				<Criterion name="soundMap">
					<SoundMap sounds={speech.sounds} />
				</Criterion>
			)}
			{rhythm > 0 && (
				<Criterion name="rhythm">
					<div className="rounded-2xl border border-rule px-4 py-3.5">
						<div className="flex items-center gap-4">
							<ProgressBar
								value={rhythm}
								label={t("report.criteria.rhythm.title")}
								className="h-2 flex-1"
								fillClassName="bg-sky-bottom"
							/>
							<p className="font-semibold tabular-nums">
								{rhythm}
								<span className="font-normal text-slate-ink text-sm">/100</span>
							</p>
						</div>
						<p className="mt-2 max-w-[62ch] text-[15px] text-slate-ink leading-relaxed">
							{t(`report.rhythmLevel.${level}`)}
						</p>
					</div>
				</Criterion>
			)}
		</>
	);
}

function Fluency() {
	const { t } = useTranslation("app");
	const { speech } = useReport().review;
	return (
		<>
			{speech?.pace && (
				<Criterion name="pace">
					<Pace pace={speech.pace} />
				</Criterion>
			)}
			{speech?.hesitations && (
				<Criterion name="smoothness">
					{speech.hesitations.length ? (
						<Smoothness hesitations={speech.hesitations} />
					) : (
						<Clean text={t("report.smooth")} />
					)}
				</Criterion>
			)}
		</>
	);
}

/** Answers that stopped short, with the question that would open them up. */
function SayMore() {
	const { t } = useTranslation("app");
	const { review, tutor } = useReport();
	if (!review.sayMore?.length) return null;
	return (
		<ul className="divide-y divide-rule rounded-2xl border border-rule">
			{review.sayMore.map(({ messageId, quote, question }) => (
				<li key={messageId + quote} className="space-y-2.5 p-4">
					<p
						lang="en"
						dir="ltr"
						className="text-[15px] text-slate-ink leading-relaxed"
					>
						“{quote}”
					</p>
					<div className="flex items-end gap-2">
						<img
							src={`/images/home/tutor-${tutor.id}.jpg`}
							alt={t("report.mightAsk", { name: tutor.name })}
							title={t("report.mightAsk", { name: tutor.name })}
							className="size-7 shrink-0 rounded-full object-cover object-top"
						/>
						<p
							lang="en"
							dir="ltr"
							className="rounded-[18px] rounded-bl-md bg-[#F0F2F6] px-3.5 py-2 text-[15px] leading-relaxed"
						>
							{question}
						</p>
					</div>
				</li>
			))}
		</ul>
	);
}

function Evidence({ criterion }: { criterion: ReviewCriterion }) {
	const { t } = useTranslation("app");
	const { problems, review } = useReport();
	const mine = problems.filter((problem) => criterionOf(problem) === criterion);
	const hidden = review.stats.hidden?.[criterion] ?? 0;
	const more = criterion === "development" && review.sayMore?.length;
	const upgrades =
		criterion === "vocabularyRange" ||
		criterion === "grammarRange" ||
		criterion === "cohesion";
	return (
		<>
			{criterion === "sounds" ? (
				<Sounds />
			) : more ? (
				<SayMore />
			) : mine.length === 0 ? null : upgrades ? (
				<UpgradeList problems={mine} />
			) : (
				<MistakeList problems={mine} />
			)}
			{hidden > 0 ? (
				<HiddenCorrections count={hidden} all={!mine.length} />
			) : (
				!mine.length &&
				!more && (
					<Clean
						// The sound map can still show some that aren't solid yet.
						text={criterion === "sounds" ? t("report.cleanSounds") : undefined}
					/>
				)
			)}
		</>
	);
}

function Skill({ skill, score }: { skill: ReviewSkill; score?: number }) {
	const { t } = useTranslation("app");
	const { problems, review } = useReport();
	const { criteria = [] } =
		REPORT_SKILLS.find((entry) => entry.skill === skill) ?? {};
	// Older reports only knew mistakes, so an empty part was never checked.
	const checked = criteria.filter(
		(criterion) =>
			review.version === 2 ||
			review.stats.hidden?.[criterion] ||
			problems.some((problem) => criterionOf(problem) === criterion),
	);
	return (
		<section
			id={skill}
			tabIndex={-1}
			aria-labelledby={`${skill}-title`}
			className="scroll-mt-32 border-rule border-t py-9 outline-none first-of-type:border-t-0 first-of-type:pt-0 lg:scroll-mt-24"
		>
			<div className="flex items-center gap-3">
				<SkillChip skill={skill} />
				<h2
					id={`${skill}-title`}
					className="font-semibold text-[22px] leading-tight tracking-[-0.02em]"
				>
					{t(`report.skills.${skill}`)}
				</h2>
				{score !== undefined && (
					<p className="ms-auto shrink-0 font-semibold text-[26px] leading-none tracking-[-0.02em]">
						{score}
						<span className="font-normal text-slate-ink text-sm tracking-normal">
							/100
						</span>
					</p>
				)}
			</div>
			{checked.map((criterion) => (
				<Criterion
					key={criterion}
					name={criterion}
					note={review.notes?.[criterion]}
					basis={
						criterion === "sounds" && review.speech
							? t("report.assessed", { count: review.speech.assessedReplies })
							: undefined
					}
				>
					<Evidence criterion={criterion} />
				</Criterion>
			))}
			{skill === "pronunciation" && <Pronunciation />}
			{skill === "fluency" && <Fluency />}
		</section>
	);
}

/** Skills the report can say something about. */
export function shownSkills(review: ReviewData, problems: ReviewProblem[]) {
	const scores = new Map(
		skillScores(review).map(({ skill, score }) => [skill, score]),
	);
	return REPORT_SKILLS.flatMap(({ skill, criteria }) => {
		const score = scores.get(skill);
		return score !== undefined ||
			problems.some((problem) => criteria.includes(criterionOf(problem)))
			? [{ skill, score }]
			: [];
	});
}

export function Feedback({
	skills,
}: {
	skills: Array<{ skill: ReviewSkill; score?: number }>;
}) {
	const { t } = useTranslation("app");
	const { strength } = useReport().review;
	return (
		<>
			{strength && (
				<div className="mb-9 rounded-2xl bg-emerald-50 px-4 py-3.5 sm:px-5 sm:py-4">
					<p className="flex items-center gap-2 font-semibold text-[15px]">
						<CheckCircleIcon
							variant="filled"
							className="size-5 text-emerald-600"
						/>
						{t("report.wellSaid")}
					</p>
					<div lang="en" dir="ltr" className="mt-1.5 leading-relaxed">
						<p className="text-[17px]">“{strength.quote}”</p>
						<p className="mt-0.5 text-[15px] text-slate-ink">
							{strength.explanation}
						</p>
					</div>
				</div>
			)}
			{skills.map(({ skill, score }) => (
				<Skill key={skill} skill={skill} score={score} />
			))}
		</>
	);
}
