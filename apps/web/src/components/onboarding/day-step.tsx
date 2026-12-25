import { useTranslation } from "@english.now/i18n";
import { motion, useReducedMotion } from "motion/react";
import { LogoMark } from "@/components/logo";
import { formatUnit } from "@/lib/format-unit";
import { cn } from "@/lib/utils";
import { MascotNote } from "./mascot-note";
import { StepHeading } from "./step-heading";

const START = 8;
const HOURS = [8, 10, 12, 14, 16, 18];
/** Height of one hour, in rem. */
const HOUR = 2.125;

const EVENTS = [
	{ id: "meeting", from: 8.25, to: 9.75, tint: "bg-[#F1E9FF]" },
	{ id: "focus", from: 9.85, to: 11.9, tint: "bg-[#FFF3D6]" },
	{ id: "lunch", from: 12, to: 13.1, tint: "bg-[#E6F9E4]" },
	{ id: "errands", from: 14.65, to: 16.1, tint: "bg-[#FFE9DC]" },
	{ id: "gym", from: 16.2, to: 17.75, tint: "bg-[#F1E9FF]" },
] as const;

const place = (from: number, to: number) => ({
	top: `${(from - START) * HOUR}rem`,
	height: `${(to - from) * HOUR}rem`,
});

/** A busy day with one gap, filled by the daily goal the learner chose. */
export default function DayStep({ minutes }: { minutes: number }) {
	const { t, i18n } = useTranslation("onboarding");
	const locale = i18n.resolvedLanguage ?? "en";
	const reduceMotion = useReducedMotion();
	const time = formatUnit(locale, minutes, "minute");
	const clock = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, {
		hour: "numeric",
	});

	return (
		<>
			<StepHeading title={t("day.title")} />
			<div className="mx-auto w-full max-w-md">
				<div
					aria-hidden="true"
					className="-mx-4 relative px-4 [mask-image:linear-gradient(transparent,black_14%,black_86%,transparent)]"
					style={{ height: `${10 * HOUR + 1}rem` }}
				>
					{HOURS.map((hour) => (
						<div
							key={hour}
							className="absolute inset-x-4 flex h-4 items-center gap-3"
							style={{ top: `${(hour - START) * HOUR}rem` }}
						>
							<span className="w-12 shrink-0 text-end text-slate-ink text-xs tabular-nums">
								{clock.format(new Date(2026, 0, 5, hour))}
							</span>
							<span className="h-px flex-1 bg-rule" />
						</div>
					))}
					<div className="absolute inset-y-2 start-21 end-4">
						{EVENTS.map((event) => (
							<div
								key={event.id}
								className={cn(
									"absolute inset-x-0 overflow-hidden rounded-xl px-3.5 py-2 font-medium text-ink/65 text-sm shadow-[0_0_0_2px_white]",
									event.tint,
								)}
								style={place(event.from, event.to)}
							>
								{t(`day.events.${event.id}`)}
							</div>
						))}
						<motion.div
							initial={
								reduceMotion ? false : { opacity: 0, scale: 0.86, y: 10 }
							}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							transition={{
								type: "spring",
								stiffness: 320,
								damping: 20,
								delay: 0.45,
							}}
							className="-inset-x-1.5 absolute flex items-center gap-2.5 rounded-[14px] bg-linear-to-t from-sky-bottom to-sky-top px-3 font-semibold text-[15px] text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.4),0_0_0_3px_white,0_14px_28px_-8px_rgb(29_146_251/0.55)]"
							style={place(13.15, 14.6)}
						>
							<LogoMark className="size-7 rounded-[10px] ring-2 ring-white/70" />
							<span className="min-w-0 flex-1 truncate">English Now</span>
							<span className="shrink-0 tabular-nums">{time}</span>
						</motion.div>
					</div>
				</div>
				<MascotNote>{t("day.note", { time })}</MascotNote>
			</div>
		</>
	);
}
