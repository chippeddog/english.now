import type { ReactNode } from "react";
import type { TranscriptHighlight } from "@/lib/conversation-review-ui";
import { cn } from "@/lib/utils";

const kindClass: Record<TranscriptHighlight["kind"], string> = {
	mistake: "decoration-[#FFB4C0] decoration-wavy",
	rephrase: "decoration-white/80 decoration-dotted",
	pronunciation: "decoration-amber-300",
};

function clamp(n: number, min: number, max: number) {
	return Math.min(max, Math.max(min, n));
}

function pickHighlightForSegment(
	covering: TranscriptHighlight[],
): TranscriptHighlight | null {
	if (covering.length === 0) return null;
	const order: TranscriptHighlight["kind"][] = [
		"mistake",
		"rephrase",
		"pronunciation",
	];
	const sortedCovering = [...covering].sort(
		(a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
	);
	return sortedCovering[0] ?? null;
}

export function TranscriptHighlightedText({
	text,
	highlights,
}: {
	text: string;
	highlights: TranscriptHighlight[];
}): ReactNode {
	if (!highlights.length) {
		return <span className="whitespace-pre-wrap">{text}</span>;
	}

	const n = text.length;
	const breakpoints = new Set<number>([0, n]);
	for (const h of highlights) {
		breakpoints.add(clamp(h.start, 0, n));
		breakpoints.add(clamp(h.end, 0, n));
	}
	const sorted = [...breakpoints].sort((a, b) => a - b);
	const parts: ReactNode[] = [];

	for (let i = 0; i < sorted.length - 1; i++) {
		const start = sorted[i];
		const end = sorted[i + 1];
		if (start === undefined || end === undefined) continue;
		if (start >= end) continue;
		const slice = text.slice(start, end);
		const covering = highlights.filter((h) => h.start < end && h.end > start);
		const pick = pickHighlightForSegment(covering);
		if (!pick) {
			parts.push(
				<span key={`${start}-${end}`} className="whitespace-pre-wrap">
					{slice}
				</span>,
			);
			continue;
		}
		parts.push(
			<mark
				key={`${start}-${end}-${pick.problemId}`}
				className={cn(
					"whitespace-pre-wrap bg-transparent font-medium text-inherit underline decoration-2 underline-offset-4",
					kindClass[pick.kind],
				)}
			>
				{slice}
			</mark>,
		);
	}

	return <span className="whitespace-pre-wrap">{parts}</span>;
}
