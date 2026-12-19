import { useTranslation } from "@english.now/i18n";
import { Check, SlidersHorizontal } from "lucide-react";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function polarToCartesian(cx: number, cy: number, radius: number, deg: number) {
	const rad = (deg * Math.PI) / 180;
	return {
		x: cx + radius * Math.cos(rad),
		y: cy + radius * Math.sin(rad),
	};
}

function describeArc(
	cx: number,
	cy: number,
	radius: number,
	startDeg: number,
	endDeg: number,
) {
	const start = polarToCartesian(cx, cy, radius, startDeg);
	const end = polarToCartesian(cx, cy, radius, endDeg);
	const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
	return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function SegmentedDeckRing({
	newCount,
	dueCount,
	caughtUp = false,
	className,
}: {
	newCount: number;
	dueCount: number;
	caughtUp?: boolean;
	className?: string;
}) {
	const ringClassName = cn(
		"relative flex size-16 shrink-0 items-center justify-center",
		className,
	);
	const total = newCount + dueCount;
	const size = 64;
	const cx = size / 2;
	const cy = size / 2;
	const radius = 25.5;
	const strokeWidth = 5.5;

	if (caughtUp) {
		return (
			<div className={ringClassName}>
				<svg
					width={size}
					height={size}
					viewBox={`0 0 ${size} ${size}`}
					aria-hidden="true"
					className="size-full"
				>
					<circle
						cx={cx}
						cy={cy}
						r={radius}
						fill="#ECFDF5"
						stroke="#22C55E"
						strokeWidth={strokeWidth}
					/>
				</svg>
				<Check
					className="absolute size-6 text-[#16A34A]"
					strokeWidth={2.5}
					aria-hidden="true"
				/>
			</div>
		);
	}

	const maxSegments = 12;
	const segmentCount = Math.min(total, maxSegments);
	const newSegments =
		total === 0
			? 0
			: Math.min(segmentCount, Math.round((newCount / total) * segmentCount));

	const capDeg = (strokeWidth / 2 / radius) * (180 / Math.PI);
	const visualGapDeg = segmentCount >= 10 ? 7.5 : 10;
	const slotDeg = segmentCount > 0 ? 360 / segmentCount : 360;
	const trimDeg = Math.min(slotDeg * 0.42, capDeg + visualGapDeg / 2);
	const startOffsetDeg = -90 - newSegments * slotDeg;

	const segments = Array.from({ length: segmentCount }, (_, index) => {
		const startDeg = startOffsetDeg + index * slotDeg + trimDeg;
		const endDeg = startOffsetDeg + (index + 1) * slotDeg - trimDeg;
		return {
			id: `deck-seg-${index}`,
			d: describeArc(cx, cy, radius, startDeg, endDeg),
			color: index < newSegments ? "#1D92FB" : "#F59E0B",
		};
	});

	return (
		<div className={ringClassName}>
			<svg
				width={size}
				height={size}
				viewBox={`0 0 ${size} ${size}`}
				aria-hidden="true"
				className="size-full"
			>
				{segmentCount === 0 ? (
					<circle
						cx={cx}
						cy={cy}
						r={radius}
						fill="none"
						stroke="#EEF1F5"
						strokeWidth={strokeWidth}
					/>
				) : (
					segments.map((segment) => (
						<path
							key={segment.id}
							d={segment.d}
							fill="none"
							stroke={segment.color}
							strokeWidth={strokeWidth}
							strokeLinecap="round"
						/>
					))
				)}
			</svg>
			<span
				className={cn(
					"absolute font-semibold text-[#172033] tabular-nums leading-none tracking-[-0.02em]",
					total >= 1000 ? "text-xs" : total >= 100 ? "text-base" : "text-xl",
				)}
			>
				{total}
			</span>
		</div>
	);
}

export interface ReviewDeckCardProps {
	sessionCount: number;
	totalCount: number;
	masteredCount: number;
	newCount: number;
	dueReviewCount: number;
	nextUpcomingLabel: string | null;
	reviewsRemaining: number | null;
	isPro: boolean;
	onQuickReview: () => void;
	onCustomize: () => void;
}

export default function ReviewDeckCard({
	sessionCount,
	totalCount,
	masteredCount,
	newCount,
	dueReviewCount,
	nextUpcomingLabel,
	reviewsRemaining,
	isPro,
	onQuickReview,
	onCustomize,
}: ReviewDeckCardProps) {
	const { t } = useTranslation("app");

	const readyCount = newCount + dueReviewCount;
	const caughtUp = readyCount === 0;

	const reviewNote =
		isPro || reviewsRemaining == null
			? null
			: reviewsRemaining === 0
				? t("vocabulary.deck.limitReached")
				: t("vocabulary.deck.reviewsLeft", { count: reviewsRemaining });

	return (
		<Panel
			aria-label={t("vocabulary.deck.ariaLabel")}
			className="overflow-hidden"
		>
			<div className="flex flex-col gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
				<div className="flex min-w-0 flex-1 items-center gap-4">
					<SegmentedDeckRing
						newCount={newCount}
						dueCount={dueReviewCount}
						caughtUp={caughtUp}
					/>
					<div className="min-w-0">
						<h2 className="font-semibold text-[#172033] text-base leading-snug tracking-[-0.015em] sm:text-[17px]">
							{caughtUp
								? t("vocabulary.deck.caughtUpTitle")
								: t("vocabulary.deck.readyTitle", { count: readyCount })}
						</h2>

						{caughtUp ? (
							<p className="mt-1 text-[#5B6478] text-sm">
								{nextUpcomingLabel
									? t("vocabulary.deck.caughtUpNext", {
											when: nextUpcomingLabel.toLowerCase(),
										})
									: t("vocabulary.deck.caughtUpHint")}
							</p>
						) : (
							<div className="mt-1.5 flex flex-wrap items-center gap-1.5">
								{newCount > 0 ? (
									<span className="inline-flex items-center rounded-md bg-[#EEF7FF] px-2 py-0.5 font-medium text-[#0062CC] text-xs tabular-nums">
										{t("vocabulary.deck.newBadge", { count: newCount })}
									</span>
								) : null}
								{dueReviewCount > 0 ? (
									<span className="inline-flex items-center rounded-md bg-[#FFF7E6] px-2 py-0.5 font-medium text-[#9A4506] text-xs tabular-nums">
										{t("vocabulary.deck.dueBadge", { count: dueReviewCount })}
									</span>
								) : null}
							</div>
						)}
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{caughtUp && sessionCount > 0 ? (
						<Button
							type="button"
							variant="outline"
							onClick={onQuickReview}
							className="h-11 flex-1 cursor-pointer rounded-full border-[rgba(23,32,51,0.12)] bg-white px-5 font-semibold text-[#172033] text-sm shadow-[0_1px_2px_rgba(23,32,51,0.04)] hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 active:scale-[0.98] sm:flex-none"
						>
							{t("vocabulary.deck.practiceAnyway")}
						</Button>
					) : (
						<Button
							type="button"
							size="lg"
							onClick={onQuickReview}
							className="h-11 flex-1 cursor-pointer rounded-full bg-[#0062CC] text-white tabular-nums shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] hover:bg-[#0056B3] focus-visible:ring-[#28A4FE]/40 active:scale-[0.98] sm:flex-none"
						>
							{sessionCount === 0
								? t("vocabulary.deck.upgrade")
								: t("vocabulary.deck.reviewCta", { count: sessionCount })}
						</Button>
					)}

					<button
						type="button"
						onClick={onCustomize}
						aria-label={t("vocabulary.deck.customize")}
						title={t("vocabulary.deck.customize")}
						className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3 text-[#5B6478] shadow-[0_1px_2px_rgba(23,32,51,0.04)] outline-none transition-colors hover:bg-[#F5F7FA] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[3px] active:scale-[0.97]"
					>
						<SlidersHorizontal className="size-4" />
						<span className="font-medium text-sm sm:hidden">
							{t("vocabulary.deck.customizeShort")}
						</span>
					</button>
				</div>
			</div>

			<div
				className={cn(
					"flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t bg-[#FAFBFD] px-4 py-3 text-[#5B6478] text-sm sm:px-5",
					RULE,
				)}
			>
				<span className="tabular-nums">
					{t("vocabulary.deck.masteredCount", {
						mastered: masteredCount,
						total: totalCount,
					})}
				</span>
				<div
					aria-hidden="true"
					className="h-1.5 min-w-14 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]"
				>
					<div
						className="h-full rounded-full bg-[#16A34A]"
						style={{ width: `${(100 * masteredCount) / totalCount}%` }}
					/>
				</div>
				{reviewNote ? <p className="text-xs">{reviewNote}</p> : null}
			</div>
		</Panel>
	);
}

export function ReviewDeckSkeleton() {
	return (
		<Panel className="overflow-hidden">
			<div className="flex flex-col gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
				<div className="flex items-center gap-4">
					<Skeleton className="size-16 shrink-0 rounded-full" />
					<div className="space-y-2">
						<Skeleton className="h-4.5 w-44 rounded-md" />
						<div className="flex gap-1.5">
							<Skeleton className="h-5 w-14 rounded-md" />
							<Skeleton className="h-5 w-14 rounded-md" />
						</div>
					</div>
				</div>
				<div className="flex items-center gap-2">
					<Skeleton className="h-10 w-28 rounded-full" />
					<Skeleton className="size-10 rounded-xl" />
				</div>
			</div>
			<Skeleton className="mx-5 mb-4 h-5 rounded-lg" />
		</Panel>
	);
}
