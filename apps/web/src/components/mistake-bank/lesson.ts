import type { AppRouter } from "@english.now/api/routers/index";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

type Bank = inferRouterOutputs<AppRouter>["mistakeBank"];
export type Item = Bank["get"]["patterns"][number];
export type PracticeSearch = {
	from?: "dashboard";
	deck?: "phrases";
	pattern?: string;
};
export type Answer =
	inferRouterInputs<AppRouter>["mistakeBank"]["answer"]["answer"];
export type Result = Bank["answer"];

export function duePhrases(items: Item[]) {
	return items.filter((item) => item.due).slice(0, 10);
}

export function lessonItems(
	data: Bank["get"],
	{ deck, pattern }: PracticeSearch,
) {
	if (deck === "phrases") return duePhrases(data.phrases);
	if (pattern !== undefined)
		return data.patterns.filter((item) => item.key === pattern);
	return data.focus;
}

const stages = ["rewrite", "fill", "speak"] as const;

export type Exercise = {
	item: Item;
	task: (typeof stages)[number] | "recall";
	revision: number;
};

export function buildLesson(items: Item[]) {
	// Alternate patterns before revisiting a sentence from memory. Each saved
	// answer advances only that pattern's revision, even in a resumed lesson.
	const queue: Exercise[] = [];
	for (const [step, stage] of stages.entries()) {
		for (const item of items) {
			if (!item.due || step < item.step) continue;
			if (item.kind === "phrase" && step > 0) continue;
			queue.push({
				item,
				task: item.kind === "phrase" ? "recall" : stage,
				revision: item.revision + step - item.step,
			});
		}
	}
	const total = items.reduce(
		(sum, item) => sum + (item.kind === "phrase" ? 1 : stages.length),
		0,
	);
	return { queue, total };
}

// The API's "choose" step grades a whole sentence. Learners may type just
// the replacement for the marked words, so put that edit back in context.
export function rewriteAnswer({ gap }: Item, text: string): Answer {
	const words = (value: string) =>
		value
			.normalize("NFKC")
			.toLowerCase()
			.replace(/[’']/g, "")
			.match(/[\p{L}\p{N}]+/gu)
			?.join(" ");
	return {
		task: "choose",
		text:
			words(text) === words(gap.answer) ? gap.before + text + gap.after : text,
	};
}

export function wordHint(answer: string) {
	return answer.replace(/[\p{L}\p{N}]+/gu, (word) => {
		const [initial, ...rest] = Array.from(word);
		return rest.length ? initial + "•".repeat(rest.length) : "•";
	});
}
