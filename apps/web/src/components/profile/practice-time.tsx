import { useTranslation } from "@english.now/i18n";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { SVGProps } from "react";
import { Bar, BarChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { PanelGroup } from "@/components/dashboard/home/shared";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { getTodayIndex, getWeekDates } from "@/utils/date";
import { ProfileLoadError } from "./load-error";

const chartConfig = { minutes: { color: "#1D92FB" } };

function DayTrack({
	x,
	y,
	width,
	height,
	index = 0,
	today,
}: SVGProps<SVGRectElement> & { index?: number; today: number }) {
	const future = index > today;
	return (
		<rect
			x={x}
			y={y}
			width={width}
			height={height}
			rx={6}
			fill={future ? "#FFFFFF" : "#F5F7FA"}
			stroke={future ? "#EEF1F5" : "none"}
		/>
	);
}

function computeTrend(minutes: number[]) {
	if (minutes.length < 2) return "flat";

	const mid = Math.floor(minutes.length / 2);
	const average = (values: number[]) =>
		values.reduce((sum, value) => sum + value, 0) / values.length;
	const diff = average(minutes.slice(mid)) - average(minutes.slice(0, mid));
	if (Math.abs(diff) < 0.5) return "flat";
	return diff > 0 ? "up" : "down";
}

export default function DailyPracticeTime({
	practiceData,
	dailyGoal,
	timezone,
	isLoading,
	onRetry,
}: {
	practiceData?: { date: string; seconds: number }[];
	dailyGoal: number;
	timezone: string;
	isLoading: boolean;
	onRetry: () => void;
}) {
	const { i18n, t } = useTranslation("app");
	const title = t("practiceTime.title");
	if (!practiceData) {
		return (
			<PanelGroup title={title}>
				{isLoading ? (
					<div className="space-y-5 p-5" aria-busy="true">
						<Skeleton className="h-10" />
						<Skeleton className="h-32" />
					</div>
				) : (
					<ProfileLoadError onRetry={onRetry} />
				)}
			</PanelGroup>
		);
	}

	const formatMinutes = (minutes: number) =>
		minutes > 0 && minutes < 1
			? `${Math.max(1, Math.round(minutes * 60))} ${t("practiceTime.secShort")}`
			: `${Math.round(minutes)} ${t("practiceTime.minShort")}`;

	const today = getTodayIndex(timezone);
	const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
		timeZone: "UTC",
		weekday: "short",
	});
	const narrowDay = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
		timeZone: "UTC",
		weekday: "narrow",
	});
	const week = getWeekDates(timezone).map((date, index) => {
		const seconds = practiceData.find((day) => day.date === date)?.seconds ?? 0;
		return {
			date,
			day: weekday.format(new Date(date)),
			minutes: index > today ? null : seconds / 60,
			fill: index === today ? "#1D92FB" : "#93C9FF",
		};
	});
	const elapsed = week.slice(0, today + 1).map((day) => day.minutes ?? 0);
	const total = elapsed.reduce((sum, minutes) => sum + minutes, 0);
	const goalMet = elapsed.filter(
		(minutes) => dailyGoal > 0 && minutes >= dailyGoal,
	).length;
	const trend = computeTrend(elapsed);
	const maximum = Math.max(1, dailyGoal, ...elapsed);

	return (
		<PanelGroup
			title={title}
			action={
				<span className="text-end text-[#5B6478] text-[13px] tabular-nums">
					<strong className="font-medium text-[#172033]">
						{formatMinutes(total)}
					</strong>{" "}
					{t("practiceTime.thisWeek")}
				</span>
			}
		>
			<div className="px-3 pt-5 pb-3 sm:px-5">
				<ChartContainer
					config={chartConfig}
					className="aspect-auto h-36 w-full"
				>
					<BarChart
						accessibilityLayer
						aria-label={title}
						data={week}
						margin={{ top: 2, right: 0, bottom: 0, left: 0 }}
					>
						<XAxis
							dataKey="day"
							axisLine={false}
							tickLine={false}
							interval={0}
							tickMargin={9}
							tickFormatter={(label: string, index) =>
								label.length > 4
									? narrowDay.format(new Date(week[index].date))
									: label
							}
							tick={{ fontSize: 12 }}
						/>
						<YAxis hide domain={[0, maximum * 1.15]} />
						<Tooltip
							cursor={false}
							isAnimationActive={false}
							content={
								<ChartTooltipContent
									labelFormatter={(_, payload) =>
										new Date(payload[0].payload.date).toLocaleDateString(
											i18n.resolvedLanguage,
											{
												timeZone: "UTC",
												weekday: "short",
												month: "short",
												day: "numeric",
											},
										)
									}
									formatter={(value) => (
										<div className="flex w-full items-center justify-between gap-3">
											{t("practiceTime.practice")}
											<span className="font-medium tabular-nums">
												{formatMinutes(Number(value))}
											</span>
										</div>
									)}
								/>
							}
						/>
						<Bar
							dataKey="minutes"
							maxBarSize={32}
							radius={6}
							background={<DayTrack today={today} />}
							isAnimationActive={false}
						/>
						{dailyGoal > 0 && (
							<ReferenceLine
								y={dailyGoal}
								stroke="#8892A4"
								strokeDasharray="4 4"
							/>
						)}
					</BarChart>
				</ChartContainer>
			</div>
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 text-[#5B6478] text-[13px] tabular-nums sm:px-5">
				<dl className="flex flex-wrap gap-x-6 gap-y-2 sm:gap-x-10">
					<div>
						<dt>{t("profile.speakingTime.today")}</dt>
						<dd className="font-medium text-[#172033] text-sm">
							{formatMinutes(elapsed[today])}
						</dd>
					</div>
					<div>
						<dt className="flex items-center gap-1.5">
							<span className="w-4 border-[#8892A4] border-t border-dashed" />
							{t("profile.speakingTime.dailyGoal")}
						</dt>
						<dd className="font-medium text-[#172033] text-sm">
							{formatMinutes(dailyGoal)}
						</dd>
					</div>
					<div>
						<dt>{t("profile.speakingTime.goalMet")}</dt>
						<dd className="font-medium text-[#172033] text-sm">
							{t("profile.speakingTime.goalDaysValue", {
								met: goalMet,
								total: elapsed.length,
							})}
						</dd>
					</div>
				</dl>
				{elapsed.length > 1 && total > 0 && (
					<span className="flex items-center gap-1.5">
						{trend === "up" ? (
							<>
								<TrendingUp className="size-4 text-[#0062CC]" />
								{t("practiceTime.trendingUp")}
							</>
						) : trend === "down" ? (
							<>
								<TrendingDown className="size-4" />
								{t("practiceTime.trendingDown")}
							</>
						) : (
							t("practiceTime.steady")
						)}
					</span>
				)}
			</div>
		</PanelGroup>
	);
}
