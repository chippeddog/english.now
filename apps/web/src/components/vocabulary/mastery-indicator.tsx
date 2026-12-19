import { useTranslation } from "@english.now/i18n";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VocabMastery } from "./types";

const RING_STYLE: Record<
	Exclude<VocabMastery, "mastered">,
	{ progress: number; stroke: string; track: string }
> = {
	new: { progress: 0, stroke: "#1D92FB", track: "#CFE6FF" },
	learning: { progress: 0.32, stroke: "#28A4FE", track: "#E4E9F1" },
	reviewing: { progress: 0.72, stroke: "#3479D7", track: "#E4E9F1" },
};

export default function MasteryIndicator({
	mastery,
	isDue = false,
	className,
}: {
	mastery: string;
	isDue?: boolean;
	className?: string;
}) {
	const { t } = useTranslation("app");
	const key =
		mastery === "new" ||
		mastery === "learning" ||
		mastery === "reviewing" ||
		mastery === "mastered"
			? mastery
			: "new";
	const label = t(`vocabulary.mastery.${key}`);

	if (key === "mastered") {
		return (
			<span
				role="img"
				className={cn(
					"flex size-5 shrink-0 items-center justify-center rounded-full text-white",
					isDue ? "bg-[#F59E0B]" : "bg-[#22C55E]",
					className,
				)}
				title={label}
				aria-label={label}
			>
				<Check
					className="size-3 text-white"
					strokeWidth={2.75}
					aria-hidden="true"
				/>
			</span>
		);
	}

	const style = RING_STYLE[key];
	const progress = style.progress;
	const stroke = isDue ? "#F59E0B" : style.stroke;
	const track = isDue ? "#FDE6C4" : style.track;
	const radius = 7.5;
	const circumference = 2 * Math.PI * radius;
	const dashOffset = circumference * (1 - progress);

	return (
		<span
			role="img"
			className={cn(
				"relative flex size-5 shrink-0 items-center justify-center",
				className,
			)}
			title={label}
			aria-label={label}
		>
			<svg className="size-full" viewBox="0 0 20 20" aria-hidden="true">
				<circle
					cx="10"
					cy="10"
					r={radius}
					fill="none"
					stroke={track}
					strokeWidth="2.2"
				/>
				{progress > 0 ? (
					<circle
						cx="10"
						cy="10"
						r={radius}
						fill="none"
						stroke={stroke}
						strokeWidth="2.2"
						strokeLinecap="round"
						strokeDasharray={circumference}
						strokeDashoffset={dashOffset}
						transform="rotate(-90 10 10)"
					/>
				) : null}
			</svg>
		</span>
	);
}
