import { useTranslation } from "@english.now/i18n";
import { motion, useReducedMotion } from "motion/react";
import { formatUnit } from "@/lib/format-unit";
import { cn } from "@/lib/utils";
import { MascotNote } from "./mascot-note";
import {
	ELEVATED_CARD_SHADOW,
	FOCUS_AREAS,
	type FocusAreaOption,
} from "./onboarding-data";
import { StepHeading } from "./step-heading";

const WEEKS = 12;
const WIDTH = 480;
const HEIGHT = 200;

type Band = FocusAreaOption & {
	/** Top edge at the end of each week, as a share of the final total. */
	edge: number[];
	/** The edge of the band below. */
	base: number[];
};

/**
 * Splits the daily goal between the chosen skills and adds it up week by week.
 * Weeks vary a little, as real ones do, but always reach the exact total.
 */
function forecast(focus: string[]): Band[] {
	const chosen = FOCUS_AREAS.filter((area) => focus.includes(area.id));
	const areas = chosen.length > 0 ? chosen : FOCUS_AREAS;
	const weight = (area: FocusAreaOption, week: number) =>
		(area.id === "speaking" ? 1.5 : 1) *
		(1 + 0.45 * Math.sin(week * 1.3 + FOCUS_AREAS.indexOf(area) * 2.1));

	const running = areas.map((area) => {
		let sum = 0;
		return [
			0,
			...Array.from({ length: WEEKS }, (_, week) => {
				sum += weight(area, week);
				return sum;
			}),
		];
	});
	const total = running.reduce((sum, series) => sum + (series.at(-1) ?? 0), 0);

	let base = Array.from({ length: WEEKS + 1 }, () => 0);
	// Speaking is listed first and sits on top of the stack.
	return areas
		.map((area, index) => ({ area, series: running[index] ?? [] }))
		.reverse()
		.map(({ area, series }) => {
			const edge = series.map(
				(value, week) => (base[week] ?? 0) + value / total,
			);
			const band = { ...area, edge, base };
			base = edge;
			return band;
		});
}

const x = (week: number) => (week / WEEKS) * WIDTH;
const y = (share: number) => HEIGHT - 4 - share * (HEIGHT - 8);

/** A smooth line through the weekly totals. */
function line(edge: number[]) {
	return edge
		.map((share, week) => {
			if (week === 0) return `${x(0)} ${y(share)}`;
			const middle = x(week - 0.5);
			return `C ${middle} ${y(edge[week - 1] ?? 0)} ${middle} ${y(share)} ${x(week)} ${y(share)}`;
		})
		.join(" ");
}

function area({ edge, base }: Band) {
	// The base runs back from the last week to the first.
	const back = [...base].reverse().map((share, index) => {
		const week = WEEKS - index;
		if (index === 0) return `L ${x(week)} ${y(share)}`;
		const middle = x(week + 0.5);
		return `C ${middle} ${y(base[week + 1] ?? 0)} ${middle} ${y(share)} ${x(week)} ${y(share)}`;
	});
	return `M ${line(edge)} ${back.join(" ")} Z`;
}

export default function GrowthStep({
	minutes,
	focus,
}: {
	minutes: number;
	focus: string[];
}) {
	const { t, i18n } = useTranslation("onboarding");
	const locale = i18n.resolvedLanguage ?? "en";
	const reduceMotion = useReducedMotion();
	const bands = forecast(focus);
	const hours = Math.round((minutes * 7 * WEEKS) / 60);

	return (
		<>
			<StepHeading title={t("growth.title")} />
			<div
				className={cn(
					"mx-auto w-full max-w-md rounded-3xl bg-white p-5 sm:p-6",
					ELEVATED_CARD_SHADOW,
				)}
			>
				<p className="font-semibold text-[1.75rem] text-ink leading-tight tracking-[-0.03em]">
					{t("growth.total", { time: formatUnit(locale, hours, "hour") })}
				</p>
				<p className="mt-0.5 text-slate-ink text-sm">
					{t("growth.basis", {
						weeks: formatUnit(locale, WEEKS, "week"),
						time: formatUnit(locale, minutes, "minute"),
					})}
				</p>

				{/* Time runs left to right in every language. */}
				<div
					aria-hidden="true"
					dir="ltr"
					className="relative mt-5 mr-5 h-48 short:h-40"
				>
					{[0, 1, 2, 3].map((row) => (
						<span
							key={row}
							className="absolute inset-x-0 border-rule border-t border-dashed"
							style={{ top: `${2 + row * 25}%` }}
						/>
					))}
					<motion.svg
						aria-hidden="true"
						viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
						preserveAspectRatio="none"
						className="absolute inset-0 size-full rounded-b-xl"
						initial={reduceMotion ? false : { clipPath: "inset(0 100% 0 0)" }}
						animate={{ clipPath: "inset(0 0% 0 0)" }}
						transition={{ duration: 1, delay: 0.25, ease: [0.4, 0, 0.2, 1] }}
					>
						{bands.map((band) => (
							<path
								key={band.id}
								d={area(band)}
								fill={band.lineColor}
								fillOpacity={0.2}
							/>
						))}
						{bands.map((band) => (
							<path
								key={band.id}
								d={`M ${line(band.edge)}`}
								fill="none"
								stroke={band.lineColor}
								strokeWidth={2.5}
								vectorEffect="non-scaling-stroke"
							/>
						))}
					</motion.svg>
					{bands.map((band, index) => (
						<motion.span
							key={band.id}
							initial={reduceMotion ? false : { opacity: 0, scale: 0.5 }}
							animate={{ opacity: 1, scale: 1 }}
							transition={{
								type: "spring",
								stiffness: 420,
								damping: 22,
								delay: 1.05 + index * 0.08,
							}}
							className={cn(
								"-mt-[18px] -mr-[18px] absolute right-0 flex size-9 items-center justify-center rounded-xl ring-[3px] ring-white",
								band.tintClass,
							)}
							style={{ top: `${(y(band.edge.at(-1) ?? 0) / HEIGHT) * 100}%` }}
						>
							<band.icon className={cn("size-[18px]", band.iconClass)} />
						</motion.span>
					))}
				</div>

				<ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-slate-ink">
					{[...bands].reverse().map((band) => (
						<li key={band.id} className="flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="h-[3px] w-3.5 rounded-full"
								style={{ backgroundColor: band.lineColor }}
							/>
							{t(`focus.options.${band.id}`)}
						</li>
					))}
				</ul>
			</div>
			<MascotNote>{t("time.subtitle")}</MascotNote>
		</>
	);
}
