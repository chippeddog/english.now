import {
	type PracticeMode,
	vocabularyGap,
} from "@english.now/api/services/vocabulary-drills";
import {
	getRecallPrompt,
	VOCABULARY_SESSION_SIZE,
} from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	EllipsisIcon,
	HeadphonesIcon,
	KeyboardIcon,
	MicIcon,
	SquarePenIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import CaughtUpBadge from "./caught-up-badge";
import { isReviewDue, itemToFlashcard, type VocabItem } from "./types";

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
	className,
}: {
	newCount: number;
	dueCount: number;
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

interface ReviewDeckCardProps {
	items: VocabItem[];
	filtered: boolean;
	totalCount: number;
	masteredCount: number;
	nextUpcomingLabel: string | null;
	onStart: (items: VocabItem[], mode: PracticeMode) => void;
}

// Only inspect example sentences when the learner opens the menu. A focused
// exercise should never silently switch to another mode for a missing cue.
function ModeOptions({
	items,
	onStart,
}: Pick<ReviewDeckCardProps, "items" | "onStart">) {
	const { t } = useTranslation("app");
	const sentences: VocabItem[] = [];
	const meanings: VocabItem[] = [];
	for (const item of items) {
		const card = itemToFlashcard(item);
		if (vocabularyGap(card)) sentences.push(item);
		if (getRecallPrompt(card.headword, card.translation, card.definition))
			meanings.push(item);
	}

	return (
		[
			{ mode: "cloze", Icon: SquarePenIcon, cards: sentences },
			{ mode: "listen", Icon: HeadphonesIcon, cards: items },
			{ mode: "recall", Icon: KeyboardIcon, cards: meanings },
			{ mode: "speak", Icon: MicIcon, cards: meanings },
		] as const
	).map(({ mode, Icon, cards }) => (
		<DropdownMenuItem
			key={mode}
			className="min-h-11 cursor-pointer gap-3 px-3"
			disabled={!cards.length}
			onSelect={() => onStart(cards, mode)}
		>
			<Icon aria-hidden className="size-4 text-slate-ink" />
			{t(`vocabulary.deck.modes.${mode}`)}
		</DropdownMenuItem>
	));
}

export default function ReviewDeckCard({
	items,
	filtered,
	totalCount,
	masteredCount,
	nextUpcomingLabel,
	onStart,
}: ReviewDeckCardProps) {
	const { t } = useTranslation("app");
	const newCount = items.filter(
		(item) => item.mastery === "new" && item.isDue,
	).length;
	const dueReviewCount = items.filter(isReviewDue).length;
	const readyCount = newCount + dueReviewCount;
	const empty = items.length === 0;
	const caughtUp = !empty && readyCount === 0;

	return (
		<Panel
			aria-label={t("vocabulary.deck.ariaLabel")}
			className="overflow-hidden"
		>
			<div className="flex flex-col gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
				<div className="flex min-w-0 flex-1 items-center gap-4">
					{caughtUp ? (
						<CaughtUpBadge />
					) : (
						<SegmentedDeckRing newCount={newCount} dueCount={dueReviewCount} />
					)}
					<div className="min-w-0">
						<h2 className="font-semibold text-[#172033] text-base leading-snug tracking-[-0.015em] sm:text-[17px]">
							{empty
								? t("vocabulary.deck.empty")
								: caughtUp
									? t(
											filtered
												? "vocabulary.deck.selectionCaughtUp"
												: "vocabulary.deck.caughtUpTitle",
										)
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

				<div className="flex max-w-full shrink-0 motion-safe:transition-transform motion-safe:active:scale-[0.98]">
					<Button
						variant="cobalt"
						size="lg"
						onClick={() => onStart(items, "mixed")}
						disabled={empty}
						className="min-w-0 flex-auto rounded-full rounded-e-none tabular-nums shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] focus-visible:z-10 motion-safe:active:scale-100 sm:flex-none"
					>
						{caughtUp
							? t("vocabulary.deck.practiceAgain")
							: readyCount > VOCABULARY_SESSION_SIZE
								? t("vocabulary.deck.reviewBatch", {
										count: VOCABULARY_SESSION_SIZE,
									})
								: t("vocabulary.deck.startReview")}
					</Button>
					<DropdownMenu modal={false}>
						<DropdownMenuTrigger asChild>
							<Button
								variant="cobalt"
								size="lg"
								aria-label={t("vocabulary.deck.mode")}
								title={t("vocabulary.deck.mode")}
								disabled={empty}
								className="w-10 rounded-full rounded-s-none border-white/35 border-s px-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] focus-visible:z-10 data-[state=open]:bg-cobalt-hover motion-safe:active:scale-100"
							>
								<EllipsisIcon variant="filled" className="size-[18px]" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="min-w-48">
							<ModeOptions items={items} onStart={onStart} />
						</DropdownMenuContent>
					</DropdownMenu>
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
				<Skeleton className="h-10 w-full rounded-full sm:w-40" />
			</div>
			<Skeleton className="mx-5 mb-4 h-5 rounded-lg" />
		</Panel>
	);
}
