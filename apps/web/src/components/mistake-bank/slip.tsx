import { changedWords } from "@/lib/conversation-review-ui";
import type { Item } from "./practice";

export function Slip({ item }: { item: Item }) {
	const { start, end } = changedWords(item.source, item.correction);
	// For a missing article there is no wrong word. Mark its neighbor.
	const offset = Math.min(item.gap.before.length, item.source.length);
	const after = item.source.slice(offset).match(/[\p{L}\p{N}’']+/u);
	const from = end
		? start
		: after
			? offset + (after.index ?? 0)
			: item.source.search(/\S+\s*$/);
	const to = end || (after ? from + after[0].length : item.source.length);
	return (
		<>
			{item.source.slice(0, from)}
			<span className="underline decoration-[#F43F5E] decoration-wavy underline-offset-4">
				{item.source.slice(from, to)}
			</span>
			{item.source.slice(to)}
		</>
	);
}
