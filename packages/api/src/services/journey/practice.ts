import { createHash } from "node:crypto";
import type { GrammarSessionItem, JourneyProgress } from "@english.now/db";
import { type Lesson, type Material, sceneFor } from "./planner";
import type { Target } from "./syllabus";

type Task = {
	mode: "choose" | "write" | "order" | "listen" | "speak" | "correct" | "read";
	instruction: string;
	prompt: string;
	answer: string;
	line: string;
	tip: string;
	options?: string[];
	source?: string;
	grammar?: { item: GrammarSessionItem; topicId?: string; reviewId?: string };
};

function normalize(text: string) {
	return (
		text
			.normalize("NFKC")
			.toLowerCase()
			.replace(/[’']/g, "")
			.match(/[\p{L}\p{N}]+/gu)
			?.join(" ") ?? ""
	);
}

export function usable(text: string) {
	return text.length <= 120 && !!normalize(text);
}

function shuffled(values: string[], seed: string) {
	const result = [...values];
	const entropy = createHash("sha256").update(seed).digest();
	for (let i = result.length - 1; i > 0; i--) {
		const j = (entropy[i % entropy.length] ?? 0) % (i + 1);
		const a = result[i];
		const b = result[j];
		if (a !== undefined && b !== undefined) {
			result[i] = b;
			result[j] = a;
		}
	}
	if (result.length > 1 && result.join(" ") === seed) result.reverse();
	return result;
}

export function parseExample(marked: string) {
	const pair = marked.match(/\[([^|\]]+)\|([^\]]+)\]/);
	if (!pair?.[1] || !pair[2]) throw Error("Invalid Journey example");
	const [, answer, other] = pair;
	return {
		answer,
		other,
		line: marked.replace(pair[0], answer),
		wrong: marked.replace(pair[0], other),
		prompt: marked.replace(pair[0], "___"),
	};
}

function patternTask(
	lesson: Lesson,
	target: Target,
	index: number,
	mode: "choose" | "order" | "write" | "correct",
): Task {
	const { answer, other, line, wrong, prompt } = parseExample(
		target.examples[index] ?? target.examples[0],
	);
	const options = shuffled([answer, other], line);
	// The grammar review player expects a choice task. Keep the exact same
	// sentence and rule when converting typing and ordering tasks for review.
	const item: GrammarSessionItem = {
		id: `${lesson.key}/${target.name}/${index}`,
		type: "multiple_choice",
		phase: "controlled",
		difficulty: lesson.unit.level.startsWith("A")
			? "easy"
			: lesson.unit.level.startsWith("B")
				? "medium"
				: "hard",
		prompt,
		correctAnswer: answer,
		options,
		ruleTitle: target.name,
		explanation: target.rule,
	};
	const base = { mode, line, tip: target.rule, grammar: { item } };
	if (mode === "order")
		return {
			...base,
			instruction: "Put the words in order",
			prompt: "",
			answer: line,
			options: shuffled(line.split(" "), line),
		};
	if (mode === "correct")
		return {
			...base,
			instruction: `Replace “${other}” with the correct form`,
			prompt: wrong,
			answer,
		};
	if (mode === "write")
		return { ...base, instruction: "Type the missing words", prompt, answer };
	return {
		...base,
		instruction: "Choose the missing words",
		prompt,
		answer,
		options,
	};
}

function listen(line: string, alternative: string, tip: string): Task {
	return {
		mode: "listen",
		instruction: "Which sentence did you hear?",
		prompt: "",
		options: shuffled([line, alternative], line),
		answer: line,
		line,
		tip,
	};
}
function speak(prompt: string, line: string, tip: string): Task {
	return {
		mode: "speak",
		instruction: "Say your answer out loud",
		prompt,
		answer: line,
		line,
		tip,
	};
}

function core(lesson: Lesson, plan: JourneyProgress["plan"]) {
	const { first, second, level } = lesson.unit;
	const a = parseExample(first.examples[0]);
	const b = parseExample(second.examples[0]);
	const scene = sceneFor(plan.scene);
	const easy = level.startsWith("A");
	const marked = easy ? scene.simple : scene.natural;
	const phrase = marked.match(/\[(.+?)\]/)?.[1] ?? "";
	const line = marked.replace("[", "").replace("]", "");
	const reply = `${phrase} ${scene.example[easy ? 0 : 1]}`;
	if (lesson.kind === "workshop") {
		const tasks: Task[] = [
			{
				mode: "choose",
				instruction: `What would you say to ${scene.tutor}?`,
				prompt: scene.opening,
				answer: line,
				options: shuffled([line, scene.distractor], line),
				line,
				tip: scene.tip,
			},
			listen(reply, line, scene.tip),
			{
				mode: "write",
				instruction: "Recall the opening phrase",
				prompt: marked.replace(`[${phrase}]`, "___"),
				answer: phrase,
				line,
				tip: scene.tip,
			},
			patternTask(lesson, first, 2, "correct"),
			patternTask(lesson, second, 1, "order"),
			speak(
				scene.followUp,
				reply,
				`Start with “${phrase}…” and give your own answer.`,
			),
		];
		return {
			description: `Practice a conversation with ${scene.tutor}. ${scene.tip}`,
			example: scene.opening,
			tasks,
		};
	}
	if (lesson.kind === "checkpoint") {
		const tasks: Task[] = [
			patternTask(lesson, first, 3, "choose"),
			patternTask(lesson, second, 3, "order"),
			patternTask(lesson, first, 4, "correct"),
			patternTask(lesson, second, 4, "write"),
			listen(b.line, a.line, second.rule),
			speak(
				`${first.production} ${second.production}`,
				`${a.line} ${b.line}`,
				"Use both patterns in your own examples.",
			),
		];
		if (lesson.revisit) {
			// Ask learners to produce an answer they previously recognized.
			const reminders = lesson.revisit.map((target, i) => ({
				...patternTask(lesson, target, 1, i === 1 ? "order" : "write"),
				source: `From earlier in ${level} · ${target.name}`,
			}));
			tasks.splice(2, 0, ...reminders);
		}
		return {
			description: lesson.revisit
				? `Bring together all four units of ${level}. You’ll revisit one skill from each earlier unit, with extra attention to the lessons that took more practice.`
				: "Use both patterns in new sentences. Anything you miss comes back for a second try.",
			example: `${first.name} • ${second.name}`,
			tasks,
		};
	}
	const target = lesson.unit[lesson.kind];
	const model = parseExample(target.examples[0]);
	const tasks: Task[] = [
		patternTask(lesson, target, 1, "choose"),
		patternTask(lesson, target, 2, "order"),
		listen(model.line, parseExample(target.examples[1]).line, target.rule),
		patternTask(lesson, target, 0, "write"),
		patternTask(lesson, target, 2, "correct"),
		speak(target.production, model.line, target.rule),
	];
	// Introduce the unit’s setting with a short message before the role-play.
	if (lesson.kind === "first") {
		const [simple, natural, question, answer, other, third] = scene.reading;
		const passage = easy ? simple : natural;
		tasks.splice(3, 0, {
			mode: "read",
			source: scene.title,
			instruction: question,
			prompt: passage,
			options: shuffled([answer, other, third], passage),
			answer,
			line: answer,
			tip: passage,
		});
	}
	if (plan.focus === "pronunciation") tasks.unshift(...tasks.splice(2, 1));
	return { description: target.rule, example: model.line, tasks };
}

// Keep each pinned slot in place across devices, even if a personal source
// is removed. An independent course exercise then fills the same slot.
export function buildLesson(
	lesson: Lesson,
	plan: JourneyProgress["plan"],
	material: Material,
) {
	const built = core(lesson, plan);
	const personal: Task[] = [];
	if (plan.vocabulary) {
		const term = material.terms.find(
			(t) => t.id === plan.vocabulary?.id && t.kind === plan.vocabulary.kind,
		);
		personal.push(
			term
				? {
						mode: "write",
						source: "Your vocabulary",
						instruction: `Recall the ${term.kind} you saved`,
						prompt: term.meaning,
						answer: term.text,
						line: term.text,
						tip: term.example || term.meaning,
					}
				: patternTask(lesson, lesson.unit.first, 1, "order"),
		);
	}
	if (plan.correction) {
		const fix = material.patterns.find(
			(p) => p.sourceId === plan.correction?.sourceId,
		);
		personal.push(
			fix
				? {
						mode: "choose",
						source: "Your conversation",
						instruction: "Which version sounds right?",
						prompt: "",
						options: shuffled([fix.source, fix.correction], fix.source),
						answer: fix.correction,
						line: fix.correction,
						tip: fix.explanation,
					}
				: patternTask(lesson, lesson.unit.second, 0, "choose"),
		);
	}
	if (plan.reviewId) {
		const review = material.reviews.find((r) => r.id === plan.reviewId);
		const item = review?.itemSnapshot;
		personal.push(
			review && item && typeof item.correctAnswer === "string"
				? {
						mode: "choose",
						source: "Your grammar bank",
						instruction: "Try this one again",
						prompt: item.prompt,
						options: item.options,
						answer: item.correctAnswer,
						line: item.prompt.replace(/_{3,}/, item.correctAnswer),
						tip: item.explanation,
						grammar: {
							item,
							topicId: review.grammarTopicId,
							reviewId: review.id,
						},
					}
				: patternTask(lesson, lesson.unit.first, 0, "choose"),
		);
	}
	built.tasks.splice(plan.focus === "vocabulary" ? 0 : 2, 0, ...personal);
	return built;
}

type LessonContent = ReturnType<typeof buildLesson>;

function activeTask(state: JourneyProgress, content: LessonContent) {
	const { step, missed } = state;
	const tasks = content.tasks;
	const index = step < tasks.length ? step : missed[step - tasks.length];
	return index === undefined ? undefined : tasks[index];
}

export function presentLesson(
	lesson: Lesson,
	state: JourneyProgress,
	content: LessonContent,
) {
	const { step, missed, revision } = state;
	const task = activeTask(state, content);
	const total = content.tasks.length + missed.length;
	return {
		key: lesson.key,
		title: lesson.title,
		level: lesson.unit.level,
		unit: lesson.unit.title,
		levelCheckpoint: !!lesson.revisit,
		description: content.description,
		example: content.example,
		step,
		total,
		firstTry: content.tasks.length - missed.length,
		questions: content.tasks.length,
		bankCount: missed.filter((i) => content.tasks[i]?.grammar).length,
		task: task
			? {
					token: createHash("sha256")
						.update(JSON.stringify([lesson.key, revision, task]))
						.digest("hex"),
					source: step >= content.tasks.length ? "Second try" : task.source,
					mode: task.mode,
					prompt: task.prompt,
					instruction: task.instruction,
					options: task.options,
					hint:
						task.mode === "write" || task.mode === "correct"
							? task.answer.replace(
									/[\p{L}\p{N}]+/gu,
									(s) => s.slice(0, 1) + "·".repeat(s.length - 1),
								)
							: null,
					audio: task.mode === "listen" ? task.line : null,
					model:
						task.mode === "speak" ? { line: task.line, tip: task.tip } : null,
				}
			: null,
		review: !task
			? Array.from(
					new Map(
						content.tasks.map(({ line, tip }) => [line, { line, tip }]),
					).values(),
				)
			: [],
	};
}

export type JourneyAnswer =
	| { text: string }
	| { remembered: boolean }
	| { reveal: true };
export function gradeStep(
	state: JourneyProgress,
	content: LessonContent,
	answer: JourneyAnswer,
) {
	const task = activeTask(state, content);
	if (!task) return;
	let correct: boolean;
	if (task.mode === "speak") {
		if (!("remembered" in answer)) return;
		correct = answer.remembered;
	} else if (
		"reveal" in answer &&
		(task.mode === "write" || task.mode === "correct")
	)
		correct = false;
	else if ("text" in answer) {
		if (
			task.options &&
			task.mode !== "order" &&
			!task.options.includes(answer.text)
		)
			return;
		if (
			task.mode === "order" &&
			[...(task.options ?? [])].sort().join(" ") !==
				answer.text.split(" ").sort().join(" ")
		)
			return;
		correct =
			task.options && task.mode !== "order"
				? answer.text === task.answer
				: normalize(answer.text) === normalize(task.answer);
	} else return;
	const retry = state.step >= content.tasks.length;
	const missed =
		!correct && !retry ? [...state.missed, state.step] : state.missed;
	const advances = correct || !retry;
	const step = state.step + Number(advances);
	const grammar = !retry && !correct ? task.grammar : undefined;
	const reviewedId = !retry && correct ? task.grammar?.reviewId : undefined;
	return {
		update: {
			step,
			missed,
			revision: state.revision + 1,
			completedAt:
				step === content.tasks.length + missed.length ? new Date() : null,
			updatedAt: new Date(),
		},
		grammar,
		reviewedId,
		feedback: {
			correct,
			advances,
			banked: !!grammar,
			reviewed: !!reviewedId,
			line: task.line,
			tip: task.tip,
		},
	};
}
