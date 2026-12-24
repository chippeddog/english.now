import { cn } from "@/lib/utils";
import type { ReviewSkill } from "@/types/conversation-review";
import { SkillChip } from "./skills";

/** Without scores, only the empty grid is drawn. */
type Scores = Array<{ skill: ReviewSkill; score?: number }>;

const RADIUS = 100;
const RINGS = [25, 50, 75, 100];
/** Where the skill icons sit, outside the largest ring. */
const LABEL = 126;
const EDGE = 22;

function polygon(values: number[]) {
	return values.map((value, index) => {
		const angle = (index / values.length) * 2 * Math.PI - Math.PI / 2;
		return [
			Math.round(Math.cos(angle) * value * 10) / 10,
			Math.round(Math.sin(angle) * value * 10) / 10,
		] as const;
	});
}

const points = (values: number[]) =>
	polygon(values)
		.map((point) => point.join(","))
		.join(" ");

/**
 * The shape of one session, over the shape of the last one. The scores are
 * listed next to it, so screen readers skip the drawing.
 */
export function SkillRadar({
	scores,
	previous,
	active,
	className,
}: {
	scores: Scores;
	previous?: Partial<Record<ReviewSkill, number | null>>;
	active?: ReviewSkill;
	className?: string;
}) {
	const labels = polygon(scores.map(() => LABEL));
	const xs = labels.map(([x]) => x);
	const ys = labels.map(([, y]) => y);
	const left = Math.min(...xs) - EDGE;
	const top = Math.min(...ys) - EDGE;
	const width = Math.max(...xs) + EDGE - left;
	const height = Math.max(...ys) + EDGE - top;
	const now = scores.flatMap(({ score }) => score ?? []);
	const before = scores.flatMap(({ skill }) => previous?.[skill] ?? []);
	return (
		<div
			aria-hidden
			className={cn("relative mx-auto w-full max-w-[290px]", className)}
			style={{ aspectRatio: `${width} / ${height}` }}
		>
			<svg
				aria-hidden="true"
				viewBox={`${left} ${top} ${width} ${height}`}
				className="size-full overflow-visible"
			>
				{RINGS.map((ring) => (
					<polygon
						key={ring}
						points={points(scores.map(() => ring))}
						className={cn(
							"fill-none stroke-[#E3E8EF]",
							ring === RADIUS && "stroke-[#CFD7E3]",
						)}
						vectorEffect="non-scaling-stroke"
					/>
				))}
				{polygon(scores.map(() => RADIUS)).map(([x, y], index) => (
					<line
						key={scores[index]?.skill}
						x2={x}
						y2={y}
						className="stroke-[#E3E8EF]"
						vectorEffect="non-scaling-stroke"
					/>
				))}
				{before.length === scores.length && (
					<polygon
						points={points(before)}
						className="fill-none stroke-[#8892A4]"
						strokeWidth={1.5}
						strokeDasharray="5 4"
						strokeLinejoin="round"
					/>
				)}
				{now.length === scores.length && (
					<g className="motion-safe:zoom-in-50 motion-safe:fade-in-0 origin-[0_0] motion-safe:animate-in motion-safe:duration-700 motion-safe:ease-out">
						<polygon
							points={points(now)}
							className="fill-sky-bottom/15 stroke-sky-bottom"
							strokeWidth={2}
							strokeLinejoin="round"
						/>
						{polygon(now).map(([x, y], index) => {
							const skill = scores[index]?.skill;
							return (
								<circle
									key={skill}
									cx={x}
									cy={y}
									r={skill === active ? 7 : 4.5}
									strokeWidth={2}
									className="fill-sky-bottom stroke-white transition-[r] duration-150"
								/>
							);
						})}
					</g>
				)}
			</svg>
			{labels.map(([x, y], index) => {
				const skill = scores[index]?.skill;
				return (
					skill && (
						<span
							key={skill}
							className="-translate-x-1/2 -translate-y-1/2 absolute"
							style={{
								left: `${((x - left) / width) * 100}%`,
								top: `${((y - top) / height) * 100}%`,
							}}
						>
							<SkillChip
								skill={skill}
								className={cn(
									"transition-[box-shadow] duration-150",
									skill === active && "ring-2 ring-sky-bottom ring-offset-2",
								)}
							/>
						</span>
					)
				);
			})}
		</div>
	);
}
