import { slipIn } from "@english.now/api/services/report-view";

/** How a mistake is marked everywhere: a wavy line, never colored text. */
export const slipMark =
	"underline decoration-[#F43F5E] decoration-wavy underline-offset-4";

/** The learner's line with the slip marked. */
export function Slip({
	source,
	correction,
}: {
	source: string;
	correction: string;
}) {
	const { start, end } = slipIn(source, correction);
	return (
		<>
			{source.slice(0, start)}
			<span className={slipMark}>{source.slice(start, end)}</span>
			{source.slice(end)}
		</>
	);
}
