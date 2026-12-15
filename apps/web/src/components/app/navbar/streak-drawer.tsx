import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useState } from "react";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	XIcon,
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
	(_, index) => `streak-cal-sk-${index}`,
);

const RISING_EMBERS = [
	{
		id: "ember-left",
		cx: 45,
		startY: 42,
		driftX: -7,
		r: 2.6,
		delay: 0,
		duration: 2.3,
	},
	{
		id: "ember-mid",
		cx: 64,
		startY: 22,
		driftX: 4,
		r: 2.1,
		delay: 0.75,
		duration: 2.6,
	},
	{
		id: "ember-right",
		cx: 88,
		startY: 34,
		driftX: 8,
		r: 2.3,
		delay: 1.4,
		duration: 2.1,
	},
] as const;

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

function AnimatedStreakFlame({
	count,
	active,
}: {
	count: number;
	active: boolean;
}) {
	const id = useId();
	const reduceMotion = useReducedMotion();
	const digitCount = String(count).length;

	const outerGradId = `${id}-outer`;
	const innerGradId = `${id}-inner`;
	const dropGradId = `${id}-drop`;
	const glowGradId = `${id}-glow`;

	return (
		<motion.div
			initial={reduceMotion ? false : { scale: 0.88, opacity: 0 }}
			animate={{ scale: 1, opacity: 1 }}
			transition={
				reduceMotion
					? { duration: 0 }
					: { type: "spring", stiffness: 360, damping: 24 }
			}
			className="relative flex h-[156px] w-[144px] select-none items-center justify-center"
		>
			{active ? (
				<motion.div
					aria-hidden="true"
					className="pointer-events-none absolute inset-x-2 top-6 bottom-2 rounded-full blur-2xl"
					style={{
						background:
							"radial-gradient(circle, rgba(255,134,36,0.42) 0%, rgba(255,86,20,0.16) 55%, rgba(255,86,20,0) 78%)",
					}}
					animate={
						reduceMotion
							? undefined
							: {
									scale: [0.96, 1.09, 0.99, 1.06, 0.96],
									opacity: [0.55, 0.85, 0.62, 0.8, 0.55],
								}
					}
					transition={{
						duration: 2.8,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
				/>
			) : null}

			<svg
				viewBox="0 0 140 156"
				fill="none"
				aria-hidden="true"
				className="relative z-10 h-full w-full overflow-visible"
			>
				<defs>
					<linearGradient
						id={outerGradId}
						x1="68"
						y1="16"
						x2="68"
						y2="144"
						gradientUnits="userSpaceOnUse"
					>
						{active ? (
							<>
								<stop offset="0%" stopColor="#FFBA2B" />
								<stop offset="48%" stopColor="#FF7A14" />
								<stop offset="100%" stopColor="#F24416" />
							</>
						) : (
							<>
								<stop offset="0%" stopColor="#EAEBF1" />
								<stop offset="100%" stopColor="#DFE1EA" />
							</>
						)}
					</linearGradient>

					<linearGradient
						id={innerGradId}
						x1="68"
						y1="60"
						x2="68"
						y2="144"
						gradientUnits="userSpaceOnUse"
					>
						{active ? (
							<>
								<stop offset="0%" stopColor="#FFE169" />
								<stop offset="55%" stopColor="#FF9B24" />
								<stop offset="100%" stopColor="#FF6718" />
							</>
						) : (
							<>
								<stop offset="0%" stopColor="#DCDDE7" />
								<stop offset="100%" stopColor="#D1D3DF" />
							</>
						)}
					</linearGradient>

					<linearGradient
						id={dropGradId}
						x1="92"
						y1="9"
						x2="92"
						y2="40"
						gradientUnits="userSpaceOnUse"
					>
						{active ? (
							<>
								<stop offset="0%" stopColor="#FFD24C" />
								<stop offset="100%" stopColor="#FF7B16" />
							</>
						) : (
							<>
								<stop offset="0%" stopColor="#E9EAF0" />
								<stop offset="100%" stopColor="#DFE1EA" />
							</>
						)}
					</linearGradient>

					<radialGradient id={glowGradId} cx="50%" cy="62%" r="50%">
						<stop offset="0%" stopColor="#FFF4B8" stopOpacity="0.85" />
						<stop offset="100%" stopColor="#FF9C24" stopOpacity="0" />
					</radialGradient>
				</defs>

				{active && !reduceMotion
					? RISING_EMBERS.map((ember) => (
							<motion.circle
								key={ember.id}
								cx={ember.cx}
								cy={ember.startY}
								r={ember.r}
								fill="#FF9F2E"
								initial={{ opacity: 0, y: 8, x: 0, scale: 0.6 }}
								animate={{
									opacity: [0, 0.9, 0.65, 0],
									y: [8, -10, -24, -36],
									x: [0, ember.driftX * 0.4, ember.driftX, ember.driftX * 1.15],
									scale: [0.6, 1.1, 0.8, 0.25],
								}}
								transition={{
									duration: ember.duration,
									delay: ember.delay,
									repeat: Number.POSITIVE_INFINITY,
									ease: "easeOut",
								}}
							/>
						))
					: null}

				<motion.path
					d="M 86 9 C 98 16, 104 26, 100 34 C 96 41, 87 40, 84 34 C 81 28, 84 18, 86 9 Z"
					fill={`url(#${dropGradId})`}
					style={{ transformOrigin: "92px 26px" }}
					animate={
						reduceMotion
							? undefined
							: active
								? {
										y: [0, -5, -1, -4, 0],
										scale: [1, 1.08, 0.97, 1.05, 1],
										rotate: [0, 5, -3, 3, 0],
									}
								: {
										y: [0, -2.5, 0],
									}
					}
					transition={{
						duration: active ? 2.4 : 3.6,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
				/>

				<motion.g
					style={{ transformOrigin: "68px 136px" }}
					animate={
						reduceMotion
							? undefined
							: active
								? {
										scaleX: [1, 0.972, 1.022, 0.985, 1],
										scaleY: [1, 1.042, 0.982, 1.028, 1],
										rotate: [0, -1.4, 1.2, -0.7, 0],
									}
								: {
										scaleY: [1, 1.014, 1],
									}
					}
					transition={{
						duration: active ? 2.6 : 4.2,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
				>
					<path
						d="M 63 16 C 42 34, 22 65, 22 95 C 22 125, 42 144, 68 144 C 94 144, 114 125, 114 95 C 114 73, 109 58, 101 49 C 96 54, 91 61, 86 60 C 81 59, 78 32, 63 16 Z"
						fill={`url(#${outerGradId})`}
					/>

					<motion.path
						d="M 68 60 C 52 72, 38 88, 38 106 C 38 128, 51 144, 68 144 C 85 144, 98 128, 98 106 C 98 88, 84 72, 68 60 Z"
						fill={`url(#${innerGradId})`}
						style={{ transformOrigin: "68px 138px" }}
						animate={
							reduceMotion || !active
								? undefined
								: {
										scaleX: [1, 1.03, 0.975, 1.02, 1],
										scaleY: [1, 0.97, 1.05, 0.99, 1],
									}
						}
						transition={{
							duration: 2.0,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
					/>

					{active ? (
						<ellipse
							cx="68"
							cy="112"
							rx="24"
							ry="24"
							fill={`url(#${glowGradId})`}
						/>
					) : null}
				</motion.g>
			</svg>

			<span
				className={cn(
					"-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute top-[66%] left-[48.6%] z-20 font-bold tabular-nums leading-none tracking-[-0.04em]",
					digitCount >= 3
						? "text-[30px]"
						: digitCount === 2
							? "text-[38px]"
							: "text-[42px]",
					active
						? "text-white drop-shadow-[0_2px_6px_rgba(180,45,0,0.42)]"
						: "text-[#6D6F80]",
				)}
			>
				{count}
			</span>
		</motion.div>
	);
}

function MiniFlameIcon({ lit }: { lit: boolean }) {
	const id = useId();
	const gradId = `${id}-mini-flame`;

	return (
		<svg
			viewBox="0 0 24 28"
			fill="none"
			aria-hidden="true"
			className="size-5 shrink-0"
		>
			<defs>
				<linearGradient
					id={gradId}
					x1="12"
					y1="3"
					x2="12"
					y2="25"
					gradientUnits="userSpaceOnUse"
				>
					{lit ? (
						<>
							<stop offset="0%" stopColor="#FFBC2E" />
							<stop offset="52%" stopColor="#FF6F14" />
							<stop offset="100%" stopColor="#E93A12" />
						</>
					) : (
						<>
							<stop offset="0%" stopColor="#D7D9E3" />
							<stop offset="100%" stopColor="#C8CBD7" />
						</>
					)}
				</linearGradient>
			</defs>
			{lit ? (
				<path
					d="M15.2 2.1c1.7 1.1 2.7 2.8 2 4.1-.6 1.1-2 .9-2.4 0-.5-1 0-2.6.4-4.1Z"
					fill="#FF981F"
				/>
			) : null}
			<path
				d="M11.2 3.2C7.4 6.4 4 11.7 4 16.9 4 22 7.5 25.4 12 25.4s8-3.4 8-8.5c0-3.7-.9-6.3-2.3-7.9-.9.9-1.7 2-2.6 1.9-.9-.2-1.4-4.8-3.9-7.7Z"
				fill={`url(#${gradId})`}
			/>
			{lit ? (
				<path
					d="M12 12.2c-2.3 1.8-4.2 4.1-4.2 6.6 0 3.2 1.8 5.4 4.2 5.4s4.2-2.2 4.2-5.4c0-2.5-1.9-4.8-4.2-6.6Z"
					fill="#FFD95E"
					fillOpacity="0.82"
				/>
			) : null}
		</svg>
	);
}

interface StreakDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	currentStreak: number;
	longestStreak: number;
	dailyGoal?: number;
	timezone: string | null;
	activityDates?: string[];
}

export function StreakDrawer({
	open,
	onOpenChange,
	currentStreak,
	longestStreak,
	dailyGoal = 5,
	timezone,
	activityDates = [],
}: StreakDrawerProps) {
	const { t, i18n } = useTranslation("app");
	const trpc = useTRPC();
	const language = i18n.resolvedLanguage || i18n.language || "en";
	const resolvedTimezone =
		timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

	const todayYMD = useMemo(
		() => getTodayYMD(resolvedTimezone),
		[resolvedTimezone],
	);
	const [monthOffset, setMonthOffset] = useState(0);

	useEffect(() => {
		if (open) {
			setMonthOffset(0);
		}
	}, [open]);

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

	const { data: monthActivity, isLoading } = useQuery({
		...trpc.profile.getDailyPracticeTime.queryOptions({
			timezone: resolvedTimezone,
			month: monthKey,
		}),
		enabled: open,
	});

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
		const formatter = new Intl.DateTimeFormat(language, { weekday: "short" });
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

	const streak = currentStreak ?? 0;
	const bestStreak = Math.max(longestStreak ?? 0, streak);
	const goalSeconds = (dailyGoal || 5) * 60;
	const practicedToday =
		(secondsByDate.get(todayYMD) ?? 0) > 0 || activityDates.includes(todayYMD);

	const subtitle =
		streak === 0
			? t("streak.startToday")
			: practicedToday
				? t("streak.practicedToday")
				: t("streak.keepAlive");

	return (
		<Drawer direction="right" open={open} onOpenChange={onOpenChange}>
			<DrawerContent className="overflow-hidden border border-[rgba(23,32,51,0.08)] bg-[#F4F5F7] shadow-[0_24px_60px_-16px_rgba(23,32,51,0.28),0_4px_16px_-4px_rgba(23,32,51,0.1)] data-[vaul-drawer-direction=right]:inset-y-2.5 data-[vaul-drawer-direction=right]:right-2.5 data-[vaul-drawer-direction=right]:w-[calc(100%-1.25rem)] data-[vaul-drawer-direction=right]:rounded-[28px] data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:inset-y-3 data-[vaul-drawer-direction=right]:sm:right-3 data-[vaul-drawer-direction=right]:sm:max-w-[392px]">
				{streak > 0 ? (
					<div
						aria-hidden="true"
						className="pointer-events-none absolute inset-x-0 top-0 h-56"
						style={{
							background:
								"radial-gradient(80% 70% at 50% 0%, rgba(255,152,56,0.16) 0%, rgba(255,152,56,0.04) 55%, rgba(255,152,56,0) 100%)",
						}}
					/>
				) : null}

				<DrawerClose asChild>
					<button
						type="button"
						aria-label={t("streak.close")}
						className="absolute top-4 right-4 z-20 flex size-8 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-black/5 hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						<XIcon className="size-4" />
					</button>
				</DrawerClose>

				<div className="relative z-10 flex h-full flex-col overflow-y-auto overscroll-contain px-4 pt-6 pb-4 sm:px-5 sm:pb-5">
					<div className="flex flex-col items-center text-center">
						<AnimatedStreakFlame count={streak} active={streak > 0} />

						<DrawerTitle className="mt-2 font-bold text-[#172033] text-[26px] leading-tight tracking-[-0.03em]">
							{t("streak.dayStreak")}
						</DrawerTitle>
						<DrawerDescription className="mt-1.5 max-w-[260px] text-[#5B6478] text-sm leading-snug">
							{subtitle}
						</DrawerDescription>

						<div className="mt-6 grid w-full max-w-[290px] grid-cols-2 gap-4">
							<div className="flex flex-col items-center gap-1.5">
								<span className="font-medium text-[#5B6478] text-xs">
									{t("streak.currentLabel")}
								</span>
								<div className="flex items-center gap-1.5">
									<MiniFlameIcon lit={streak > 0} />
									<span className="font-semibold text-[#172033] text-[15px] tabular-nums">
										{t("streak.days", { count: streak })}
									</span>
								</div>
							</div>

							<div className="flex flex-col items-center gap-1.5">
								<span className="font-medium text-[#5B6478] text-xs">
									{t("streak.bestLabel")}
								</span>
								<div className="flex items-center gap-1.5">
									<MiniFlameIcon lit />
									<span className="font-semibold text-[#172033] text-[15px] tabular-nums">
										{t("streak.days", { count: bestStreak })}
									</span>
								</div>
							</div>
						</div>
					</div>

					<div className="mt-6 rounded-[22px] bg-white p-4 shadow-[0_1px_2px_rgba(23,32,51,0.04),0_0_0_1px_rgba(23,32,51,0.05)] sm:p-5">
						<div className="mb-4 flex items-center justify-between gap-2">
							<button
								type="button"
								onClick={() => setMonthOffset((prev) => prev - 1)}
								aria-label={t("profile.streak.previousMonth")}
								className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-[#F4F5F7] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
							>
								<ChevronLeftIcon className="size-4" />
							</button>
							<span className="font-semibold text-[#172033] text-[15px] capitalize tracking-[-0.01em]">
								{monthLabel}
							</span>
							<button
								type="button"
								disabled={monthOffset === 0}
								onClick={() => setMonthOffset((prev) => Math.min(0, prev + 1))}
								aria-label={t("profile.streak.nextMonth")}
								className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#5B6478] outline-none transition-colors hover:bg-[#F4F5F7] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
							>
								<ChevronRightIcon className="size-4" />
							</button>
						</div>

						<div className="mb-2.5 grid grid-cols-7 gap-1">
							{weekdayLabels.map((label, index) => (
								<span
									key={`${index}-${label}`}
									className="text-center font-medium text-[#7C8598] text-[11px] capitalize"
								>
									{label}
								</span>
							))}
						</div>

						{isLoading ? (
							<div className="grid grid-cols-7 gap-x-1 gap-y-2">
								{CALENDAR_SKELETON_KEYS.map((key) => (
									<div key={key} className="flex justify-center">
										<Skeleton className="size-9 rounded-full" />
									</div>
								))}
							</div>
						) : (
							<div className="grid grid-cols-7 gap-x-1 gap-y-2">
								{cells.map((cell) => {
									if (!cell.day || !cell.ymd) {
										return <div key={cell.key} className="size-9" />;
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
										<div key={cell.key} className="flex justify-center">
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
															"flex size-9 items-center justify-center rounded-full font-medium text-[13px] tabular-nums outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
															metGoal
																? "bg-linear-to-b from-[#FF8B2B] to-[#FF6418] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(255,100,24,0.45)] hover:brightness-105"
																: isPracticed
																	? "bg-[#FFEBD6] font-semibold text-[#C2410C] hover:bg-[#FFE0BF]"
																	: isFuture
																		? "cursor-default bg-[#F6F7F9] text-[#A6AEBD]"
																		: "bg-[#F2F3F6] text-[#525D73] hover:bg-[#E7E9EF]",
															isToday &&
																(isPracticed
																	? "ring-2 ring-[#FF7A1A]/35 ring-offset-2 ring-offset-white"
																	: "bg-white font-semibold text-[#172033] ring-[#FF951A] ring-[1.75px] hover:bg-[#FFF9F2]"),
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

						<div className="mt-4 flex items-center justify-between border-[rgba(23,32,51,0.07)] border-t pt-3 text-xs">
							<span className="font-medium text-[#5B6478] tabular-nums">
								{t("profile.streak.activeDays", { count: activeDaysCount })}
							</span>
							<span className="font-medium text-[#172033] tabular-nums">
								{t("profile.streak.totalThisMonth", {
									time: formatDuration(totalMonthSeconds, t),
								})}
							</span>
						</div>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
