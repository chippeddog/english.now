import { useEffect, useMemo, useRef, useState } from "react";
import { WordPopover } from "./word-popover";

type Word = { index: number; word: string; sentence: string };

// Keep contractions, hyphenated words and dotted abbreviations together.
const wordPattern =
	/(?:\p{L}\.){2,}|[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’ʼ‑-][\p{L}\p{M}\p{N}]+)*/gu;

function sentences(content: string) {
	if (typeof Intl.Segmenter === "undefined") {
		return content.split(/(?<=[.!?])(?=\s)|(?=\n)/u);
	}
	const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
	const result: string[] = [];
	for (const { segment } of segmenter.segment(content)) {
		// English sentence segmentation can split a title from the name.
		if (/\b(?:Mr|Mrs|Ms|Dr|Prof)\. +$/i.test(result.at(-1) ?? "")) {
			result[result.length - 1] += segment;
		} else {
			result.push(segment);
		}
	}
	return result;
}

// Keep all separators in the original text. The offset identifies the exact
// occurrence when the same word appears in more than one sentence.
function tokenize(content: string) {
	const tokens: (string | Word)[] = [];
	let offset = 0;
	for (const segment of sentences(content)) {
		const sentence = segment.trim();
		let cursor = 0;
		for (const match of segment.matchAll(wordPattern)) {
			const word = match[0];
			if (!/\p{L}/u.test(word)) continue;
			tokens.push(segment.slice(cursor, match.index), {
				index: offset + match.index,
				word,
				sentence,
			});
			cursor = match.index + word.length;
		}
		tokens.push(segment.slice(cursor));
		offset += segment.length;
	}
	return tokens;
}

export default function ClickableMessage({
	sessionId,
	content,
	onExit,
}: {
	sessionId: string;
	content: string;
	onExit: () => void;
}) {
	const tokens = useMemo(() => tokenize(content), [content]);
	const [selected, setSelected] = useState<
		Word & { anchor: HTMLButtonElement }
	>();
	const text = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		// The vocabulary toggle follows the text in the tab order.
		text.current?.querySelector("button")?.focus({ preventScroll: true });
	}, []);

	return (
		<span ref={text}>
			{tokens.map((token) => {
				if (typeof token === "string") return token;
				const active = selected?.index === token.index;
				return (
					<button
						key={token.index}
						type="button"
						aria-haspopup="dialog"
						aria-expanded={active}
						className="max-w-full cursor-pointer rounded-sm underline decoration-cobalt/45 decoration-dotted underline-offset-4 outline-none hover:bg-cobalt/10 hover:text-cobalt focus-visible:ring-2 focus-visible:ring-signal aria-expanded:bg-cobalt aria-expanded:text-white aria-expanded:no-underline aria-expanded:ring-2 aria-expanded:ring-cobalt"
						onClick={(event) =>
							setSelected(
								active ? undefined : { ...token, anchor: event.currentTarget },
							)
						}
						onKeyDown={(event) => {
							if (!selected && event.key === "Escape") onExit();
						}}
					>
						{token.word}
					</button>
				);
			})}
			{selected && (
				<WordPopover
					key={selected.index}
					sessionId={sessionId}
					anchor={selected.anchor}
					word={selected.word}
					sentence={selected.sentence}
					onClose={() => setSelected(undefined)}
				/>
			)}
		</span>
	);
}
