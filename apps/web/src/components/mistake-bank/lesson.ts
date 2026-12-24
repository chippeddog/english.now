import type { AppRouter } from "@english.now/api/routers/index";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

type Bank = inferRouterOutputs<AppRouter>["mistakeBank"];
export type Item = Bank["get"]["patterns"][number];
export type Sound = Bank["get"]["sounds"][number];
export type Entry = Item | Sound;
export type PracticeSearch = {
	from?: "dashboard";
	deck?: "phrases" | "sounds";
	/** One entry, by its key. */
	item?: string;
	/** What came up in one conversation. */
	session?: string;
};
export type Answer =
	inferRouterInputs<AppRouter>["mistakeBank"]["answer"]["answer"];
export type Result = Bank["answer"];

export function dueItems<T extends Entry>(items: T[], limit = 10) {
	return items.filter((item) => item.due).slice(0, limit);
}

export function lessonItems(
	data: Pick<Bank["get"], "patterns" | "phrases" | "sounds"> & {
		focus?: Item[];
	},
	{ deck, item, session }: PracticeSearch,
): Entry[] {
	const { patterns, phrases, sounds, focus = [] } = data;
	if (item)
		return [...patterns, ...phrases, ...sounds].filter(
			({ key }) => key === item,
		);
	// Enough for a few minutes right after a talk. The rest stays due.
	if (session)
		return [
			...dueItems(patterns, 3),
			...dueItems(sounds, 2),
			...dueItems(phrases, 2),
		];
	return deck ? dueItems<Entry>(data[deck]) : focus;
}

const stages = ["rewrite", "fill", "speak"] as const;

/** A pattern takes three tasks. Phrases and sounds take one. */
function tasksIn(item: Entry) {
	return item.kind === "phrase" || item.kind === "sound" ? 1 : stages.length;
}

export function lessonMinutes(items: Entry[]) {
	const tasks = items.reduce(
		(sum, item) => sum + (item.due ? tasksIn(item) - item.step : 0),
		0,
	);
	return Math.ceil(tasks / 3);
}

export type Exercise = { revision: number } & (
	| { item: Item; task: (typeof stages)[number] | "recall" }
	| { item: Sound; task: "say" }
);

export function buildLesson(items: Entry[]) {
	// Alternate patterns before revisiting a sentence from memory. Each saved
	// answer advances only that pattern's revision, even in a resumed lesson.
	const queue: Exercise[] = [];
	for (const [step, stage] of stages.entries()) {
		for (const item of items) {
			if (!item.due || step < item.step || step >= tasksIn(item)) continue;
			const revision = item.revision + step - item.step;
			if (item.kind === "sound") queue.push({ item, task: "say", revision });
			else
				queue.push({
					item,
					task: item.kind === "phrase" ? "recall" : stage,
					revision,
				});
		}
	}
	const total = items.reduce((sum, item) => sum + tasksIn(item), 0);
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
