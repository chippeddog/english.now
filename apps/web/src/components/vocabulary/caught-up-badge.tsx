import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

// Offsets from the center keep the burst inside the review card's padding.
const CONFETTI = [
	{ x: -32, y: -13, angle: -52, color: "#22C55E", delay: 30 },
	{ x: -21, y: -28, color: "#FFB020", delay: 80 },
	{ x: -7, y: -34, angle: -16, color: "#62BDFF", delay: 10 },
	{ x: 18, y: -29, angle: 32, color: "#22C55E", delay: 50 },
	{ x: 33, y: -13, color: "#62BDFF", delay: 90 },
	{ x: 32, y: 12, angle: -54, color: "#FFB020", delay: 20 },
	{ x: 19, y: 28, color: "#4ADE80", delay: 70 },
	{ x: -20, y: 27, angle: 38, color: "#22C55E", delay: 40 },
	{ x: -34, y: 9, color: "#62BDFF", delay: 0 },
	{ x: -33, y: -24, color: "#4ADE80", delay: 0 },
	{ x: 6, y: -35, color: "#FFB020", delay: 110 },
	{ x: 35, y: 0, angle: 65, color: "#4ADE80", delay: 70 },
	{ x: -32, y: 23, color: "#FFB020", delay: 100 },
];

export default function CaughtUpBadge() {
	return (
		<span
			aria-hidden="true"
			className="deck-celebration pointer-events-none relative flex size-16 shrink-0 items-center justify-center"
		>
			{CONFETTI.map(({ x, y, angle, color, delay }) => (
				<span
					key={`${x},${y}`}
					className={cn(
						"deck-confetti absolute rounded-full opacity-0",
						angle === undefined ? "size-[2.5px]" : "h-1 w-0.5",
					)}
					style={{
						backgroundColor: color,
						transform: `translate(${x / 16}rem, ${y / 16}rem) rotate(${angle ?? 0}deg)`,
						animationDelay: `${120 + delay}ms`,
					}}
				/>
			))}
			<span className="deck-check relative grid size-13.5 place-items-center rounded-full bg-linear-to-b from-[#F0FDF4] to-[#DCFCE7] text-[#16A34A] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(34,197,94,0.24),0_2px_6px_-2px_rgba(22,163,74,0.18)]">
				<CheckIcon className="size-8" strokeWidth={2.75} />
			</span>
		</span>
	);
}
