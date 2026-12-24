import {
	hesitantLines,
	type LinePart,
} from "@english.now/api/services/report-view";
import { useTranslation } from "@english.now/i18n";
import type { ReviewData } from "@/types/conversation-review";
import { Listen } from "./report-audio";
import { useReport } from "./report-context";

type Speech = NonNullable<ReviewData["speech"]>;

/** How far the scale runs past the comfortable range, in words per minute. */
const MARGIN = 55;

export function Pace({ pace }: { pace: NonNullable<Speech["pace"]> }) {
	const { t } = useTranslation("app");
	const { wordsPerMinute, low, high } = pace;
	const from = Math.max(0, low - MARGIN);
	const to = high + MARGIN;
	const at = (value: number) =>
		Math.min(98, Math.max(2, ((value - from) / (to - from)) * 100));
	const level =
		wordsPerMinute < low ? "slow" : wordsPerMinute > high ? "fast" : "right";
	const columns = {
		gridTemplateColumns: `${low - from}fr ${high - low}fr ${to - high}fr`,
	};
	return (
		<div className="rounded-2xl border border-rule px-4 pt-4 pb-3.5">
			<p className="font-semibold text-[19px] tracking-[-0.015em]">
				{t("report.wordsPerMinute", { count: wordsPerMinute })}
			</p>
			<p className="mt-0.5 max-w-[62ch] text-[15px] text-slate-ink leading-relaxed">
				{t(`report.pace.${level}Tip`)}
			</p>
			{/* A number line keeps running left to right in every language. */}
			<div dir="ltr" aria-hidden className="mt-3">
				<div className="relative h-6">
					<span
						className="-translate-x-1/2 absolute bottom-1 whitespace-nowrap font-semibold text-[13px]"
						style={{
							left: `${Math.min(94, Math.max(6, at(wordsPerMinute)))}%`,
						}}
					>
						{t("report.pace.you")}
					</span>
				</div>
				<div className="relative">
					<div className="grid gap-[3px]" style={columns}>
						<span className="h-2.5 rounded-s-full bg-[#E3E8EF]" />
						<span className="h-2.5 bg-emerald-400" />
						<span className="h-2.5 rounded-e-full bg-[#E3E8EF]" />
					</div>
					<span
						className="-translate-x-1/2 -inset-y-1 absolute w-1.5 rounded-full bg-ink ring-2 ring-white"
						style={{ left: `${at(wordsPerMinute)}%` }}
					/>
				</div>
				<div className="mt-1.5 text-[13px] text-slate-ink">
					<div className="relative h-5 tabular-nums">
						{[low, high].map((value) => (
							<span
								key={value}
								className="-translate-x-1/2 absolute"
								style={{ left: `${at(value)}%` }}
							>
								{value}
							</span>
						))}
					</div>
					<div className="grid gap-[3px]" style={columns}>
						<span>{t("report.pace.slow")}</span>
						<span className="text-center">{t("report.pace.right")}</span>
						<span className="text-end">{t("report.pace.fast")}</span>
					</div>
				</div>
			</div>
		</div>
	);
}

function Moment({ part: { kind, text, seconds } }: { part: LinePart }) {
	const { t } = useTranslation("app");
	if (kind === "text") return text;
	if (kind === "pause")
		return (
			<span
				role="img"
				aria-label={t("report.pauseLength", { seconds })}
				title={t("report.pauseLength", { seconds })}
				className="me-1.5 inline-flex h-[22px] items-center rounded-full bg-track px-2 align-baseline font-medium text-slate-ink text-xs tabular-nums"
			>
				{seconds}s
			</span>
		);
	if (kind === "repeat")
		return (
			<span className="underline decoration-2 decoration-[#F59E0B] underline-offset-4">
				{text}
			</span>
		);
	return (
		<span className="rounded-md bg-amber-100 px-1 text-amber-900">
			{text || "um"}
		</span>
	);
}

export function Smoothness({
	hesitations,
}: {
	hesitations: NonNullable<Speech["hesitations"]>;
}) {
	const { t } = useTranslation("app");
	const { replies } = useReport();
	const count = (kind: string) =>
		hesitations.filter((moment) => moment.kind === kind).length;
	const totals = [
		["pauses", count("pause")],
		["fillers", count("filler")],
		["restarts", count("repeat")],
	] as const;
	return (
		<div className="divide-y divide-rule rounded-2xl border border-rule">
			<p className="flex flex-wrap gap-x-5 gap-y-1 px-4 py-3 font-medium text-[15px]">
				{totals.map(([name, total]) =>
					total ? (
						<span key={name}>{t(`report.${name}`, { count: total })}</span>
					) : null,
				)}
			</p>
			{hesitantLines(hesitations, replies).map(({ message, parts }) => (
				<div
					key={message.id}
					className="flex items-start justify-between gap-3 py-3 ps-4 pe-3"
				>
					<p
						lang="en"
						dir="ltr"
						className="min-w-0 pt-1.5 text-[15px] leading-relaxed [overflow-wrap:anywhere]"
					>
						{parts.map((part, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: Two fillers can share one spot in the text.
							<Moment key={index} part={part} />
						))}
					</p>
					{message.audioUrl && (
						<Listen
							id={`flow-${message.id}`}
							text=""
							url={message.audioUrl}
							label={t("tutor.yourRecording")}
							className="bg-mist text-slate-ink hover:bg-track"
						/>
					)}
				</div>
			))}
		</div>
	);
}
