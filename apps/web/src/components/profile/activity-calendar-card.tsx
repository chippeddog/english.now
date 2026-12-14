import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	FlameIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

const WEEKDAY_REFERENCE_DATES = [
	"2024-01-01",
	"2024-01-02",
	"2024-01-03",
	"2024-01-04",
	"2024-01-05",
	"2024-01-06",
	"2024-01-07",
].map((date) => new Date(`${date}T12:00:00Z`));

const CALENDAR_SKELETON_KEYS = Array.from(
	{ length: 35 },
	(_, index) => `cal-sk-${index}`,
);

function getTodayYMD(timezone: string): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date());
}

function formatDuration(seconds: number, t: (key: string) => string): string {
	if (seconds <= 0) return `0 ${t("practiceTime.minShort")}`;
	if (seconds < 60) {
		return `${Math.max(1, Math.round(seconds))} ${t("practiceTime.secShort")}`;
	}
	const mins = Math.round(seconds / 60);
	if (mins < 60) return `${mins} ${t("practiceTime.minShort")}`;
	const hours = Math.floor(mins / 60);
	const rem = mins % 60;
	return rem > 0
		? `${hours}h ${rem} ${t("practiceTime.minShort")}`
		: `${hours}h`;
}

export default function ActivityCalendarCard({
	currentStreak,
	longestStreak,
	dailyGoal,
	timezone,
	className,
}: {
	currentStreak: number;
	longestStreak: number;
	dailyGoal: number;
	timezone: string;
	className?: string;
}) {
	const { t, i18n } = useTranslation("app");
	const trpc = useTRPC();
	const language = i18n.resolvedLanguage || i18n.language || "en";

	const todayYMD = useMemo(() => getTodayYMD(timezone), [timezone]);
	const [monthOffset, setMonthOffset] = useState(0);

	const { monthKey, monthLabel, leadingEmpty, daysInMonth } = useMemo(() => {
		const first = new Date(`${todayYMD.slice(0, 7)}-01T12:00:00Z`);
		first.setUTCMonth(first.getUTCMonth() + monthOffset);
		const year = first.getUTCFullYear();
		const monthIndex = first.getUTCMonth();
		const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
		const label = new Intl.DateTimeFormat(language, {
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		}).format(first);
		const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
		const leading = (first.getUTCDay() + 6) % 7;

		return {
			monthKey: key,
			monthLabel: label,
			leadingEmpty: leading,
			daysInMonth: lastDay,
		};
	}, [language, monthOffset, todayYMD]);

	const { data: monthActivity, isLoading } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({
			timezone,
			month: monthKey,
		}),
	);

	const secondsByDate = useMemo(() => {
		const map = new Map<string, number>();
		for (const item of monthActivity ?? []) {
			map.set(item.date, item.seconds);
		}
		return map;
	}, [monthActivity]);

	const activeDaysCount = useMemo(() => {
		let count = 0;
		for (const seconds of secondsByDate.values()) {
			if (seconds > 0) count += 1;
		}
		return count;
	}, [secondsByDate]);

	const totalMonthSeconds = useMemo(() => {
		let total = 0;
		for (const seconds of secondsByDate.values()) {
			total += seconds;
		}
		return total;
	}, [secondsByDate]);

	const weekdayLabels = useMemo(() => {
		const formatter = new Intl.DateTimeFormat(language, { weekday: "narrow" });
		return WEEKDAY_REFERENCE_DATES.map((date) => formatter.format(date));
	}, [language]);

	const dateTooltipFormatter = useMemo(
		() =>
			new Intl.DateTimeFormat(language, {
				month: "short",
				day: "numeric",
				timeZone: "UTC",
			}),
		[language],
	);

	const goalSeconds = (dailyGoal || 5) * 60;

	const cells = useMemo(() => {
		const items: Array<{
			key: string;
			day: number | null;
			ymd: string | null;
		}> = [];
		for (let i = 0; i < leadingEmpty; i++) {
			items.push({ key: `empty-${i}`, day: null, ymd: null });
		}
		for (let day = 1; day <= daysInMonth; day++) {
			const ymd = `${monthKey}-${String(day).padStart(2, "0")}`;
			items.push({ key: ymd, day, ymd });
		}
		return items;
	}, [daysInMonth, leadingEmpty, monthKey]);

	return (
		<Panel className={cn("overflow-hidden", className)}>
			<div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3.5">
				<div className="flex items-center gap-2.5">
					<span
						className={cn(
							"flex size-9 shrink-0 items-center justify-center rounded-xl",
							currentStreak > 0 ? "bg-orange-50" : "bg-[#F5F7FA]",
						)}
					>
						<FlameIcon
							variant={currentStreak > 0 ? "filled" : "outlined"}
							className={cn(
								"size-5",
								currentStreak > 0 ? "text-orange-500" : "text-[#8892A4]",
							)}
						/>
					</span>
					<div>
						<p className="font-semibold text-[#172033] text-[15px] tabular-nums leading-tight">
							{currentStreak > 0
								? t("profile.streak.dayStreak", { count: currentStreak })
								: t("profile.streak.noStreak")}
						</p>
						<p className="mt-0.5 text-[#5B6478] text-xs">
							{t("profile.streak.title")}
						</p>
					</div>
				</div>

				{longestStreak > 0 ? (
					<span className="shrink-0 rounded-lg bg-[#F5F7FA] px-2.5 py-1 font-medium text-[#5B6478] text-xs tabular-nums">
						{t("profile.streak.best", { count: longestStreak })}
					</span>
				) : null}
			</div>

			<div className={cn("border-t px-4 py-3.5", RULE)}>
				<div className="mb-3 flex items-center justify-between gap-2">
					<button
						type="button"
						onClick={() => setMonthOffset((prev) => prev - 1)}
						aria-label={t("profile.streak.previousMonth")}
						className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#5B6478] outline-none transition-colors hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<ChevronLeftIcon className="size-4" />
					</button>
					<span className="font-medium text-[#172033] text-sm capitalize">
						{monthLabel}
					</span>
					<button
						type="button"
						disabled={monthOffset === 0}
						onClick={() => setMonthOffset((prev) => Math.min(0, prev + 1))}
						aria-label={t("profile.streak.nextMonth")}
						className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#5B6478] outline-none transition-colors hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
					>
						<ChevronRightIcon className="size-4" />
					</button>
				</div>

				<div className="mb-1.5 grid grid-cols-7 gap-1">
					{weekdayLabels.map((label, index) => (
						<span
							key={`${index}-${label}`}
							className="text-center font-medium text-[#8892A4] text-[11px]"
						>
							{label}
						</span>
					))}
				</div>

				{isLoading ? (
					<div className="grid grid-cols-7 gap-1">
						{CALENDAR_SKELETON_KEYS.map((key) => (
							<div key={key} className="flex justify-center py-0.5">
								<Skeleton className="size-8 rounded-full" />
							</div>
						))}
					</div>
				) : (
					<div className="grid grid-cols-7 gap-1">
						{cells.map((cell) => {
							if (!cell.day || !cell.ymd) {
								return <div key={cell.key} className="size-8" />;
							}

							const seconds = secondsByDate.get(cell.ymd) ?? 0;
							const isPracticed = seconds > 0;
							const metGoal = seconds >= goalSeconds;
							const isToday = cell.ymd === todayYMD;
							const isFuture = cell.ymd > todayYMD;
							const formattedDate = dateTooltipFormatter.format(
								new Date(`${cell.ymd}T12:00:00Z`),
							);

							return (
								<div key={cell.key} className="flex justify-center py-0.5">
									<Tooltip>
										<TooltipTrigger asChild>
											<button
												type="button"
												disabled={isFuture}
												aria-label={`${formattedDate}: ${
													isPracticed
														? formatDuration(seconds, t)
														: t("profile.streak.noPractice")
												}`}
												className={cn(
													"flex size-8 items-center justify-center rounded-full text-xs tabular-nums outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
													metGoal
														? "bg-orange-400/90 font-semibold text-white hover:bg-orange-500"
														: isPracticed
															? "bg-orange-100 font-semibold text-orange-800 hover:bg-orange-200/80"
															: isFuture
																? "cursor-default text-[#B4BCCB]"
																: "bg-[#F5F7FA] text-[#5B6478] hover:bg-[#EAEFF5]",
													isToday &&
														(isPracticed
															? "ring-2 ring-orange-500/40 ring-offset-1"
															: "bg-white font-semibold text-[#172033] ring-1.5 ring-[#1D92FB]"),
												)}
											>
												{cell.day}
											</button>
										</TooltipTrigger>
										{!isFuture ? (
											<TooltipContent side="top" className="text-xs">
												<p className="font-medium">{formattedDate}</p>
												<p className="opacity-80">
													{isPracticed
														? formatDuration(seconds, t)
														: t("profile.streak.noPractice")}
												</p>
											</TooltipContent>
										) : null}
									</Tooltip>
								</div>
							);
						})}
					</div>
				)}
			</div>

			<div
				className={cn(
					"flex items-center justify-between border-t bg-[#FAFBFD] px-4 py-2.5 text-xs",
					RULE,
				)}
			>
				<span className="font-medium text-[#5B6478] tabular-nums">
					{t("profile.streak.activeDays", { count: activeDaysCount })}
				</span>
				<span className="font-medium text-[#172033] tabular-nums">
					{t("profile.streak.totalThisMonth", {
						time: formatDuration(totalMonthSeconds, t),
					})}
				</span>
			</div>
		</Panel>
	);
}
