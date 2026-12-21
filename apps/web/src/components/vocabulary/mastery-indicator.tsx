import { useTranslation } from "@english.now/i18n";
import { cn } from "@/lib/utils";
import type { VocabFilter, VocabMastery } from "./types";

type Status = Exclude<VocabFilter, "all">;

const STATUS_STYLE = {
	due: { progress: 0.5, color: "text-[#D97706]" },
	new: { progress: 0, color: "text-[#91B6DE]" },
	learning: { progress: 0.32, color: "text-sky-bottom" },
	reviewing: { progress: 0.72, color: "text-cobalt" },
	mastered: { progress: 1, color: "text-[#16A34A]" },
} satisfies Record<Status, { progress: number; color: string }>;

export function VocabularyStatusIcon({
	status,
	isDue = false,
	className,
}: {
	status: Status;
	isDue?: boolean;
	className?: string;
}) {
	// A due card keeps its mastery slice. Only the filter has no specific stage.
	const { progress, color } = STATUS_STYLE[status];
	return (
		<svg
			aria-hidden="true"
			className={cn(
				"size-4 shrink-0",
				isDue ? STATUS_STYLE.due.color : color,
				className,
			)}
			data-progress={progress}
			fill="currentColor"
			viewBox="0 0 64 64"
		>
			<circle
				cx="32"
				cy="32"
				r="25"
				fill="none"
				stroke="currentColor"
				strokeWidth="6"
			/>
			{progress > 0 && (
				<circle
					cx="32"
					cy="32"
					r="9"
					fill="none"
					pathLength="1"
					stroke="currentColor"
					strokeDasharray={progress === 1 ? undefined : 1}
					strokeDashoffset={1 - progress}
					strokeWidth="18"
					transform="rotate(-90 32 32)"
				/>
			)}
		</svg>
	);
}

export default function MasteryIndicator({
	mastery,
	isDue,
}: {
	mastery: VocabMastery;
	isDue?: boolean;
}) {
	const { t } = useTranslation("app");
	const label = t(`vocabulary.mastery.${mastery}`);
	return (
		<span role="img" className="shrink-0" title={label} aria-label={label}>
			<VocabularyStatusIcon status={mastery} isDue={isDue} className="size-5" />
		</span>
	);
}
