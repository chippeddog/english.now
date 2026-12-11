import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Check, Flame, Heart, Mic, Play, Plus, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

export const lifted =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]";

export const waveform = [
	6, 10, 16, 9, 14, 20, 12, 7, 15, 18, 10, 6, 12, 16, 8, 5,
];

export function tutorImage(id: "emma" | "jack" | "priya" | "leo") {
	return `/images/home/tutor-${id}.jpg`;
}

/** Flips to true once, after `delay` ms; immediately when motion is reduced. */
export function useRevealAfter(delay: number) {
	const reduceMotion = useReducedMotion();
	const [revealed, setRevealed] = useState(false);

	useEffect(() => {
		if (reduceMotion) {
			setRevealed(true);
			return;
		}
		const timer = setTimeout(() => setRevealed(true), delay);
		return () => clearTimeout(timer);
	}, [delay, reduceMotion]);

	return revealed;
}

export function TutorAvatar({
	id,
	className,
}: {
	id: Parameters<typeof tutorImage>[0];
	className?: string;
}) {
	return (
		<img
			src={tutorImage(id)}
			alt=""
			width={64}
			height={64}
			decoding="async"
			className={cn(
				"size-7 shrink-0 rounded-full object-cover object-[50%_18%]",
				className,
			)}
		/>
	);
}

export function NowBubble({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<p
			className={cn(
				"w-fit max-w-full rounded-[18px] rounded-bl-md bg-[#E9E9EB] px-3 py-1.5 text-[#172033] text-[13px] leading-snug",
				className,
			)}
		>
			{children}
		</p>
	);
}

export function YouBubble({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<p
			className={cn(
				"ml-auto w-fit max-w-full rounded-[18px] rounded-br-md bg-[#007AFF] px-3 py-1.5 text-[13px] text-white leading-snug",
				className,
			)}
		>
			{children}
		</p>
	);
}

export function Mistake({ children }: { children: ReactNode }) {
	return (
		<span className="underline decoration-[#FFB4C0] decoration-wavy underline-offset-[3px]">
			{children}
		</span>
	);
}

export function Fix({ children }: { children: ReactNode }) {
	return <span className="font-semibold text-[#0062CC]">{children}</span>;
}

export function FakeButton({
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
				"inline-flex h-7 items-center gap-1 rounded-md px-2.5 font-medium text-[12px]",
				variant === "blue" &&
					"bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)]",
				variant === "outline" &&
					"border border-[rgba(23,32,51,0.14)] bg-white text-[#172033]",
				className,
			)}
		>
			{children}
		</span>
	);
}

export function TypingDots() {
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

export function LiveBars({
	className,
	barClassName,
	count = 5,
}: {
	className?: string;
	barClassName?: string;
	count?: number;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<span className={cn("flex h-4 items-center gap-[3px]", className)}>
			{Array.from({ length: count }, (_, index) => (
				<motion.span
					// biome-ignore lint/suspicious/noArrayIndexKey: static decorative bars
					key={index}
					className={cn("h-full w-[3px] rounded-full bg-white", barClassName)}
					initial={{ scaleY: 0.45 }}
					animate={reduceMotion ? undefined : { scaleY: [0.3, 1, 0.5, 0.85] }}
					transition={{
						duration: 0.9 + (index % 4) * 0.17,
						repeat: Number.POSITIVE_INFINITY,
						repeatType: "mirror",
						ease: "easeInOut",
					}}
				/>
			))}
		</span>
	);
}

export function CafeThread() {
	const fixed = useRevealAfter(2400);

	return (
		<div className="flex w-[240px] flex-col gap-1.5">
			<div
				className={cn(
					"mb-1 flex w-fit items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1",
					lifted,
				)}
			>
				<span className="relative">
					<TutorAvatar id="jack" className="size-8" />
					<span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
				</span>
				<span className="leading-tight">
					<span className="block font-semibold text-[#172033] text-[12px]">
						Jack
					</span>
					<span className="block text-[#5B6478] text-[11px]">
						☕ Ordering at a café
					</span>
				</span>
			</div>
			<NowBubble>Hey! What can I get you?</NowBubble>
			<YouBubble>
				I <Mistake>want</Mistake> a latte.
			</YouBubble>
			<div className="min-h-[58px]">
				<AnimatePresence mode="wait" initial={false}>
					{fixed ? (
						<motion.div
							key="fix"
							initial={{ opacity: 0, y: 6 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3 }}
							className="w-fit rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2"
						>
							<p className="text-[#172033] text-[12.5px] leading-snug">
								Say “<Fix>I'd like</Fix> a latte, please.”
							</p>
							<p className="mt-0.5 text-[#5B6478] text-[11px]">
								Sounds more polite when ordering.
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
	);
}

const SAVED_WORDS = [
	{
		word: "pick up",
		type: "phrasal verb",
		translation: "recoger",
		phonetic: "/pɪk ʌp/",
		source: "☕ Café chat",
		review: "Review in 1d",
	},
	{
		word: "look forward to",
		type: "expression",
		translation: "esperar con ganas",
		phonetic: "/lʊk ˈfɔːwəd tə/",
		source: "📞 Call with Emma",
		review: "Review in 2d",
	},
	{
		word: "reliable",
		type: "adjective",
		translation: "fiable",
		phonetic: "/rɪˈlaɪəbl/",
		source: "💼 Job interview",
		review: "Review in 3d",
	},
	{
		word: "figure out",
		type: "phrasal verb",
		translation: "averiguar",
		phonetic: "/ˈfɪɡə aʊt/",
		source: "📖 Lesson 4",
		review: "Review in 1d",
	},
	{
		word: "check in",
		type: "phrasal verb",
		translation: "registrarse",
		phonetic: "/tʃek ɪn/",
		source: "🏨 Hotel role-play",
		review: "Review in 4d",
	},
] as const;

/** Where each card sits in the deck: the front card first, older cards fanned behind. */
const DECK_POSES = [
	{ x: 0, y: 0, rotate: 0, scale: 1 },
	{ x: -20, y: -10, rotate: -5, scale: 0.94 },
	{ x: 20, y: -18, rotate: 5, scale: 0.88 },
] as const;

const SAVED_BEFORE = 12;

function SavedWordCard({ item }: { item: (typeof SAVED_WORDS)[number] }) {
	return (
		<div className={cn("w-[236px] rounded-2xl bg-white p-3", lifted)}>
			<div className="flex items-center justify-between gap-2">
				<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#5B6478] text-[10.5px]">
					{item.type}
				</span>
				<span className="truncate text-[#5B6478] text-[10.5px]">
					{item.source}
				</span>
			</div>
			<div className="mt-2 flex items-center gap-1.5">
				<p className="truncate font-semibold text-[#172033] text-[16px] tracking-[-0.01em]">
					{item.word}
				</p>
				<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC]">
					<Volume2 className="size-3" />
				</span>
			</div>
			<p className="truncate text-[#5B6478] text-[12px]">
				{item.translation} · {item.phonetic}
			</p>
			<div className="mt-2.5 flex items-center gap-1.5 text-[11px]">
				<span className="flex items-center gap-1 font-medium text-emerald-700">
					<span className="flex size-3.5 items-center justify-center rounded-full bg-emerald-500 text-white">
						<Check className="size-2.5" strokeWidth={3.5} />
					</span>
					Saved
				</span>
				<span className="text-[#9AA2B1]">· {item.review}</span>
			</div>
		</div>
	);
}

export function WordCard() {
	const reduceMotion = useReducedMotion();
	const [front, setFront] = useState(0);

	useEffect(() => {
		if (reduceMotion) return;
		const interval = setInterval(() => setFront((value) => value + 1), 2800);
		return () => clearInterval(interval);
	}, [reduceMotion]);

	const deck = DECK_POSES.map((pose, depth) => ({
		pose,
		depth,
		item: SAVED_WORDS[
			(((front - depth) % SAVED_WORDS.length) + SAVED_WORDS.length) %
				SAVED_WORDS.length
		],
	}));

	return (
		<div className="relative h-[150px] w-[300px]">
			<AnimatePresence initial={false}>
				{deck.map(({ pose, depth, item }) => (
					<motion.div
						key={item.word}
						className="absolute bottom-0 left-8"
						style={{ zIndex: DECK_POSES.length - depth }}
						initial={{ opacity: 0, x: 0, y: -44, rotate: -9, scale: 1.08 }}
						animate={{ opacity: 1, ...pose }}
						exit={{
							opacity: 0,
							x: pose.x * 1.6,
							y: pose.y - 8,
							rotate: pose.rotate * 1.6,
							scale: 0.82,
						}}
						transition={{ type: "spring", stiffness: 260, damping: 26 }}
					>
						<SavedWordCard item={item} />
					</motion.div>
				))}
			</AnimatePresence>
			<span
				className={cn(
					"-bottom-2.5 absolute right-2 z-10 flex items-center gap-1 rounded-full bg-white py-1 pr-2.5 pl-1 font-medium text-[#172033] text-[11px]",
					lifted,
				)}
			>
				<span className="flex size-5 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white">
					<Plus className="size-3" strokeWidth={3} />
				</span>
				<motion.span
					key={front}
					className="tabular-nums"
					initial={reduceMotion ? false : { opacity: 0, y: 6 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.3 }}
				>
					{SAVED_BEFORE + front}
				</motion.span>
				saved this week
			</span>
		</div>
	);
}

export function ScoreRing({ score }: { score: number }) {
	const radius = 15;
	const circumference = 2 * Math.PI * radius;
	return (
		<span className="relative flex size-11 items-center justify-center">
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
				<motion.circle
					cx="18"
					cy="18"
					r={radius}
					fill="none"
					stroke="#22C55E"
					strokeWidth="3"
					strokeLinecap="round"
					strokeDasharray={circumference}
					initial={{ strokeDashoffset: circumference }}
					animate={{ strokeDashoffset: circumference * (1 - score / 100) }}
					transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
				/>
			</svg>
			<span className="font-semibold text-[#172033] text-[12px]">{score}</span>
		</span>
	);
}

export function PronunciationCard() {
	const scored = useRevealAfter(2800);

	return (
		<div className="flex w-[240px] flex-col gap-1.5">
			<YouBubble>How do I say “thought”?</YouBubble>
			<div className={cn("rounded-2xl bg-white p-3", lifted)}>
				<div className="flex items-center justify-between">
					<div>
						<p className="font-semibold text-[#172033] text-[15px]">thought</p>
						<p className="text-[#5B6478] text-[12px]">/θɔːt/</p>
					</div>
					<AnimatePresence mode="wait" initial={false}>
						{scored ? (
							<motion.span
								key="score"
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
							>
								<ScoreRing score={92} />
							</motion.span>
						) : (
							<motion.span
								key="listening"
								exit={{ opacity: 0 }}
								className="flex items-center gap-1.5 rounded-full bg-[#EEF7FF] py-1 pr-2.5 pl-1 font-medium text-[#0062CC] text-[11px]"
							>
								<span className="flex size-5 items-center justify-center rounded-full bg-[#28A4FE] text-white">
									<Mic className="size-3" />
								</span>
								Listening
							</motion.span>
						)}
					</AnimatePresence>
				</div>
				<div className="mt-2.5 flex h-6 items-center gap-[3px]">
					{scored ? (
						waveform.map((height, index) => (
							<span
								// biome-ignore lint/suspicious/noArrayIndexKey: static decorative bars
								key={index}
								className={cn(
									"w-[3px] rounded-full",
									index < 11 ? "bg-emerald-500" : "bg-neutral-300",
								)}
								style={{ height }}
							/>
						))
					) : (
						<LiveBars count={16} className="h-6" barClassName="bg-[#28A4FE]" />
					)}
				</div>
				<div className="mt-2.5 flex items-start gap-2 border-[rgba(23,32,51,0.08)] border-t pt-2.5">
					<TutorAvatar id="priya" className="size-6" />
					<p className="text-[#172033] text-[12px] leading-snug">
						Clear “th”. Keep your tongue between your teeth.
					</p>
				</div>
			</div>
		</div>
	);
}

export function GrammarCard() {
	return (
		<div className="flex w-[260px] flex-col gap-1.5">
			<YouBubble>
				Yesterday I <Mistake>goed</Mistake> to work.
			</YouBubble>
			<div className={cn("rounded-2xl bg-white p-3", lifted)}>
				<div className="flex items-center justify-between">
					<p className="flex items-center gap-1.5 font-medium text-[#5B6478] text-[12px]">
						<span className="size-2 rounded-full bg-[#28A4FE]" />
						Past simple
					</p>
					<span className="rounded-md bg-teal-50 px-1.5 py-0.5 font-medium text-[11px] text-teal-700">
						A2
					</span>
				</div>
				<p className="mt-1 text-[15px]">
					<span className="text-neutral-400 line-through decoration-rose-400">
						goed
					</span>{" "}
					<Fix>went</Fix>
				</p>
				<p className="text-[#172033] text-[13px] leading-snug">
					“Go” is irregular: go, went, gone.
				</p>
				<div className="mt-2.5 flex gap-1.5">
					<FakeButton variant="blue">
						<Mic className="size-3.5" />
						Practice
					</FakeButton>
					<FakeButton>Explain more</FakeButton>
				</div>
			</div>
		</div>
	);
}

export function LessonCard() {
	return (
		<div className={cn("w-[290px] rounded-2xl bg-white p-3", lifted)}>
			<div className="flex items-center gap-3">
				<span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#172033_0%,#1E3A8A_70%,#1D92FB_140%)] text-[20px]">
					💼
				</span>
				<div className="min-w-0 flex-1">
					<div className="flex items-center gap-1.5">
						<p className="font-medium text-[#5B6478] text-[11px]">
							Today's lesson
						</p>
						<span className="rounded-md bg-blue-50 px-1.5 py-px font-medium text-[10px] text-blue-700">
							B1
						</span>
					</div>
					<p className="truncate font-semibold text-[#172033] text-[14px]">
						Small talk at work
					</p>
				</div>
				<FakeButton variant="blue" className="h-7 px-2">
					<Play className="size-3 fill-current" />
				</FakeButton>
			</div>
			<div className="mt-3 flex gap-1">
				{[0, 1, 2, 3, 4].map((step) => (
					<span
						key={step}
						className={cn(
							"h-1.5 flex-1 rounded-full",
							step < 3
								? "bg-[#28A4FE]"
								: step === 3
									? "bg-[#28A4FE]/30"
									: "bg-[#EEF1F5]",
						)}
					/>
				))}
			</div>
			<div className="mt-2.5 flex items-center justify-between text-[12px]">
				<span className="text-[#5B6478]">Lesson 4 of 5 · 5 min</span>
				<span className="flex items-center gap-1 font-medium text-[#172033]">
					<Flame className="size-3.5 fill-orange-400 text-orange-500" />
					12-day streak
				</span>
			</div>
		</div>
	);
}

function formatCallTime(seconds: number) {
	const minutes = Math.floor(seconds / 60);
	return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function CallTimer({ start }: { start: number }) {
	const reduceMotion = useReducedMotion();
	const [seconds, setSeconds] = useState(start);

	useEffect(() => {
		if (reduceMotion) return;
		const interval = setInterval(() => setSeconds((value) => value + 1), 1000);
		return () => clearInterval(interval);
	}, [reduceMotion]);

	return <span className="tabular-nums">{formatCallTime(seconds)}</span>;
}

export function VoiceThread() {
	return (
		<div className="flex w-[244px] flex-col gap-1.5">
			<div className="relative ml-auto">
				<span className="-top-2.5 -left-2.5 absolute flex size-6 items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(23,32,51,0.15)]">
					<Heart className="size-3.5 fill-rose-500 text-rose-500" />
				</span>
				<span className="flex items-center gap-2 rounded-[18px] rounded-br-md bg-[#007AFF] py-2 pr-3 pl-2 text-white">
					<span className="flex size-6 items-center justify-center rounded-full bg-white/20">
						<Play className="size-3 fill-white" />
					</span>
					<span className="flex h-4 items-center gap-[2px]">
						{waveform.slice(0, 13).map((height, index) => (
							<span
								// biome-ignore lint/suspicious/noArrayIndexKey: static decorative bars
								key={index}
								className="w-[2px] rounded-full bg-white/80"
								style={{ height: height * 0.7 }}
							/>
						))}
					</span>
					<span className="text-[11px] text-white/80">0:04</span>
				</span>
			</div>
			<div
				className={cn(
					"relative h-[156px] overflow-hidden rounded-2xl bg-[#C5E0FF]",
					lifted,
				)}
			>
				<img
					src={tutorImage("emma")}
					alt=""
					width={675}
					height={900}
					decoding="async"
					className="size-full object-cover object-[50%_22%]"
				/>
				<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_45%,rgba(0,0,0,0.65)_100%)]" />
				<span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 font-medium text-[10px] text-white backdrop-blur">
					<span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
					Live
				</span>
				<div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between text-white">
					<span className="leading-tight">
						<span className="block font-semibold text-[13px]">Emma</span>
						<span className="block text-[11px] text-white/75">
							<CallTimer start={134} />
						</span>
					</span>
					<span className="flex size-8 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30 backdrop-blur-md">
						<LiveBars count={4} className="h-3.5" />
					</span>
				</div>
			</div>
			<NowBubble>
				Your “th” sounds clear now. Ready for a harder word?
			</NowBubble>
		</div>
	);
}

function Floating({
	className,
	index,
	rotate = 0,
	children,
}: {
	className: string;
	index: number;
	rotate?: number;
	children: ReactNode;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<motion.div
			className={cn(
				"absolute max-xl:scale-[0.76] xl:[@media(max-height:820px)]:scale-[0.82]",
				className,
			)}
			initial={
				reduceMotion
					? false
					: { opacity: 0, transform: "translate3d(0, 16px, 0)" }
			}
			animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
			transition={{
				delay: 0.3 + index * 0.08,
				duration: 0.7,
				ease: [0.2, 0.8, 0.2, 1],
			}}
		>
			<div style={{ transform: `rotate(${rotate}deg)` }}>{children}</div>
		</motion.div>
	);
}

export default function Hero() {
	const { t } = useTranslation("home");
	const reduceMotion = useReducedMotion();

	return (
		<section className="relative">
			<div
				aria-hidden="true"
				className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute top-1/2 left-1/2 hidden h-full max-h-[920px] w-[min(1200px,calc(100vw-2rem))] select-none lg:block"
			>
				<Floating
					index={0}
					rotate={-2}
					className="top-11 left-0 origin-top-left"
				>
					<CafeThread />
				</Floating>
				<Floating
					index={1}
					className="top-10 left-[calc(50%-150px)] origin-top [@media(max-height:700px)]:hidden"
				>
					<WordCard />
				</Floating>
				<Floating
					index={2}
					rotate={2}
					className="top-11 right-0 origin-top-right"
				>
					<PronunciationCard />
				</Floating>
				<Floating
					index={3}
					rotate={1.5}
					className="bottom-32 left-[2%] origin-bottom-left"
				>
					<GrammarCard />
				</Floating>
				<Floating
					index={4}
					className="bottom-10 left-[calc(50%-140px)] origin-bottom [@media(max-height:700px)]:hidden"
				>
					<LessonCard />
				</Floating>
				<Floating
					index={5}
					rotate={-2}
					className="right-[1%] bottom-30 origin-bottom-right"
				>
					<VoiceThread />
				</Floating>
			</div>

			<div className="relative z-10 flex min-h-[calc(100svh-61px)] items-center justify-center py-10 md:min-h-[calc(100svh-77px)] lg:min-h-[max(520px,calc(100svh-77px))]">
				<motion.div
					className="mx-auto flex w-full flex-col items-center text-center"
					initial={reduceMotion ? false : { opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
				>
					<h1 className="pb-2 font-geist-serif text-[#16152a] text-[clamp(2.5rem,min(5.4vw,8.5svh),4.25rem)] leading-[1.20] tracking-[-0.055em] dark:text-white">
						<Trans components={{ br: <br className="hidden sm:inline" /> }}>
							{t("hero.title")}
						</Trans>
					</h1>

					<p className="mx-auto mt-4 max-w-2xl text-muted-foreground leading-relaxed md:text-lg">
						{t("hero.subtitle")}
					</p>

					<div className="mt-8 flex items-center justify-center gap-2.5">
						<Button
							size="lg"
							asChild
							className="text-white dark:bg-white dark:text-[#172033] dark:hover:bg-white/90"
						>
							<Link to="/login">{t("hero.getStarted")}</Link>
						</Button>
						<Button
							size="lg"
							variant="outline"
							asChild
							className="border-[rgba(23,32,51,0.14)] px-4 text-[#172033] shadow-none hover:bg-[#F5F7FA] focus-visible:ring-[#007AFF]/40 dark:text-white"
						>
							<Link to="/book-a-demo">Book a demo</Link>
						</Button>
					</div>
					<p className="mt-4 text-[13px] text-muted-foreground">
						{t("hero.noCard")}
					</p>
				</motion.div>
			</div>

			<div
				aria-hidden="true"
				className="pointer-events-none flex select-none flex-col items-center gap-6 lg:hidden"
			>
				<div className="-rotate-1">
					<CafeThread />
				</div>
				<div className="rotate-1">
					<LessonCard />
				</div>
			</div>
		</section>
	);
}
