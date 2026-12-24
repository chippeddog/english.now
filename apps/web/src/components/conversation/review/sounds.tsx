import {
	ENGLISH_SOUNDS,
	getSound,
} from "@english.now/api/services/english-sounds";
import { messageOf } from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import { slipMark } from "@/components/mistake-bank/slip";
import { cn } from "@/lib/utils";
import type { ReviewData, ReviewProblem } from "@/types/conversation-review";
import { Listen, useReportAudio } from "./report-audio";
import { useReport } from "./report-context";

export function SoundTile({
	ipa,
	className,
}: {
	ipa: string;
	className?: string;
}) {
	return (
		<span
			lang="en"
			dir="ltr"
			className={cn(
				"grid h-11 min-w-11 shrink-0 place-items-center rounded-xl bg-[#FFD0B5] px-2 font-semibold text-ink text-xl",
				className,
			)}
		>
			{ipa}
		</span>
	);
}

/** A word with the letters of its difficult sound marked. */
export function MarkedWord({
	text,
	highlightIndex: start,
	highlightEndIndex: end,
}: {
	text: string;
	highlightIndex?: number;
	/** Inclusive. */
	highlightEndIndex?: number;
}) {
	if (start === undefined) return text;
	const stop = (end ?? start) + 1;
	return (
		<>
			{text.slice(0, start)}
			<span className={slipMark}>{text.slice(start, stop)}</span>
			{text.slice(stop)}
		</>
	);
}

type SpokenWord = NonNullable<ReviewProblem["pronunciationTargets"]>[number] & {
	audioUrl?: string | null;
};

const listen = "min-h-9 bg-white px-2.5 text-[13px]";

/** Words with a difficult sound: the learner's own take, then a model. */
export function SoundWords({ id, words }: { id: string; words: SpokenWord[] }) {
	const { t } = useTranslation("app");
	return (
		<ul className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
			{words.map((word) => {
				const key = `${id}-${word.messageId}-${word.transcriptSpan?.start}-${word.text}`;
				return (
					<li
						key={key}
						className="flex items-center justify-between gap-3 rounded-xl bg-mist py-2 ps-3.5 pe-2 sm:block sm:px-3 sm:pt-2.5 sm:pb-3"
					>
						<p
							lang="en"
							dir="ltr"
							className="min-w-0 font-medium text-[17px] [overflow-wrap:anywhere] sm:mb-2"
						>
							<MarkedWord {...word} />
						</p>
						<div className="flex shrink-0 gap-1.5">
							{word.audioUrl && (
								<Listen
									id={`me-${key}`}
									text=""
									url={word.audioUrl}
									part={word.audio}
									label={t("tutor.yourRecording")}
									className={cn(listen, "text-ink hover:bg-track")}
								>
									{t("report.me")}
								</Listen>
							)}
							<Listen
								id={`model-${key}`}
								text={word.text}
								label={t("report.listenWord", { text: word.text })}
								className={listen}
							>
								{t("report.model")}
							</Listen>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

/** The words behind one correction, played from this session's recordings. */
export function ProblemWords({ problem }: { problem: ReviewProblem }) {
	const { replies } = useReport();
	const words = (problem.pronunciationTargets ?? []).map((word) => {
		const id = word.messageId ?? messageOf(problem, replies)?.id;
		return {
			...word,
			audioUrl: replies.find((reply) => reply.id === id)?.audioUrl,
		};
	});
	return <SoundWords id={problem.id} words={words} />;
}

type Measured = NonNullable<
	NonNullable<ReviewData["speech"]>["sounds"]
>[number];

const GROUPS = [
	{ status: "weak", bar: "bg-[#F43F5E]" },
	{ status: "inconsistent", bar: "bg-[#F59E0B]" },
	{ status: "solid", bar: "bg-emerald-500" },
	{ status: "unclear", bar: "bg-[#CFD7E3]" },
] as const;

export function SoundMap({ sounds }: { sounds: Measured[] }) {
	const { t } = useTranslation("app");
	const { play } = useReportAudio();
	const [selected, setSelected] = useState<string>();
	const measured = new Map(sounds.map((sound) => [sound.phoneme, sound]));
	const all = Object.entries(ENGLISH_SOUNDS).map(([phoneme, sound]) => ({
		phoneme,
		...sound,
		status: measured.get(phoneme)?.status ?? "unclear",
	}));
	const current = getSound(selected);
	const words = measured.get(selected ?? "")?.words ?? [];
	return (
		<div className="divide-y divide-rule overflow-hidden rounded-2xl border border-rule">
			{GROUPS.map(({ status, bar }) => {
				const group = all.filter((sound) => sound.status === status);
				if (!group.length) return null;
				return (
					<div
						key={status}
						className="grid gap-x-4 gap-y-2 px-4 py-3.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]"
					>
						<h4 className="font-medium text-sm sm:pt-2">
							{t(`report.sounds.${status}`)}
						</h4>
						<div dir="ltr" className="flex flex-wrap gap-1.5 rtl:justify-end">
							{group.map(({ phoneme, ipa, word }) => (
								<button
									key={phoneme}
									type="button"
									lang="en"
									aria-pressed={selected === phoneme}
									aria-label={`${ipa}, ${t("report.asIn", { word })}`}
									onClick={() => {
										setSelected(phoneme);
										play({ id: `sound-${phoneme}`, text: word });
									}}
									className={cn(
										"relative h-10 min-w-11 cursor-pointer rounded-lg bg-mist ps-3.5 pe-2.5 font-medium text-base outline-none hover:bg-track focus-visible:ring-2 focus-visible:ring-signal",
										selected === phoneme && "bg-ice text-cobalt hover:bg-ice",
									)}
								>
									<span
										aria-hidden
										className={cn(
											"absolute inset-y-2 start-1.5 w-[3px] rounded-full",
											bar,
										)}
									/>
									{ipa}
								</button>
							))}
						</div>
					</div>
				);
			})}
			<div
				aria-live="polite"
				className="flex min-h-18 items-center gap-3 bg-mist px-4 py-3 text-sm leading-relaxed"
			>
				{current && selected ? (
					<>
						<SoundTile ipa={current.ipa} className="bg-white" />
						<div className="min-w-0 flex-1">
							<p className="font-medium text-[15px]">
								{t("report.asIn", { word: current.word })}
							</p>
							<p lang="en" dir="ltr" className="text-slate-ink">
								{current.tip}
							</p>
							{words.length > 0 && (
								<p className="mt-1 text-slate-ink">
									{t("report.heardIn")}{" "}
									<span lang="en" dir="ltr" className="font-medium text-ink">
										{words.join(", ")}
									</span>
								</p>
							)}
						</div>
						<Listen
							id={`sound-${selected}`}
							text={current.word}
							label={t("report.listenWord", { text: current.word })}
							className="bg-white"
						/>
					</>
				) : (
					<p className="text-slate-ink">{t("report.tapSound")}</p>
				)}
			</div>
		</div>
	);
}
