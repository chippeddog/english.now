import type { CallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import {
	CheckCircleIcon,
	ClockIcon,
	MessageIcon,
	MicIcon,
	WholeWordIcon,
} from "@/components/ui/icons";
import type { ReviewData, ReviewResponse } from "@/types/conversation-review";

const ticks = Array.from({ length: 32 }, (_, index) => index + 1);

export function ScoreSummary({
	review,
	progress,
	onPractice,
	preview,
	onTranscript,
}: {
	review: ReviewData;
	progress: ReviewResponse["practiceProgress"];
	onPractice?: () => void;
	preview: boolean;
	onTranscript: (id: string) => void;
}) {
	const { t } = useTranslation("app");
	const { overallScore, scores, strength } = review;
	const categories = (
		["grammar", "vocabulary", "pronunciation"] as const
	).filter((key) => scores[key] != null);
	if (overallScore == null && !categories.length && !strength) return null;
	return (
		<div className="rounded-3xl bg-white px-5 py-5 ring-1 ring-[#172033]/[0.06] sm:px-6">
			{overallScore != null && (
				<>
					<div className="flex items-center justify-between gap-2">
						<h2 className="font-semibold text-[19px] tracking-tight">
							{t("tutor.score")}
						</h2>
						<span className="font-semibold text-[30px] tabular-nums leading-none tracking-tight">
							{overallScore}
							<span className="font-medium text-[#5B6478] text-base">/100</span>
						</span>
					</div>
					<div
						dir="ltr"
						className="relative my-5 flex h-7 items-center justify-between"
						aria-hidden
					>
						{ticks.map((n) => (
							<span
								key={n}
								className="h-full w-[1.65%] rounded-full bg-[#EEF1F5]"
								style={
									n <= Math.round((overallScore * ticks.length) / 100)
										? {
												backgroundColor: `hsl(${211 - n * 2} 78% ${51 - n * 0.34}%)`,
											}
										: undefined
								}
							/>
						))}
						<span
							className="-translate-x-1/2 absolute h-10 w-1.5 rounded-full bg-[#172033] ring-2 ring-white"
							style={{ left: `${overallScore}%` }}
						/>
					</div>
				</>
			)}
			{categories.length > 0 && (
				<dl className="flex divide-x divide-[#172033]/10">
					{categories.map((key) => (
						<div
							key={key}
							className="flex min-w-0 flex-1 flex-col-reverse text-center"
						>
							<dt className="text-[#5B6478] text-[12px] leading-tight [overflow-wrap:anywhere] sm:text-[13px]">
								{t(`tutor.scores.${key}`)}
							</dt>
							<dd className="mb-1 font-semibold text-[21px] tabular-nums leading-tight">
								{scores[key]}
							</dd>
						</div>
					))}
				</dl>
			)}
			{strength && (
				<div className="mt-5 border-[#172033]/10 border-t pt-4">
					<h3 className="flex items-center gap-2 font-semibold text-[15px]">
						<CheckCircleIcon className="size-5 text-emerald-600" />
						{t("report.wellSaid")}
					</h3>
					<button
						type="button"
						onClick={() => onTranscript(strength.messageId)}
						title={t("report.inTranscript")}
						className="mt-1.5 min-h-9 cursor-pointer text-start font-medium text-[#0062CC] leading-snug [overflow-wrap:anywhere] hover:underline"
						dir="ltr"
						lang="en"
					>
						“{strength.quote}”
					</button>
					<p
						dir="ltr"
						lang="en"
						className="mt-1 text-[#5B6478] text-sm leading-relaxed"
					>
						{strength.explanation}
					</p>
				</div>
			)}
			{progress.totalTasks > 0 && (
				<div className="mt-4" aria-live="polite">
					{onPractice && (
						<button
							type="button"
							onClick={onPractice}
							className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0062CC] px-3 py-2 font-semibold text-[16px] text-white hover:bg-[#0056B3]"
						>
							<MicIcon className="size-[18px]" />
							{t("report.startPractice", {
								count: progress.totalTasks - progress.completedTasks,
							})}
						</button>
					)}
					{(preview || progress.completedTasks > 0) && (
						<p className="mt-2 text-center font-medium text-[#5B6478] text-sm tabular-nums">
							{preview && t("report.preview")}
							{progress.completedTasks > 0 && (
								<span className="block">
									{t("tutor.progress", {
										done: progress.completedTasks,
										total: progress.totalTasks,
									})}
								</span>
							)}
						</p>
					)}
				</div>
			)}
		</div>
	);
}

export function SessionHeading({
	title,
	tutor,
	duration,
	messages,
}: {
	title: string;
	tutor: CallTutor;
	duration: number | null;
	messages: ReviewResponse["messages"];
}) {
	const { t } = useTranslation("app");
	const learner = messages.filter((m) => m.role === "user");
	const count = learner.reduce(
		(sum, m) =>
			sum +
			(m.content.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0),
		0,
	);
	return (
		<header className="mb-5 text-center lg:mb-7">
			<h1 className="mx-auto max-w-[32ch] text-balance font-geist-serif text-[30px] leading-[1.12] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-4xl">
				{title}
			</h1>
			<div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[#5B6478] text-sm tabular-nums sm:gap-x-5">
				<span className="flex items-center gap-1.5 font-medium">
					<img
						alt=""
						src={`/images/home/tutor-${tutor.id}.jpg`}
						className="size-6 rounded-full object-cover object-top"
					/>
					{tutor.name}
				</span>
				{duration != null && duration > 0 && (
					<span className="flex items-center gap-1.5">
						<ClockIcon className="size-4" />
						{Math.floor(duration / 60)}:{String(duration % 60).padStart(2, "0")}
					</span>
				)}
				<span className="flex items-center gap-1.5">
					<WholeWordIcon className="size-4" />
					{t("report.words", { count })}
				</span>
				<span className="hidden items-center gap-1.5 sm:flex">
					<MessageIcon className="size-4" />
					{t("report.replies", { count: learner.length })}
				</span>
			</div>
		</header>
	);
}
