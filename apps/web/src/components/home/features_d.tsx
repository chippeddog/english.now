import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon, Check, Lock, Mic, Volume2 } from "lucide-react";
import {
	AnimatePresence,
	motion,
	useInView,
	useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

const lifted =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]";

const hairline = "border-[rgba(23,32,51,0.08)]";

type Cefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

const CEFR_LEVELS: readonly Cefr[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const CEFR_BADGE: Record<Cefr, string> = {
	A1: "bg-emerald-50 text-emerald-700",
	A2: "bg-teal-50 text-teal-700",
	B1: "bg-blue-50 text-blue-700",
	B2: "bg-indigo-50 text-indigo-700",
	C1: "bg-purple-50 text-purple-700",
	C2: "bg-rose-50 text-rose-700",
};

const CEFR_FILL: Record<Cefr, string> = {
	A1: "bg-emerald-400",
	A2: "bg-teal-400",
	B1: "bg-blue-400",
	B2: "bg-indigo-400",
	C1: "bg-purple-400",
	C2: "bg-rose-400",
};

function CefrBadge({ level }: { level: Cefr }) {
	return (
		<span
			className={cn(
				"rounded-md px-1.5 py-0.5 font-medium text-[11px]",
				CEFR_BADGE[level],
			)}
		>
			{level}
		</span>
	);
}

function NowBubble({ children }: { children: ReactNode }) {
	return (
		<p className="w-fit max-w-[85%] rounded-[18px] rounded-bl-md bg-[#E9E9EB] px-3 py-1.5 text-[#172033] text-[13px] leading-snug">
			{children}
		</p>
	);
}

function YouBubble({ children }: { children: ReactNode }) {
	return (
		<p className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-md bg-[#007AFF] px-3 py-1.5 text-[13px] text-white leading-snug">
			{children}
		</p>
	);
}

function Mistake({ children }: { children: ReactNode }) {
	return (
		<span className="underline decoration-[#FFB4C0] decoration-wavy underline-offset-[3px]">
			{children}
		</span>
	);
}

function Fix({ children }: { children: ReactNode }) {
	return <span className="font-semibold text-[#0062CC]">{children}</span>;
}

function Struck({ children }: { children: ReactNode }) {
	return (
		<span className="text-neutral-400 line-through decoration-rose-400">
			{children}
		</span>
	);
}

function FakeButton({
	children,
	variant = "outline",
	className,
}: {
	children: ReactNode;
	variant?: "outline" | "blue";
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex h-7 items-center justify-center gap-1 rounded-md px-2.5 font-medium text-[12px]",
				variant === "outline" &&
					"border border-[rgba(23,32,51,0.14)] bg-white text-[#172033]",
				variant === "blue" &&
					"bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)]",
				className,
			)}
		>
			{children}
		</span>
	);
}

function TypingDots() {
	return (
		<span className="flex w-fit items-center gap-1 rounded-[18px] rounded-bl-md bg-[#E9E9EB] px-3 py-2.5">
			{[0, 1, 2].map((dot) => (
				<motion.span
					key={dot}
					className="size-1.5 rounded-full bg-neutral-400"
					animate={{ opacity: [0.3, 1, 0.3] }}
					transition={{
						duration: 1,
						repeat: Number.POSITIVE_INFINITY,
						delay: dot * 0.15,
					}}
				/>
			))}
		</span>
	);
}

function ScoreRing({ score }: { score: number }) {
	const radius = 15;
	const circumference = 2 * Math.PI * radius;
	return (
		<span className="relative flex size-11 shrink-0 items-center justify-center">
			<svg
				viewBox="0 0 36 36"
				className="-rotate-90 absolute inset-0"
				aria-hidden="true"
			>
				<circle
					cx="18"
					cy="18"
					r={radius}
					fill="none"
					stroke="#EEF1F5"
					strokeWidth="3"
				/>
				<circle
					cx="18"
					cy="18"
					r={radius}
					fill="none"
					stroke="#28A4FE"
					strokeWidth="3"
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={circumference * (1 - score / 100)}
				/>
			</svg>
			<span className="font-semibold text-[#172033] text-[12px] tabular-nums">
				{score}
			</span>
		</span>
	);
}

/** Secondary mock that floats over the main one once the card scrolls into view. */
function Reveal({
	children,
	className,
	delay = 0,
}: {
	children: ReactNode;
	className?: string;
	delay?: number;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<motion.div
			className={cn("absolute z-10", className)}
			initial={reduceMotion ? false : { opacity: 0, y: 16 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.6 }}
			transition={{ delay, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
		>
			{children}
		</motion.div>
	);
}

// ---------------------------------------------------------------------------
// Speaking: a role-play where a correction arrives mid-conversation
// ---------------------------------------------------------------------------

const FEEDBACK_SCORES = [
	{ label: "Grammar", value: 78 },
	{ label: "Vocabulary", value: 90 },
	{ label: "Fluency", value: 84 },
] as const;

const SAVED_WORDS = ["check in", "under the name", "included"] as const;

function SpeakingDemo() {
	const reduceMotion = useReducedMotion();
	const ref = useRef<HTMLDivElement>(null);
	const inView = useInView(ref, { once: true, amount: 0.5 });
	const [fixed, setFixed] = useState(false);

	useEffect(() => {
		if (reduceMotion) {
			setFixed(true);
			return;
		}
		if (!inView) return;
		const timer = setTimeout(() => setFixed(true), 1400);
		return () => clearTimeout(timer);
	}, [inView, reduceMotion]);

	return (
		<>
			<div
				ref={ref}
				className={cn(
					"-bottom-4 absolute top-1 right-5 left-5 flex flex-col overflow-hidden rounded-2xl bg-white md:right-6 md:left-6 lg:right-[268px] lg:left-7",
					lifted,
				)}
			>
				<div
					className={cn(
						"flex items-center gap-2.5 border-b px-4 py-3",
						hairline,
					)}
				>
					<LogoMark className="size-8" />
					<div className="min-w-0 flex-1">
						<p className="truncate font-semibold text-[#172033] text-[13px] leading-tight">
							Checking in at a hotel
						</p>
						<p className="truncate text-[#5B6478] text-[11px]">
							You're the guest. Now is the receptionist.
						</p>
					</div>
					<CefrBadge level="B1" />
				</div>
				<div
					className={cn(
						"flex items-center gap-3 border-b bg-[#FAFBFC] px-4 py-2 text-[11px]",
						hairline,
					)}
				>
					<span className="text-[#5B6478]">Goals</span>
					<span className="flex items-center gap-1 text-[#172033]">
						<Check className="size-3 text-[#28A4FE]" strokeWidth={2.5} />
						Give your name
					</span>
					<span className="hidden items-center gap-1 text-[#5B6478] sm:flex">
						<span className="size-3 rounded-full border border-[#C9CED8]" />
						Ask about breakfast
					</span>
				</div>
				<div className="flex flex-1 flex-col gap-1.5 overflow-hidden px-4 pt-4">
					<NowBubble>Good evening! Do you have a reservation?</NowBubble>
					<YouBubble>
						Yes, a room for two nights <Mistake>on name</Mistake> Ana Silva.
					</YouBubble>
					<div className="min-h-[58px]">
						<AnimatePresence mode="wait" initial={false}>
							{fixed ? (
								<motion.div
									key="fix"
									initial={{ opacity: 0, y: 6 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.3 }}
									className="mt-0.5 ml-auto w-[82%] rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2"
								>
									<p className="text-[#172033] text-[12px] leading-snug">
										<Struck>on name</Struck> <Fix>under the name</Fix>
									</p>
									<p className="mt-0.5 text-[#5B6478] text-[11px] leading-snug">
										Bookings are made “under” a name.
									</p>
								</motion.div>
							) : (
								<motion.div key="typing" exit={{ opacity: 0 }}>
									<TypingDots />
								</motion.div>
							)}
						</AnimatePresence>
					</div>
				</div>
				<div className="flex items-center gap-2 px-4 pt-2 pb-7">
					<span
						className={cn(
							"flex h-9 flex-1 items-center rounded-full border px-3.5 text-[#9AA2B1] text-[12px]",
							hairline,
						)}
					>
						Type your reply or hold to speak
					</span>
					<span className="flex size-9 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)]">
						<Mic className="size-4" />
					</span>
				</div>
			</div>

			<Reveal
				delay={0.15}
				className={cn(
					"top-10 right-7 hidden w-[256px] rounded-2xl bg-white p-3.5 lg:block",
					lifted,
				)}
			>
				<div className="flex items-center justify-between">
					<div>
						<p className="text-[#5B6478] text-[11px]">Session feedback</p>
						<p className="font-semibold text-[#172033] text-[14px]">
							Nice work, Ana
						</p>
					</div>
					<ScoreRing score={86} />
				</div>
				<div className="mt-3 flex flex-col gap-2.5">
					{FEEDBACK_SCORES.map((score) => (
						<div key={score.label}>
							<div className="flex items-center justify-between text-[11px]">
								<span className="text-[#5B6478]">{score.label}</span>
								<span className="font-medium text-[#172033] tabular-nums">
									{score.value}
								</span>
							</div>
							<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EEF1F5]">
								<div
									className="h-full rounded-full bg-[#28A4FE]"
									style={{ width: `${score.value}%` }}
								/>
							</div>
						</div>
					))}
				</div>
				<div className={cn("-mx-3.5 mt-3.5 border-t px-3.5 pt-3", hairline)}>
					<p className="font-medium text-[#5B6478] text-[11px]">
						3 new words saved
					</p>
					<div className="mt-1.5 flex flex-wrap gap-1">
						{SAVED_WORDS.map((word) => (
							<span
								key={word}
								className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#172033] text-[11px]"
							>
								{word}
							</span>
						))}
					</div>
				</div>
			</Reveal>
		</>
	);
}

// ---------------------------------------------------------------------------
// Mistakes: the session's corrections, and an exercise built from one
// ---------------------------------------------------------------------------

const CORRECTIONS = [
	{ rule: "Prepositions", said: "on name", better: "under the name" },
	{ rule: "Past simple", said: "have arrived", better: "arrived" },
	{
		rule: "Countable nouns",
		said: "an information",
		better: "some information",
	},
] as const;

function MistakesDemo() {
	return (
		<>
			<div
				className={cn(
					"absolute top-1 right-12 left-5 rounded-2xl bg-white md:left-6",
					lifted,
				)}
			>
				<div className={cn("border-b px-4 py-3", hairline)}>
					<p className="text-[#5B6478] text-[11px]">Checking in at a hotel</p>
					<p className="mt-0.5 font-semibold text-[#172033] text-[15px]">
						3 things to work on
					</p>
				</div>
				<ul>
					{CORRECTIONS.map((item, index) => (
						<li
							key={item.rule}
							className={cn(
								"px-4 py-2.5",
								index < CORRECTIONS.length - 1 && "border-b",
								hairline,
							)}
						>
							<p className="font-medium text-[#5B6478] text-[11px]">
								{item.rule}
							</p>
							<p className="mt-0.5 text-[13px] leading-snug">
								<Struck>{item.said}</Struck> <Fix>{item.better}</Fix>
							</p>
						</li>
					))}
				</ul>
			</div>

			<Reveal
				delay={0.2}
				className={cn(
					"top-[208px] right-4 left-14 rounded-2xl bg-white p-3.5 sm:left-auto sm:w-[268px]",
					lifted,
				)}
			>
				<div className="flex items-center justify-between">
					<p className="font-semibold text-[#172033] text-[13px]">
						Past simple
					</p>
					<CefrBadge level="A2" />
				</div>
				<p className="mt-2.5 text-[#172033] text-[14px]">
					I <span className="inline-block w-14 border-[#172033]/30 border-b" />{" "}
					(arrive) yesterday.
				</p>
				<div className="mt-3 flex gap-1.5">
					<FakeButton>have arrived</FakeButton>
					<FakeButton variant="blue">
						<Check className="size-3.5" strokeWidth={2.5} />
						arrived
					</FakeButton>
				</div>
			</Reveal>
		</>
	);
}

// ---------------------------------------------------------------------------
// Vocabulary: a flashcard from a conversation, scheduled with spaced repetition
// ---------------------------------------------------------------------------

function VocabularyDemo() {
	return (
		<div className="-translate-x-1/2 absolute top-5 left-1/2 w-[min(300px,calc(100%-56px))]">
			<div
				className={cn(
					"-bottom-3 absolute inset-x-6 h-full rotate-[-3deg] rounded-2xl bg-white/70",
					lifted,
				)}
			/>
			<div
				className={cn(
					"-bottom-1.5 absolute inset-x-3 h-full rotate-[2deg] rounded-2xl bg-white/85",
					lifted,
				)}
			/>
			<div className={cn("relative rounded-2xl bg-white p-4", lifted)}>
				<div className="flex items-center justify-between gap-2">
					<span className="truncate rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#5B6478] text-[11px]">
						From: Checking in at a hotel
					</span>
					<span className="shrink-0 text-[#5B6478] text-[11px] tabular-nums">
						4 of 12
					</span>
				</div>
				<div className="mt-5 flex items-center gap-2">
					<p className="font-semibold text-[#172033] text-[22px] tracking-[-0.01em]">
						check in
					</p>
					<span className="flex size-7 items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC]">
						<Volume2 className="size-3.5" />
					</span>
				</div>
				<p className="text-[#5B6478] text-[12px]">
					/tʃek ɪn/ <span className="italic">phrasal verb</span>
				</p>
				<p className="mt-3 text-[#172033] text-[13px] leading-snug">
					To arrive at a hotel or airport and tell them you're there.
				</p>
				<p className="mt-1 text-[#5B6478] text-[12px] italic leading-snug">
					“We checked in at six and went straight to dinner.”
				</p>
				<div className="mt-4 grid grid-cols-2 gap-2">
					<FakeButton className="h-8 border-orange-200 text-orange-700">
						Don't know
					</FakeButton>
					<FakeButton variant="blue" className="h-8">
						Know
					</FakeButton>
				</div>
				<p className="mt-2.5 text-center text-[#5B6478] text-[11px]">
					Next review in 4 days
				</p>
			</div>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Lessons: a unit in the learning path, the goal it was built from, and level
// ---------------------------------------------------------------------------

const UNIT_LESSONS = [
	{ title: "Greetings at the office", status: "done" },
	{ title: "Talking about your weekend", status: "done" },
	{ title: "Asking follow-up questions", status: "current" },
	{ title: "Making plans after work", status: "locked" },
	{ title: "Ending a conversation politely", status: "locked" },
] as const;

function LessonsDemo() {
	return (
		<>
			<div
				className={cn(
					"-bottom-4 absolute top-1 right-5 left-5 overflow-hidden rounded-2xl bg-white md:right-6 md:left-6 lg:right-auto lg:left-7 lg:w-[400px]",
					lifted,
				)}
			>
				<div className={cn("border-b px-4 py-3", hairline)}>
					<div className="flex items-center gap-2">
						<p className="text-[#5B6478] text-[11px]">Unit 3</p>
						<CefrBadge level="B1" />
						<span className="ml-auto text-[#5B6478] text-[11px] tabular-nums">
							2 of 5
						</span>
					</div>
					<p className="mt-0.5 font-semibold text-[#172033] text-[15px]">
						Small talk at work
					</p>
					<div className="mt-2.5 flex gap-1">
						{UNIT_LESSONS.map((lesson) => (
							<span
								key={lesson.title}
								className={cn(
									"h-1.5 flex-1 rounded-full",
									lesson.status === "done" && "bg-[#28A4FE]",
									lesson.status === "current" && "bg-[#28A4FE]/30",
									lesson.status === "locked" && "bg-[#EEF1F5]",
								)}
							/>
						))}
					</div>
				</div>
				<ul>
					{UNIT_LESSONS.map((lesson, index) => (
						<li
							key={lesson.title}
							className={cn(
								"flex items-center gap-3 px-4 py-2.5",
								index < UNIT_LESSONS.length - 1 && "border-b",
								hairline,
								lesson.status === "current" && "bg-[#F7FBFF]",
							)}
						>
							<span
								className={cn(
									"flex size-6 shrink-0 items-center justify-center rounded-full",
									lesson.status === "done" && "bg-[#EEF7FF] text-[#0062CC]",
									lesson.status === "current" &&
										"bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white",
									lesson.status === "locked" && "bg-[#F5F7FA] text-[#9AA2B1]",
								)}
							>
								{lesson.status === "done" ? (
									<Check className="size-3.5" strokeWidth={2.5} />
								) : lesson.status === "locked" ? (
									<Lock className="size-3" />
								) : (
									<span className="font-semibold text-[11px]">{index + 1}</span>
								)}
							</span>
							<span
								className={cn(
									"flex-1 truncate text-[13px]",
									lesson.status === "locked"
										? "text-[#9AA2B1]"
										: "font-medium text-[#172033]",
								)}
							>
								{lesson.title}
							</span>
							{lesson.status === "current" ? (
								<FakeButton variant="blue">Start</FakeButton>
							) : null}
						</li>
					))}
				</ul>
			</div>

			<Reveal
				delay={0.1}
				className={cn(
					"top-16 right-7 hidden w-[260px] rounded-2xl bg-white p-3.5 lg:block",
					lifted,
				)}
			>
				<p className="text-[#5B6478] text-[11px]">Built from your goal</p>
				<p className="mt-0.5 font-semibold text-[#172033] text-[14px]">
					Speak confidently at work
				</p>
				<div className="mt-2.5 flex flex-wrap gap-1">
					<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#172033] text-[11px]">
						15 min a day
					</span>
					<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#172033] text-[11px]">
						Meetings
					</span>
					<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#172033] text-[11px]">
						Small talk
					</span>
				</div>
			</Reveal>

			<Reveal
				delay={0.25}
				className={cn(
					"top-[228px] right-14 hidden w-[260px] rounded-2xl bg-white p-3.5 lg:block",
					lifted,
				)}
			>
				<div className="flex items-baseline justify-between">
					<p className="font-semibold text-[#172033] text-[13px]">Your level</p>
					<p className="text-[#5B6478] text-[11px]">62% to B2</p>
				</div>
				<div className="mt-3 grid grid-cols-6 gap-1">
					{CEFR_LEVELS.map((level, index) => (
						<div key={level} className="flex flex-col items-center gap-1">
							<span
								className={cn(
									"h-1.5 w-full rounded-full",
									index <= 2 ? CEFR_FILL[level] : "bg-[#EEF1F5]",
								)}
							/>
							<span
								className={cn(
									"text-[10px]",
									level === "B1"
										? "font-semibold text-[#172033]"
										: "text-[#9AA2B1]",
								)}
							>
								{level}
							</span>
						</div>
					))}
				</div>
			</Reveal>
		</>
	);
}

type FeatureCard = {
	id: "speaking" | "mistakes" | "vocabulary" | "lessons";
	demo: () => ReactNode;
	wide: boolean;
};

const FEATURE_CARDS: readonly FeatureCard[] = [
	{ id: "speaking", demo: SpeakingDemo, wide: true },
	{ id: "mistakes", demo: MistakesDemo, wide: false },
	{ id: "vocabulary", demo: VocabularyDemo, wide: false },
	{ id: "lessons", demo: LessonsDemo, wide: true },
];

export function Features() {
	const { t } = useTranslation("home");

	return (
		<section className="relative mx-auto md:mt-24">
			<div className="mb-10 grid gap-5 md:mb-14 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12">
				<h2 className="max-w-[20ch] text-balance font-geist-serif font-normal text-[#172033] text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] tracking-[-0.035em] dark:text-white">
					{t("features.title")}{" "}
					<span className="text-[#5B6478]">{t("features.titleLine2")}</span>
				</h2>
				<div className="md:pb-1.5">
					<p className="max-w-[44ch] text-[#5B6478] text-lg leading-[1.55]">
						{t("features.subtitle")}
					</p>
					<Link
						to="/product"
						className="mt-4 inline-flex items-center gap-1 rounded-sm font-medium text-[#007AFF] underline-offset-4 transition-colors hover:text-[#007AFF]/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
					>
						{t("features.learnMoreLink")}
						<ArrowUpRightIcon className="size-4" />
					</Link>
				</div>
			</div>

			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
				{FEATURE_CARDS.map((feature) => (
					<article
						key={feature.id}
						className={cn(
							"flex flex-col overflow-hidden rounded-3xl bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)]",
							feature.wide ? "lg:col-span-3" : "lg:col-span-2",
						)}
					>
						<div className="px-5 pt-6 pb-6 md:px-7 md:pt-7">
							<h3 className="font-semibold text-[#172033] text-[1.25rem] leading-[1.3] tracking-[-0.012em]">
								{t(`features.items.${feature.id}`)}
							</h3>
							<p className="mt-1.5 max-w-[48ch] text-[#5B6478] text-[15px] leading-[1.55]">
								{t(`features.descriptions.${feature.id}`)}
							</p>
						</div>
						<div
							aria-hidden="true"
							className="relative isolate mt-auto h-[340px] select-none overflow-hidden"
						>
							<feature.demo />
						</div>
					</article>
				))}
			</div>
		</section>
	);
}
