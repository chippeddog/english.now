import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import { FlameIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { StreakDrawer } from "./streak-drawer";

interface StreakProps {
	currentStreak: number;
	longestStreak: number;
	timezone: string | null;
	activityDates?: string[];
	dailyGoal?: number;
	isLoading?: boolean;
	variant?: "compact" | "row" | "stat";
	className?: string;
}

export default function Streak({
	currentStreak,
	longestStreak,
	timezone,
	activityDates = [],
	dailyGoal,
	variant = "compact",
	className,
}: StreakProps) {
	const { t } = useTranslation("app");
	const [open, setOpen] = useState(false);
	const streak = currentStreak ?? 0;

	return (
		<>
			<button
				type="button"
				data-state={open ? "open" : "closed"}
				aria-label={t("streak.title", { count: streak })}
				onClick={() => setOpen(true)}
				className={cn(
					variant === "row"
						? "flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-3 font-medium text-[#525D73] text-sm outline-none transition-[color,background-color,transform] duration-150 hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] active:scale-[0.985] data-[state=open]:bg-[#F5F7FA] data-[state=open]:text-[#172033]"
						: variant === "stat"
							? "flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] data-[state=open]:bg-[#F5F7FA]"
							: "flex h-[32px] cursor-pointer items-center justify-center rounded-lg px-1.5 py-2 outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px]",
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
						<p className="ml-0.5 font-semibold text-orange-500 text-sm tabular-nums tracking-tight">
							{streak}
						</p>
					)}
				</div>
			</button>

			<StreakDrawer
				open={open}
				onOpenChange={setOpen}
				currentStreak={streak}
				longestStreak={longestStreak}
				dailyGoal={dailyGoal}
				timezone={timezone}
				activityDates={activityDates}
			/>
		</>
	);
}
