export const WEEKDAY_SHORT = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
] as const;

export function getDeviceTimezone() {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
	} catch {
		return "UTC";
	}
}

export function getDateKey(timezone: string, date = new Date()) {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(date);
	return ["year", "month", "day"]
		.map((key) => parts.find((part) => part.type === key)?.value)
		.join("-");
}

export function getTodayIndex(timezone: string): number {
	return (new Date(getDateKey(timezone)).getUTCDay() + 6) % 7;
}

export function getWeekDates(timezone: string): string[] {
	const today = new Date(getDateKey(timezone));
	const monday = today.getUTCDate() - ((today.getUTCDay() + 6) % 7);
	return WEEKDAY_SHORT.map((_, index) => {
		const date = new Date(today);
		date.setUTCDate(monday + index);
		return date.toISOString().slice(0, 10);
	});
}

export type PracticeDay = {
	label: string;
	minutes: number;
	isToday: boolean;
	isFuture: boolean;
};

export function buildWeekData(
	practiceData: { date: string; seconds: number }[],
	timezone: string,
): PracticeDay[] {
	const todayIndex = getTodayIndex(timezone);
	const secondsByDate = new Map(practiceData.map((d) => [d.date, d.seconds]));

	return getWeekDates(timezone).map((date, index) => ({
		label: WEEKDAY_SHORT[index],
		minutes: (secondsByDate.get(date) ?? 0) / 60,
		isToday: index === todayIndex,
		isFuture: index > todayIndex,
	}));
}

export type Trend = "up" | "down" | "flat";

export function computeTrend(week: PracticeDay[]): Trend {
	const played = week.filter((d) => !d.isFuture);
	if (played.length < 2) return "flat";

	const mid = Math.floor(played.length / 2);
	const avg = (list: PracticeDay[]) =>
		list.reduce((sum, d) => sum + d.minutes, 0) / Math.max(1, list.length);

	const diff = avg(played.slice(mid)) - avg(played.slice(0, mid));
	if (Math.abs(diff) < 0.5) return "flat";
	return diff > 0 ? "up" : "down";
}

export function formatMinutes(minutes: number): string {
	if (minutes <= 0) return "0 min";
	if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))} sec`;
	return `${Math.round(minutes)} min`;
}
