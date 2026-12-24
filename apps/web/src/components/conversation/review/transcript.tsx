import type { CallTutor } from "@english.now/api/services/call-tutors";
import { isUpgrade } from "@english.now/api/services/report-criteria";
import { markMessage, turnTimes } from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { useMemo } from "react";
import { CheckCircleIcon, LightbulbIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type {
	ReviewData,
	ReviewMessage,
	ReviewProblem,
} from "@/types/conversation-review";
import { clock } from "./format";
import { Listen } from "./report-audio";
import { CorrectionLink } from "./report-context";

const MARKS = {
	mistake: "decoration-[#FFB4C0] decoration-wavy",
	sound: "decoration-[#FFC94D] decoration-dotted",
};
const mark =
	"rounded-sm underline decoration-2 underline-offset-4 outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white";

function Reply({
	message,
	problems,
}: {
	message: ReviewMessage;
	problems: ReviewProblem[];
}) {
	const { t } = useTranslation("app");
	return markMessage(message, problems).map(
		({ start, text, slip, upgrades }) => (
			<span key={start}>
				{slip ? (
					<CorrectionLink
						id={slip.problemId}
						className={cn(mark, MARKS[slip.kind])}
					>
						{text}
					</CorrectionLink>
				) : (
					text
				)}
				{upgrades.map((id) => (
					<CorrectionLink
						key={id}
						id={id}
						aria-label={t("report.marks.upgrade")}
						title={t("report.marks.upgrade")}
						className="mx-1 inline-grid size-6 translate-y-0.5 place-items-center rounded-full bg-white/20 align-baseline outline-none hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white"
					>
						<LightbulbIcon className="size-3.5" />
					</CorrectionLink>
				))}
			</span>
		),
	);
}

/** Each label wears the mark it explains. */
function Legend({ problems }: { problems: ReviewProblem[] }) {
	const { t } = useTranslation("app");
	const sounds = problems.some(({ type }) => type === "pronunciation");
	const lines = problems.filter(({ type }) => type !== "pronunciation");
	if (!problems.length) return null;
	const label = "text-ink underline decoration-2 underline-offset-4";
	return (
		<p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-ink text-sm">
			<span>{t("report.marks.hint")}</span>
			{!lines.every(isUpgrade) && (
				<span className={cn(label, "decoration-[#F43F5E] decoration-wavy")}>
					{t("report.marks.mistake")}
				</span>
			)}
			{sounds && (
				<span className={cn(label, "decoration-[#F59E0B] decoration-dotted")}>
					{t("report.marks.sound")}
				</span>
			)}
			{lines.some(isUpgrade) && (
				<span className="inline-flex items-center gap-1 text-ink">
					<LightbulbIcon className="size-4" />
					{t("report.marks.upgrade")}
				</span>
			)}
		</p>
	);
}

export function ReportTranscript({
	tutor,
	messages,
	problems,
	strength,
	focused,
}: {
	tutor: CallTutor;
	messages: ReviewMessage[];
	problems: ReviewProblem[];
	strength?: ReviewData["strength"];
	/** The turn a link pointed to. */
	focused?: string;
}) {
	const { t } = useTranslation("app");
	const times = useMemo(() => turnTimes(messages), [messages]);
	if (!messages.length)
		return (
			<p className="py-8 text-center text-slate-ink">
				{t("tutor.noTranscript")}
			</p>
		);
	return (
		<section aria-label={t("tutor.transcript")} className="space-y-6">
			<Legend problems={problems} />
			{messages.map((message) => {
				const learner = message.role === "user";
				const seconds = times.get(message.id);
				return (
					<article
						key={message.id}
						id={`turn-${message.id}`}
						tabIndex={-1}
						className={cn(
							"flex scroll-mt-28 flex-col items-start outline-none",
							learner && "items-end",
						)}
					>
						<div className="mb-1 flex items-center gap-2 text-slate-ink text-sm">
							{!learner && (
								<img
									src={`/images/home/tutor-${tutor.id}.jpg`}
									alt=""
									className="size-6 rounded-full object-cover object-top"
								/>
							)}
							<span className="font-medium">
								{learner ? t("tutor.you") : tutor.name}
							</span>
							{seconds !== undefined && (
								<span className="tabular-nums">{clock(seconds)}</span>
							)}
							{(message.audioUrl || !learner) && (
								<Listen
									id={message.id}
									url={message.audioUrl}
									text={message.content}
									label={t(learner ? "tutor.yourRecording" : "tutor.listen")}
									className="-mx-1.5 min-h-9 min-w-9 bg-transparent text-slate-ink hover:bg-mist hover:text-cobalt"
								/>
							)}
						</div>
						<p
							lang="en"
							dir="ltr"
							className={cn(
								"max-w-[90%] whitespace-pre-wrap rounded-[18px] px-3.5 py-2.5 text-sm leading-relaxed transition-shadow duration-300 [overflow-wrap:anywhere] sm:max-w-[82%] sm:px-4 sm:text-[15px]",
								learner
									? "rounded-br-md bg-cobalt text-white"
									: "rounded-bl-md bg-[#F0F2F6] text-ink",
								focused === message.id &&
									"ring-2 ring-sky-bottom ring-offset-3",
							)}
						>
							{learner ? (
								<Reply message={message} problems={problems} />
							) : (
								message.content
							)}
						</p>
						{strength?.messageId === message.id && (
							<div className="mt-2 flex max-w-[90%] items-start gap-2 text-sm sm:max-w-[82%]">
								<CheckCircleIcon
									variant="filled"
									className="mt-px size-[18px] shrink-0 text-emerald-600"
								/>
								<p>
									<span className="font-medium">{t("report.wellSaid")}</span>{" "}
									<span lang="en" dir="ltr" className="text-slate-ink">
										{strength.explanation}
									</span>
								</p>
							</div>
						)}
					</article>
				);
			})}
		</section>
	);
}
