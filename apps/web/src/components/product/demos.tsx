import {
	BarChart3,
	BookOpen,
	Captions,
	Check,
	Flame,
	House,
	Layers,
	Lock,
	MessagesSquare,
	Mic,
	PhoneOff,
	Volume2,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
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

function NowMark({ className }: { className?: string }) {
	return (
		<span
			className={cn(
				"relative inline-flex size-7 shrink-0 overflow-hidden rounded-[9px] border border-[#C6F64D] bg-now-gradient",
				className,
			)}
		>
			<img
				src="/logo.svg"
				alt=""
				className="-bottom-1 absolute h-[118%] w-full object-contain"
			/>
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
	return <span className="font-semibold text-lime-800">{children}</span>;
}

function FakeButton({
	children,
	variant = "outline",
	className,
}: {
	children: ReactNode;
	variant?: "primary" | "outline" | "now";
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex h-7 items-center justify-center gap-1 rounded-md px-2.5 font-medium text-[12px]",
				variant === "primary" && "bg-[#172033] text-white",
				variant === "outline" &&
					"border border-[rgba(23,32,51,0.14)] bg-white text-[#172033]",
				variant === "now" &&
					"border border-[#C6F64D] bg-now-gradient text-lime-900",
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

function ScoreRing({
	score,
	color = "#65A30D",
	className,
}: {
	score: number;
	color?: string;
	className?: string;
}) {
	const radius = 15;
	const circumference = 2 * Math.PI * radius;
	return (
		<span
			className={cn(
				"relative flex size-11 items-center justify-center",
				className,
			)}
		>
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
					stroke={color}
					strokeWidth="3"
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={circumference * (1 - score / 100)}
				/>
			</svg>
			<span className="font-semibold text-[#172033] text-[12px]">{score}</span>
		</span>
	);
}

/** Tinted field each section's mock sits on; mocks run off its bottom edge. */
export function DemoStage({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={cn(
				"relative isolate h-[420px] select-none overflow-hidden rounded-3xl bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)] md:h-[460px]",
				className,
			)}
		>
			{children}
		</div>
	);
}

// ---------------------------------------------------------------------------
// Hero: the dashboard with practice activities, and a correction arriving in a chat
// ---------------------------------------------------------------------------

const SIDEBAR_ITEMS = [
	{ label: "Home", icon: House, active: true },
	{ label: "Lessons", icon: BookOpen },
	{ label: "Practice", icon: MessagesSquare },
	{ label: "Vocabulary", icon: Layers },
	{ label: "Progress", icon: BarChart3 },
] as const;

const PRACTICE_ACTIVITIES = [
	{
		emoji: "☕",
		title: "Ordering at a café",
		type: "Role-play",
		minutes: 5,
		done: false,
	},
	{
		emoji: "📖",
		title: "Read aloud: A rainy Monday",
		type: "Pronunciation",
		minutes: 3,
		done: false,
	},
	{
		emoji: "🗂️",
		title: "Review 12 words",
		type: "Vocabulary",
		minutes: 4,
		done: true,
	},
] as const;

const SPEAKING_MINUTES = [
	{ day: "M", minutes: 12 },
	{ day: "T", minutes: 18 },
	{ day: "W", minutes: 9 },
	{ day: "T", minutes: 22 },
	{ day: "F", minutes: 15 },
	{ day: "S", minutes: 6 },
	{ day: "S", minutes: 14 },
] as const;

function BrowserChrome({ url }: { url: string }) {
	return (
		<div
			className={cn(
				"flex h-9 items-center gap-3 border-b bg-[#FAFBFC] px-3.5",
				hairline,
			)}
		>
			<div className="flex w-12 gap-1.5">
				<span className="size-2.5 rounded-full bg-[#FF5F57]" />
				<span className="size-2.5 rounded-full bg-[#FEBC2E]" />
				<span className="size-2.5 rounded-full bg-[#28C840]" />
			</div>
			<div className="mx-auto flex h-6 w-full max-w-[280px] items-center justify-center rounded-md bg-[#EEF1F5] text-[#5B6478] text-[11px]">
				{url}
			</div>
			<div className="w-12" />
		</div>
	);
}

function DashboardSidebar() {
	return (
		<div
			className={cn(
				"hidden flex-col gap-1 border-r bg-[#FAFBFC] p-3 md:flex",
				hairline,
			)}
		>
			<div className="mb-3 flex items-center gap-2 px-1.5 pt-1">
				<NowMark className="size-6 rounded-[8px]" />
				<span className="font-semibold text-[#172033] text-[13px]">
					English Now
				</span>
			</div>
			{SIDEBAR_ITEMS.map((item) => (
				<span
					key={item.label}
					className={cn(
						"flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px]",
						"active" in item
							? "bg-white font-medium text-[#172033] shadow-[0_0_0_1px_rgba(23,32,51,0.06)]"
							: "text-[#5B6478]",
					)}
				>
					<item.icon className="size-4" strokeWidth={1.8} />
					{item.label}
				</span>
			))}
		</div>
	);
}

function PracticeActivityCard({
	item,
}: {
	item: (typeof PRACTICE_ACTIVITIES)[number];
}) {
	return (
		<div
			className={cn(
				"flex min-h-[132px] flex-col justify-between rounded-xl border bg-white p-3",
				hairline,
			)}
		>
			<div>
				<div className="flex items-center justify-between">
					<span className="text-[20px] leading-none">{item.emoji}</span>
					{item.done ? (
						<span className="flex size-5 items-center justify-center rounded-full bg-lime-100 text-lime-700">
							<Check className="size-3" strokeWidth={2.5} />
						</span>
					) : null}
				</div>
				<p
					className={cn(
						"mt-3 font-semibold text-[13px] leading-snug",
						item.done ? "text-[#5B6478] line-through" : "text-[#172033]",
					)}
				>
					{item.title}
				</p>
			</div>
			<div className="mt-3 flex items-center justify-between text-[#5B6478] text-[11px]">
				<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium">
					{item.type}
				</span>
				<span>{item.minutes} min</span>
			</div>
		</div>
	);
}

function SpeakingChart() {
	const max = Math.max(...SPEAKING_MINUTES.map((d) => d.minutes));
	return (
		<div className={cn("rounded-xl border bg-white p-3.5", hairline)}>
			<div className="flex items-baseline justify-between">
				<p className="font-semibold text-[#172033] text-[13px]">
					Daily speaking time
				</p>
				<p className="text-[#5B6478] text-[11px]">96 min this week</p>
			</div>
			<div className="mt-4 flex h-[72px] items-end gap-2">
				{SPEAKING_MINUTES.map((d, index) => (
					<div
						// biome-ignore lint/suspicious/noArrayIndexKey: day initials repeat
						key={index}
						className="flex flex-1 flex-col items-center gap-1.5"
					>
						<span
							className={cn(
								"w-full max-w-[18px] rounded-t-[4px]",
								index === SPEAKING_MINUTES.length - 1
									? "bg-[#C6F64D]"
									: "bg-[#E4E8EE]",
							)}
							style={{ height: `${(d.minutes / max) * 56}px` }}
						/>
						<span className="text-[#5B6478] text-[10px]">{d.day}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function ContinueLessonCard() {
	return (
		<div className={cn("rounded-xl border bg-white p-3.5", hairline)}>
			<div className="flex items-center justify-between">
				<p className="text-[#5B6478] text-[11px]">Continue learning</p>
				<CefrBadge level="B1" />
			</div>
			<p className="mt-1.5 font-semibold text-[#172033] text-[15px]">
				Small talk at work
			</p>
			<p className="text-[#5B6478] text-[12px]">
				Lesson 3 of 5: Asking follow-up questions
			</p>
			<div className="mt-3 flex gap-1">
				{[0, 1, 2, 3, 4].map((step) => (
					<span
						key={step}
						className={cn(
							"h-1.5 flex-1 rounded-full",
							step < 2
								? "bg-[#C6F64D]"
								: step === 2
									? "bg-[#E9F8B6]"
									: "bg-[#EEF1F5]",
						)}
					/>
				))}
			</div>
			<FakeButton variant="primary" className="mt-3.5">
				Continue
			</FakeButton>
		</div>
	);
}

const RECENT_SESSIONS = [
	{ title: "Job interview with Leo", type: "Call", when: "Yesterday" },
	{ title: "Talking about your weekend", type: "Lesson", when: "Yesterday" },
	{ title: "Checking in at a hotel", type: "Role-play", when: "Monday" },
] as const;

function RecentSessions() {
	return (
		<div
			className={cn("mt-2.5 rounded-xl border bg-white px-3.5 py-3", hairline)}
		>
			<p className="font-semibold text-[#172033] text-[13px]">
				Recent sessions
			</p>
			<ul className="mt-1.5">
				{RECENT_SESSIONS.map((session) => (
					<li
						key={session.title}
						className="flex items-center gap-3 py-1.5 text-[12px]"
					>
						<span className="flex-1 text-[#172033]">{session.title}</span>
						<span className="w-16 text-[#5B6478]">{session.type}</span>
						<span className="w-16 text-right text-[#5B6478]">
							{session.when}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

function CafeCorrection() {
	const reduceMotion = useReducedMotion();
	const [fixed, setFixed] = useState(false);

	useEffect(() => {
		if (reduceMotion) {
			setFixed(true);
			return;
		}
		const timer = setTimeout(() => setFixed(true), 2200);
		return () => clearTimeout(timer);
	}, [reduceMotion]);

	return (
		<div className={cn("w-[290px] rounded-2xl bg-white p-3.5", lifted)}>
			<div className="mb-3 flex items-center gap-2">
				<NowMark />
				<div>
					<p className="font-semibold text-[#172033] text-[13px] leading-tight">
						Ordering at a café
					</p>
					<p className="text-[#5B6478] text-[11px]">Role-play</p>
				</div>
			</div>
			<div className="flex flex-col gap-1.5">
				<NowBubble>Hi! What can I get you?</NowBubble>
				<YouBubble>
					I <Mistake>want</Mistake> a latte.
				</YouBubble>
				<div className="min-h-[52px]">
					<AnimatePresence mode="wait" initial={false}>
						{fixed ? (
							<motion.div
								key="fix"
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.3 }}
								className="rounded-xl border border-lime-200 bg-lime-50 px-3 py-2"
							>
								<p className="text-[#172033] text-[12px] leading-snug">
									Sounds more polite: “<Fix>I'd like</Fix> a latte, please.”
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
		</div>
	);
}

export function HeroProductShot() {
	const reduceMotion = useReducedMotion();

	return (
		<div aria-hidden="true" className="relative select-none">
			<div className="[mask-image:linear-gradient(to_bottom,black_72%,transparent)]">
				<div className={cn("overflow-hidden rounded-xl bg-white", lifted)}>
					<BrowserChrome url="english.now/dashboard" />
					<div className="grid h-[600px] md:grid-cols-[190px_minmax(0,1fr)]">
						<DashboardSidebar />
						<div className="p-4 md:p-6">
							<div className="flex items-start justify-between gap-4">
								<div>
									<p className="font-semibold text-[#172033] text-[20px] tracking-[-0.01em]">
										Good morning, Ana
									</p>
									<p className="text-[#5B6478] text-[13px]">
										Ready for your next session.
									</p>
								</div>
								<span className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 font-medium text-[12px] text-orange-700">
									<Flame className="size-3.5 fill-orange-400 text-orange-500" />
									12 days
								</span>
							</div>

							<div className="mt-6 flex items-baseline justify-between">
								<p className="font-semibold text-[#172033] text-[13px]">
									Practice
								</p>
								<p className="text-[#5B6478] text-[11px]">Pick any session</p>
							</div>
							<div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
								{PRACTICE_ACTIVITIES.map((item, index) => (
									<div
										key={item.title}
										className={cn(index === 2 && "hidden sm:block")}
									>
										<PracticeActivityCard item={item} />
									</div>
								))}
							</div>

							<div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
								<ContinueLessonCard />
								<SpeakingChart />
							</div>
							<RecentSessions />
						</div>
					</div>
				</div>
			</div>

			<motion.div
				className="absolute right-[-28px] bottom-[-8px] hidden xl:block"
				initial={reduceMotion ? false : { opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.6, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
			>
				<CafeCorrection />
			</motion.div>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Learn: a unit in the learning path, and where you are on the CEFR scale
// ---------------------------------------------------------------------------

const UNIT_LESSONS = [
	{ title: "Greetings at the office", status: "done" },
	{ title: "Talking about your weekend", status: "done" },
	{ title: "Asking follow-up questions", status: "current" },
	{ title: "Making plans after work", status: "locked" },
	{ title: "Ending a conversation politely", status: "locked" },
] as const;

export function LessonPathDemo() {
	return (
		<DemoStage>
			<div
				className={cn(
					"absolute top-10 right-6 left-6 rounded-2xl bg-white md:right-auto md:left-10 md:w-[420px]",
					lifted,
				)}
			>
				<div className={cn("border-b px-4 py-3.5", hairline)}>
					<div className="flex items-center gap-2">
						<p className="text-[#5B6478] text-[12px]">Unit 3</p>
						<CefrBadge level="B1" />
					</div>
					<p className="mt-0.5 font-semibold text-[#172033] text-[16px]">
						Small talk at work
					</p>
				</div>
				<ul>
					{UNIT_LESSONS.map((lesson, index) => (
						<li
							key={lesson.title}
							className={cn(
								"flex items-center gap-3 px-4 py-3",
								index < UNIT_LESSONS.length - 1 && "border-b",
								hairline,
							)}
						>
							<span
								className={cn(
									"flex size-6 shrink-0 items-center justify-center rounded-full",
									lesson.status === "done" && "bg-lime-100 text-lime-700",
									lesson.status === "current" &&
										"border border-[#C6F64D] bg-now-gradient text-lime-900",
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
									"flex-1 text-[13px]",
									lesson.status === "locked"
										? "text-[#9AA2B1]"
										: "font-medium text-[#172033]",
								)}
							>
								{lesson.title}
							</span>
							{lesson.status === "current" ? (
								<FakeButton variant="primary">Start</FakeButton>
							) : null}
						</li>
					))}
				</ul>
			</div>

			<div
				className={cn(
					"absolute top-[300px] right-4 w-[250px] rounded-2xl bg-white p-3.5 md:top-[310px] md:right-8",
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
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Speak: a role-play with an inline correction
// ---------------------------------------------------------------------------

export function ConversationDemo() {
	return (
		<DemoStage>
			<div
				className={cn(
					"-bottom-4 absolute top-10 right-6 left-6 flex flex-col rounded-2xl bg-white md:right-10 md:left-10",
					lifted,
				)}
			>
				<div
					className={cn(
						"flex items-center gap-2.5 border-b px-4 py-3",
						hairline,
					)}
				>
					<NowMark />
					<div className="min-w-0 flex-1">
						<p className="font-semibold text-[#172033] text-[13px] leading-tight">
							Checking in at a hotel
						</p>
						<p className="text-[#5B6478] text-[11px]">
							You're the guest. Now is the receptionist.
						</p>
					</div>
					<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#5B6478] text-[11px]">
						Role-play
					</span>
				</div>
				<div
					className={cn(
						"flex items-center gap-3 border-b bg-[#FAFBFC] px-4 py-2 text-[11px]",
						hairline,
					)}
				>
					<span className="text-[#5B6478]">Goals</span>
					<span className="flex items-center gap-1 text-[#172033]">
						<Check className="size-3 text-lime-700" strokeWidth={2.5} />
						Give your name
					</span>
					<span className="flex items-center gap-1 text-[#5B6478]">
						<span className="size-3 rounded-full border border-[#C9CED8]" />
						Ask about breakfast
					</span>
				</div>
				<div className="flex flex-1 flex-col gap-1.5 overflow-hidden px-4 pt-4 pb-3">
					<NowBubble>Good evening! Do you have a reservation?</NowBubble>
					<YouBubble>
						Yes, I booked a room for two nights <Mistake>on name</Mistake> Ana
						Silva.
					</YouBubble>
					<div className="mt-0.5 ml-auto w-[78%] rounded-xl border border-lime-200 bg-lime-50 px-3 py-2">
						<p className="text-[#172033] text-[12px] leading-snug">
							<span className="text-neutral-400 line-through decoration-rose-400">
								on name
							</span>{" "}
							<Fix>under the name</Fix>
						</p>
						<p className="mt-0.5 text-[#5B6478] text-[11px] leading-snug">
							Bookings are made “under” a name.
						</p>
					</div>
					<div className="mt-1">
						<NowBubble>Perfect, Ms. Silva. May I see your passport?</NowBubble>
					</div>
					<YouBubble>Sure, here you go. Is breakfast included?</YouBubble>
					<TypingDots />
				</div>
				<div className="flex items-center gap-2 px-4 pt-1 pb-8">
					<span
						className={cn(
							"flex h-9 flex-1 items-center rounded-full border px-3.5 text-[#9AA2B1] text-[12px]",
							hairline,
						)}
					>
						Type your reply or hold to speak
					</span>
					<span className="flex size-9 items-center justify-center rounded-full border border-[#C6F64D] bg-now-gradient">
						<Mic className="size-4 text-lime-900" />
					</span>
				</div>
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Speak: a live voice call with captions
// ---------------------------------------------------------------------------

export function CallDemo() {
	return (
		<DemoStage className="flex justify-center">
			<div className="-bottom-6 absolute top-10 flex w-[320px] flex-col rounded-[28px] bg-[#172033] p-5 pb-14 text-white shadow-[0_24px_48px_-16px_rgba(23,32,51,0.45)]">
				<div className="flex flex-col items-center pt-4">
					<span className="flex size-20 items-center justify-center rounded-full bg-[radial-gradient(100%_100%_at_50%_0%,#E4DAFF_0%,#B9A3F0_100%)] font-semibold text-[#3B2A72] text-[28px]">
						L
					</span>
					<p className="mt-3 font-semibold text-[17px]">Leo</p>
					<p className="text-[12px] text-white/60">Work and interview coach</p>
					<p className="mt-1.5 font-medium text-[12px] text-white/80 tabular-nums">
						04:12
					</p>
				</div>

				<div className="mt-5 space-y-2 rounded-2xl bg-white/[0.07] p-3.5">
					<p className="text-[12px] leading-snug">
						<span className="text-white/50">Leo </span>
						So, tell me about a project you're proud of.
					</p>
					<p className="text-[12px] leading-snug">
						<span className="text-white/50">You </span>
						Last year I led the redesign of our booking app.
					</p>
					<p className="text-[12px] leading-snug">
						<span className="text-white/50">Leo </span>
						Nice! What was the hardest part?
					</p>
				</div>

				<div className="mt-auto flex items-center justify-center gap-4">
					<span className="flex size-11 items-center justify-center rounded-full bg-white/10">
						<Mic className="size-[18px]" />
					</span>
					<span className="flex size-11 items-center justify-center rounded-full bg-white text-[#172033]">
						<Captions className="size-[18px]" />
					</span>
					<span className="flex size-11 items-center justify-center rounded-full bg-[#FF3B30]">
						<PhoneOff className="size-[18px]" />
					</span>
				</div>
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Speak: read-aloud paragraph scored word by word
// ---------------------------------------------------------------------------

const READ_ALOUD =
	"On Monday it rained all day. I thought about staying home, but I had a meeting at nine. I took the bus, read a few pages of my book, and walked the last three streets in the rain.";

const WORD_SCORES: Record<string, "weak" | "fair"> = {
	thought: "weak",
	three: "fair",
	streets: "fair",
};

const PRACTICE_WORDS = [
	{ word: "thought", score: 58, tone: "text-rose-700" },
	{ word: "three", score: 74, tone: "text-amber-700" },
	{ word: "streets", score: 76, tone: "text-amber-700" },
] as const;

export function PronunciationDemo() {
	const words = READ_ALOUD.split(" ");

	return (
		<DemoStage>
			<div
				className={cn(
					"-bottom-4 absolute top-10 right-6 left-6 overflow-hidden rounded-2xl bg-white p-4 md:right-auto md:left-10 md:w-[440px]",
					lifted,
				)}
			>
				<div className="flex items-center justify-between">
					<div>
						<div className="flex items-center gap-2">
							<p className="text-[#5B6478] text-[12px]">Read aloud</p>
							<CefrBadge level="A2" />
						</div>
						<p className="mt-0.5 font-semibold text-[#172033] text-[16px]">
							A rainy Monday
						</p>
					</div>
					<ScoreRing score={86} />
				</div>
				<p className="mt-4 text-[#172033] text-[15px] leading-[1.75]">
					{words.map((word, index) => {
						const bare = word.replace(/[.,]/g, "").toLowerCase();
						const score = WORD_SCORES[bare];
						return (
							// biome-ignore lint/suspicious/noArrayIndexKey: words repeat in the paragraph
							<span key={index}>
								<span
									className={cn(
										score === "weak" &&
											"rounded bg-rose-50 px-0.5 text-rose-700 ring-1 ring-rose-200",
										score === "fair" &&
											"rounded bg-amber-50 px-0.5 text-amber-800",
									)}
								>
									{word}
								</span>{" "}
							</span>
						);
					})}
				</p>
				<div className="mt-4 flex gap-1.5">
					<FakeButton>
						<Volume2 className="size-3.5" />
						Listen
					</FakeButton>
					<FakeButton variant="now">
						<Mic className="size-3.5" />
						Read again
					</FakeButton>
				</div>
				<div className={cn("-mx-4 mt-4 border-t px-4 pt-3", hairline)}>
					<p className="font-medium text-[#5B6478] text-[11px]">
						Words to practice
					</p>
					<ul className="mt-1">
						{PRACTICE_WORDS.map((item) => (
							<li
								key={item.word}
								className="flex items-center gap-2 py-1.5 text-[13px]"
							>
								<span className="w-16 font-medium text-[#172033]">
									{item.word}
								</span>
								<span className={cn("tabular-nums", item.tone)}>
									{item.score}
								</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			<div
				className={cn(
					"absolute top-[262px] right-4 w-[250px] rounded-2xl bg-white p-3.5 md:right-8",
					lifted,
				)}
			>
				<div className="flex items-center justify-between">
					<div>
						<p className="font-semibold text-[#172033] text-[15px]">thought</p>
						<p className="text-[#5B6478] text-[12px]">/θɔːt/</p>
					</div>
					<ScoreRing score={58} color="#E11D48" />
				</div>
				<p className="mt-2 text-[#172033] text-[12px] leading-snug">
					Put your tongue between your teeth for “th”, not “t”.
				</p>
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Fix: session feedback, and a grammar exercise built from it
// ---------------------------------------------------------------------------

const CORRECTIONS = [
	{
		rule: "Prepositions",
		said: "on name",
		better: "under the name",
	},
	{
		rule: "Past simple",
		said: "I have arrived yesterday",
		better: "I arrived yesterday",
	},
	{
		rule: "Countable nouns",
		said: "an information",
		better: "some information",
	},
] as const;

export function FeedbackDemo() {
	return (
		<DemoStage>
			<div
				className={cn(
					"absolute top-10 right-6 left-6 rounded-2xl bg-white md:right-auto md:left-10 md:w-[430px]",
					lifted,
				)}
			>
				<div className={cn("border-b px-4 py-3.5", hairline)}>
					<p className="text-[#5B6478] text-[12px]">Checking in at a hotel</p>
					<p className="mt-0.5 font-semibold text-[#172033] text-[16px]">
						3 things to work on
					</p>
				</div>
				<ul>
					{CORRECTIONS.map((item, index) => (
						<li
							key={item.rule}
							className={cn(
								"flex items-start justify-between gap-3 px-4 py-3",
								index < CORRECTIONS.length - 1 && "border-b",
								hairline,
							)}
						>
							<div className="min-w-0">
								<p className="font-medium text-[#5B6478] text-[11px]">
									{item.rule}
								</p>
								<p className="mt-0.5 text-[13px] leading-snug">
									<span className="text-neutral-400 line-through decoration-rose-400">
										{item.said}
									</span>{" "}
									<Fix>{item.better}</Fix>
								</p>
							</div>
							<FakeButton className="shrink-0">Practice</FakeButton>
						</li>
					))}
				</ul>
			</div>

			<div
				className={cn(
					"absolute top-[280px] right-4 w-[270px] rounded-2xl bg-white p-3.5 md:right-8",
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
					I <span className="inline-block w-16 border-[#172033]/30 border-b" />{" "}
					(arrive) yesterday.
				</p>
				<div className="mt-3 flex gap-1.5">
					<FakeButton>have arrived</FakeButton>
					<FakeButton variant="now">
						<Check className="size-3.5" strokeWidth={2.5} />
						arrived
					</FakeButton>
				</div>
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Remember: a flashcard from a conversation, scheduled with spaced repetition
// ---------------------------------------------------------------------------

export function VocabularyDemo() {
	return (
		<DemoStage className="flex justify-center">
			<div className="absolute top-14 w-[340px]">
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
				<div className={cn("relative rounded-2xl bg-white p-5", lifted)}>
					<div className="flex items-center justify-between">
						<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 font-medium text-[#5B6478] text-[11px]">
							From: Checking in at a hotel
						</span>
						<span className="text-[#5B6478] text-[11px]">4 of 12</span>
					</div>
					<div className="mt-6 flex items-center gap-2">
						<p className="font-semibold text-[#172033] text-[24px] tracking-[-0.01em]">
							check in
						</p>
						<span className="flex size-7 items-center justify-center rounded-full bg-[#F5F7FA] text-[#172033]">
							<Volume2 className="size-3.5" />
						</span>
					</div>
					<p className="text-[#5B6478] text-[13px]">
						/tʃek ɪn/ <span className="italic">phrasal verb</span>
					</p>
					<p className="mt-4 text-[#172033] text-[14px] leading-snug">
						To arrive at a hotel or airport and tell them you're there.
					</p>
					<p className="mt-1.5 text-[#5B6478] text-[13px] italic">
						“We checked in at six and went straight to dinner.”
					</p>
					<div className="mt-6 grid grid-cols-2 gap-2">
						<FakeButton className="h-9 border-orange-200 text-orange-700">
							Don't know
						</FakeButton>
						<FakeButton variant="now" className="h-9">
							Know
						</FakeButton>
					</div>
				</div>
			</div>
		</DemoStage>
	);
}

// ---------------------------------------------------------------------------
// Progress: the numbers that matter, week by week
// ---------------------------------------------------------------------------

const PROGRESS_STATS = [
	{ label: "Streak", value: "12 days" },
	{ label: "Speaking this week", value: "1 h 36 min" },
	{ label: "Words learned", value: "248" },
	{ label: "Level", value: "B1" },
] as const;

const WEEKS = [
	{ label: "Oct 5", minutes: 38 },
	{ label: "Oct 12", minutes: 52 },
	{ label: "Oct 19", minutes: 47 },
	{ label: "Oct 26", minutes: 66 },
	{ label: "Nov 2", minutes: 71 },
	{ label: "Nov 9", minutes: 84 },
	{ label: "Nov 16", minutes: 96 },
] as const;

export function ProgressDemo() {
	const max = Math.max(...WEEKS.map((w) => w.minutes));

	return (
		<div
			aria-hidden="true"
			className={cn("select-none overflow-hidden rounded-2xl bg-white", lifted)}
		>
			<div
				className={cn(
					"grid grid-cols-2 divide-y border-b md:grid-cols-4 md:divide-x md:divide-y-0",
					hairline,
					"divide-[rgba(23,32,51,0.08)]",
				)}
			>
				{PROGRESS_STATS.map((stat) => (
					<div key={stat.label} className="px-5 py-4">
						<p className="text-[#5B6478] text-[12px]">{stat.label}</p>
						<p className="mt-1 font-semibold text-[#172033] text-[20px] tracking-[-0.01em]">
							{stat.value}
						</p>
					</div>
				))}
			</div>
			<div className="px-5 pt-5 pb-4">
				<p className="font-semibold text-[#172033] text-[13px]">
					Minutes spent speaking, per week
				</p>
				<div className="mt-5 flex h-[150px] items-end gap-3 md:gap-6">
					{WEEKS.map((week, index) => (
						<div
							key={week.label}
							className="flex flex-1 flex-col items-center gap-2"
						>
							<span className="text-[#5B6478] text-[11px] tabular-nums">
								{week.minutes}
							</span>
							<span
								className={cn(
									"w-full max-w-[56px] rounded-t-md",
									index === WEEKS.length - 1 ? "bg-[#C6F64D]" : "bg-[#E4E8EE]",
								)}
								style={{ height: `${(week.minutes / max) * 100}px` }}
							/>
							<span className="text-[#5B6478] text-[11px]">{week.label}</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
