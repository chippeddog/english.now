import { useTranslation } from "@english.now/i18n";
import { Flame } from "lucide-react";
import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getTodayIndex, getWeekDates } from "@/utils/date";
import { Panel, RULE } from "./shared";

const WEEKDAY_REFERENCE_DATES = [
	"2024-01-01",
	"2024-01-02",
	"2024-01-03",
	"2024-01-04",
	"2024-01-05",
	"2024-01-06",
	"2024-01-07",
].map((date) => new Date(`${date}T12:00:00Z`));

function GoalRing({ progress }: { progress: number }) {
	const radius = 42;
	const circumference = 2 * Math.PI * radius;
	return (
		<svg
			viewBox="0 0 100 100"
			className="-rotate-90 absolute inset-0 size-full"
			aria-hidden="true"
		>
			<circle
				cx="50"
				cy="50"
				r={radius}
				fill="none"
				stroke="#EEF1F5"
				strokeWidth="8"
			/>
			<circle
				cx="50"
				cy="50"
				r={radius}
				fill="none"
				stroke="url(#home-goal-ring)"
				strokeWidth="8"
				strokeLinecap="round"
				strokeDasharray={circumference}
				strokeDashoffset={circumference * (1 - Math.min(1, progress))}
				className="transition-[stroke-dashoffset] duration-500"
			/>
			<defs>
				<linearGradient id="home-goal-ring" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stopColor="#4193FF" />
					<stop offset="100%" stopColor="#2458D3" />
				</linearGradient>
			</defs>
		</svg>
	);
}

export default function TodayProgress({
	practiceData,
	dailyGoal,
	timezone,
	currentStreak,
	longestStreak,
	activityDates,
	isLoading,
}: {
	practiceData: { date: string; seconds: number }[];
	dailyGoal: number;
	timezone: string;
	currentStreak: number;
	longestStreak: number;
	activityDates: string[];
	isLoading: boolean;
}) {
	const { t, i18n } = useTranslation("app");
	const language = i18n.resolvedLanguage || i18n.language || "en";

	const weekDates = useMemo(() => getWeekDates(timezone), [timezone]);
	const todayIndex = getTodayIndex(timezone);
	const todayDate = weekDates[todayIndex];
	const todayMinutes = Math.floor(
		(practiceData.find((day) => day.date === todayDate)?.seconds ?? 0) / 60,
	);
	const goalProgress = dailyGoal > 0 ? todayMinutes / dailyGoal : 0;
	const minutesLeft = Math.max(0, dailyGoal - todayMinutes);
	const activeDays = useMemo(() => new Set(activityDates), [activityDates]);
	const weekdayLabels = useMemo(() => {
		const formatter = new Intl.DateTimeFormat(language, { weekday: "narrow" });
		return WEEKDAY_REFERENCE_DATES.map((date) => formatter.format(date));
	}, [language]);

	return (
		<Panel className="flex flex-col p-5">
			<h2 className="font-semibold text-[#172033] text-[15px]">
				{t("home.today.title")}
			</h2>

			<div className="mt-4 flex items-center gap-5">
				<div className="relative size-24 shrink-0">
					{isLoading ? (
						<Skeleton className="size-full rounded-full" />
					) : (
						<>
							<GoalRing progress={goalProgress} />
							<div className="absolute inset-0 flex flex-col items-center justify-center">
								<span className="font-semibold text-[#172033] text-[1.625rem] tabular-nums leading-none">
									{todayMinutes}
								</span>
								<span className="mt-1 text-[#5B6478] text-[11px]">
									{t("home.today.ofGoal", { goal: dailyGoal })}
								</span>
							</div>
						</>
					)}
				</div>
				<div className="min-w-0">
					<p className="font-medium text-[#172033] leading-snug">
						{goalProgress >= 1
							? t("home.today.goalReached")
							: t("home.today.goalLeft", { count: minutesLeft })}
					</p>
					<p className="mt-1 text-[#5B6478] text-sm leading-snug">
						{t("home.today.goalHint")}
					</p>
				</div>
			</div>

			<div className={cn("mt-5 border-t pt-4", RULE)}>
				<div className="flex items-center justify-between gap-3">
					<p className="flex items-center gap-1.5 font-medium text-[#172033]">
						<Flame
							className={cn(
								"size-4",
								currentStreak > 0
									? "fill-orange-400 text-orange-500"
									: "text-neutral-400",
							)}
						/>
						{currentStreak > 0
							? t("home.today.streak", { count: currentStreak })
							: t("home.today.noStreak")}
					</p>
					{longestStreak > 0 ? (
						<span className="text-[#5B6478] text-xs">
							{t("home.today.best", { count: longestStreak })}
						</span>
					) : null}
				</div>
				<ol className="mt-3 grid grid-cols-7 gap-1.5">
					{weekDates.map((date, index) => {
						const isActive = activeDays.has(date);
						const isToday = index === todayIndex;
						return (
							<li key={date} className="flex flex-col items-center gap-1.5">
								<span
									className={cn(
										"text-[11px]",
										isToday ? "font-semibold text-[#172033]" : "text-[#5B6478]",
									)}
								>
									{weekdayLabels[index]}
								</span>
								<span
									className={cn(
										"flex size-7 items-center justify-center rounded-full",
										isActive
											? "bg-orange-100"
											: isToday
												? "border border-orange-300 border-dashed"
												: "bg-[#F5F7FA]",
									)}
								>
									{isActive ? (
										<Flame className="size-3.5 fill-orange-400 text-orange-500" />
									) : null}
									<span className="sr-only">
										{isActive ? t("home.today.practiced") : ""}
									</span>
								</span>
							</li>
						);
					})}
				</ol>
			</div>
		</Panel>
	);
}
