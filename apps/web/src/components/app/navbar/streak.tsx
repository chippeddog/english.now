import { useTranslation } from "@english.now/i18n";
import { useMemo } from "react";
import { FlameIcon } from "@/components/ui/icons";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getTodayIndex, getWeekDates } from "@/utils/date";

interface StreakProps {
	currentStreak: number;
	longestStreak: number;
	timezone: string | null;
	activityDates?: string[];
	isLoading: boolean;
	variant?: "compact" | "row" | "stat";
	className?: string;
}

const WEEKDAY_REFERENCE_DATES = [
	new Date("2024-01-01T12:00:00Z"),
	new Date("2024-01-02T12:00:00Z"),
	new Date("2024-01-03T12:00:00Z"),
	new Date("2024-01-04T12:00:00Z"),
	new Date("2024-01-05T12:00:00Z"),
	new Date("2024-01-06T12:00:00Z"),
	new Date("2024-01-07T12:00:00Z"),
] as const;

export default function Streak({
	currentStreak,
	longestStreak,
	timezone,
	activityDates = [],
	isLoading,
	variant = "compact",
	className,
}: StreakProps) {
	const { i18n, t } = useTranslation("app");
	const resolvedTimezone =
		timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
	const weekDates = useMemo(
		() => getWeekDates(resolvedTimezone),
		[resolvedTimezone],
	);
	const todayIndex = getTodayIndex(resolvedTimezone);
	const streak = currentStreak ?? 0;
	const activeDays = useMemo(() => new Set(activityDates), [activityDates]);
	const weekdayLabels = useMemo(() => {
		const formatter = new Intl.DateTimeFormat(
			i18n.resolvedLanguage || i18n.language || "en",
			{
				weekday: "narrow",
			},
		);

		return WEEKDAY_REFERENCE_DATES.map((date) => formatter.format(date));
	}, [i18n.language, i18n.resolvedLanguage]);
	return (
		<Popover>
			<PopoverTrigger asChild>
				<button
					type="button"
					className={cn(
						variant === "row"
							? "flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-3 font-medium text-[#525D73] text-sm outline-none transition-[color,background-color,transform] duration-150 hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] active:scale-[0.985] data-[state=open]:bg-[#F5F7FA] data-[state=open]:text-[#172033]"
							: variant === "stat"
								? "flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] data-[state=open]:bg-[#F5F7FA]"
								: "flex h-[32px] cursor-pointer items-center justify-center px-1 py-2",
						className,
					)}
				>
					<div
						className={cn(
							"flex items-center gap-0.5",
							variant === "row" && "flex-1 gap-3",
							variant === "stat" && "gap-1.5",
						)}
					>
						<FlameIcon
							variant={variant === "stat" || streak > 0 ? "filled" : "outlined"}
							className={cn(
								variant === "stat" ? "size-[18px]" : "size-[19px]",
								variant === "stat" && streak === 0
									? "text-[#B8C0CE]"
									: "text-orange-500",
							)}
						/>
						{variant === "row" ? (
							<span className="flex-1 text-left">
								{t("streak.title", { count: streak })}
							</span>
						) : variant === "stat" ? (
							<span
								className={cn(
									"font-semibold text-sm tabular-nums leading-none",
									streak > 0 ? "text-[#172033]" : "text-[#5B6478]",
								)}
							>
								{streak}
							</span>
						) : (
							<p className="ml-0.5 font-semibold text-orange-500 text-sm tracking-tight">
								{currentStreak}
							</p>
						)}
					</div>
				</button>
			</PopoverTrigger>
			<PopoverContent
				className="w-72 rounded-2xl border border-[rgba(23,32,51,0.09)] bg-white p-4 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]"
				align={variant === "row" ? "start" : "end"}
				side={variant === "compact" ? "bottom" : "right"}
				sideOffset={variant === "stat" ? 12 : 6}
			>
				<div className="flex items-center justify-between gap-3">
					<p className="flex items-center gap-1.5 font-medium text-[#172033] text-sm">
						<FlameIcon
							variant={streak > 0 ? "filled" : "outlined"}
							className={cn(
								"size-4",
								streak > 0 ? "text-orange-500" : "text-neutral-400",
							)}
						/>
						{streak > 0
							? t("home.today.streak", { count: streak })
							: t("home.today.noStreak")}
					</p>
					{longestStreak > 0 ? (
						<span className="shrink-0 text-[#5B6478] text-xs">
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
								{isLoading ? (
									<Skeleton className="size-7 rounded-full" />
								) : (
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
											<FlameIcon
												variant="filled"
												className="size-3.5 text-orange-500"
											/>
										) : null}
										<span className="sr-only">
											{isActive ? t("home.today.practiced") : ""}
										</span>
									</span>
								)}
							</li>
						);
					})}
				</ol>
			</PopoverContent>
		</Popover>
	);
}
