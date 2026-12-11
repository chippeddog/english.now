import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import {
	BatteryFull,
	Captions,
	Check,
	ChevronLeft,
	MicOff,
	PhoneOff,
	Signal,
	TrendingUp,
	Wifi,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
	CafeThread,
	CallTimer,
	GrammarCard,
	LessonCard,
	LiveBars,
	lifted,
	Mistake,
	PronunciationCard,
	tutorImage,
	useRevealAfter,
	WordCard,
} from "./hero_f";

const EASE = [0.2, 0.8, 0.2, 1] as const;

type IconName =
	| "book"
	| "chart"
	| "speech-bubbles"
	| "microphone"
	| "graduation-cap"
	| "pencil"
	| "flame";

function iconSrc(name: IconName) {
	return `/images/home/icons/${name}.webp`;
}

/* -------------------------------------------------------------------------- */
/*                                 3D objects                                 */
/* -------------------------------------------------------------------------- */

/** A glossy 3D icon that gently bobs in place. */
function Object3D({
	name,
	size = 56,
	rotate = 0,
	delay = 0,
	className,
	style,
}: {
	name: IconName;
	size?: number;
	rotate?: number;
	delay?: number;
	className?: string;
	style?: CSSProperties;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<motion.img
			src={iconSrc(name)}
			alt=""
			width={size}
			height={size}
			decoding="async"
			draggable={false}
			className={cn(
				"pointer-events-none select-none drop-shadow-[0_10px_14px_rgba(23,32,51,0.18)]",
				className,
			)}
			style={{ width: size, height: size, rotate, ...style }}
			animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
			transition={{
				duration: 4.5,
				delay,
				repeat: Number.POSITIVE_INFINITY,
				ease: "easeInOut",
			}}
		/>
	);
}

/**
 * Pins a 3D category object and a small label to the corner of a block, so
 * every block reads as a part of the product at a glance.
 */
function Category({
	icon,
	label,
	corner = "top-left",
	delay = 0,
	children,
}: {
	icon: IconName;
	label: string;
	corner?: "top-left" | "top-right";
	delay?: number;
	children: ReactNode;
}) {
	const isLeft = corner === "top-left";
	return (
		<div className="relative pt-8">
			<div
				className={cn(
					"-top-3 absolute z-20 flex items-center gap-1",
					isLeft ? "-left-6" : "-right-6 flex-row-reverse",
				)}
			>
				<Object3D
					name={icon}
					size={58}
					rotate={isLeft ? -10 : 10}
					delay={delay}
				/>
				<span
					className={cn(
						"rounded-full bg-white/90 px-2 py-0.5 font-medium text-[#5B6478] text-[10.5px] uppercase tracking-[0.08em] backdrop-blur",
						lifted,
					)}
				>
					{label}
				</span>
			</div>
			{children}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/*                                 New blocks                                 */
/* -------------------------------------------------------------------------- */

const progressPoints = [
	18, 22, 20, 27, 25, 31, 29, 36, 34, 41, 39, 47, 45, 52, 58, 55, 63, 68,
];

function ProgressCard() {
	const width = 112;
	const height = 40;
	const max = Math.max(...progressPoints);
	const min = Math.min(...progressPoints);
	const step = width / (progressPoints.length - 1);
	const line = progressPoints
		.map((value, index) => {
			const x = index * step;
			const y = height - ((value - min) / (max - min)) * (height - 4) - 2;
			return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
		})
		.join(" ");

	return (
		<div className={cn("w-[236px] rounded-2xl bg-white p-3", lifted)}>
			<div className="flex items-center justify-between">
				<p className="font-medium text-[#5B6478] text-[11px]">Speaking level</p>
				<span className="flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-px font-medium text-[10px] text-blue-700">
					B1
					<span className="text-blue-400">→</span>
					B2
				</span>
			</div>
			<div className="mt-1.5 flex items-end justify-between gap-2">
				<div>
					<p className="font-semibold text-[#172033] text-[22px] tabular-nums leading-none tracking-[-0.02em]">
						68
					</p>
					<p className="mt-1 flex items-center gap-0.5 whitespace-nowrap font-medium text-[11px] text-emerald-600">
						<TrendingUp className="size-3" />
						+38% this month
					</p>
				</div>
				<svg
					viewBox={`0 0 ${width} ${height}`}
					width={width}
					height={height}
					aria-hidden="true"
					className="overflow-visible"
				>
					<defs>
						<linearGradient id="hero-progress-fill" x1="0" x2="0" y1="0" y2="1">
							<stop offset="0%" stopColor="#28A4FE" stopOpacity="0.28" />
							<stop offset="100%" stopColor="#28A4FE" stopOpacity="0" />
						</linearGradient>
					</defs>
					<path
						d={`${line} L${width} ${height} L0 ${height} Z`}
						fill="url(#hero-progress-fill)"
					/>
					<motion.path
						d={line}
						fill="none"
						stroke="#1D92FB"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						initial={{ pathLength: 0 }}
						animate={{ pathLength: 1 }}
						transition={{ duration: 1.4, delay: 0.9, ease: EASE }}
					/>
					<circle
						cx={width}
						cy={2}
						r="3"
						fill="#1D92FB"
						stroke="white"
						strokeWidth="1.5"
					/>
				</svg>
			</div>
		</div>
	);
}

function StreakChip() {
	return (
		<div
			className={cn(
				"flex items-center gap-2 rounded-2xl bg-white py-1.5 pr-3 pl-1.5",
				lifted,
			)}
		>
			<Object3D name="flame" size={34} delay={0.6} />
			<span className="leading-tight">
				<span className="block font-semibold text-[#172033] text-[13px] tabular-nums">
					12 days
				</span>
				<span className="block text-[#5B6478] text-[11px]">Streak</span>
			</span>
			<span className="ml-1 flex gap-[3px]">
				{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: static weekdays
						key={index}
						className={cn(
							"flex size-4 items-center justify-center rounded-full font-semibold text-[8px]",
							index < 5
								? "bg-linear-to-t from-orange-500 to-amber-400 text-white"
								: "bg-[#F1F3F6] text-[#9AA2B1]",
						)}
					>
						{index < 5 ? <Check className="size-2.5" strokeWidth={4} /> : day}
					</span>
				))}
			</span>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/*                                    Phone                                   */
/* -------------------------------------------------------------------------- */

function GlassBubble({
	children,
	side,
	className,
}: {
	children: ReactNode;
	side: "tutor" | "you";
	className?: string;
}) {
	return (
		<p
			className={cn(
				"w-fit max-w-[88%] rounded-[16px] px-2.5 py-1.5 text-[11.5px] leading-snug",
				side === "tutor"
					? "rounded-bl-md bg-white/85 text-[#172033] backdrop-blur-md"
					: "ml-auto rounded-br-md bg-[#007AFF] text-white",
				className,
			)}
		>
			{children}
		</p>
	);
}

function CallScreen() {
	const fixed = useRevealAfter(2600);

	return (
		<div className="absolute inset-0 overflow-hidden bg-[#0B1220]">
			<img
				src={tutorImage("emma")}
				alt=""
				width={675}
				height={900}
				decoding="async"
				className="absolute inset-0 size-full object-cover object-[50%_6%]"
			/>
			<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.38)_0%,rgba(0,0,0,0)_18%,rgba(0,0,0,0)_28%,rgba(7,12,24,0.8)_52%,rgba(7,12,24,0.92)_100%)]" />

			{/* Status bar — the Dynamic Island comes from the frame image. */}
			<div className="absolute inset-x-0 top-0 flex h-[7%] items-center justify-between px-[9%] pt-[2.5%] text-white">
				<span className="font-semibold text-[12px] tabular-nums">9:41</span>
				<span className="flex items-center gap-1">
					<Signal className="size-3" strokeWidth={2.5} />
					<Wifi className="size-3" strokeWidth={2.5} />
					<BatteryFull className="size-4" strokeWidth={2} />
				</span>
			</div>

			{/* Call header */}
			<div className="absolute inset-x-0 top-[9%] flex items-center justify-between px-[6%] text-white">
				<span className="flex size-7 items-center justify-center rounded-full bg-white/20 backdrop-blur-md">
					<ChevronLeft className="size-4" />
				</span>
				<span className="flex items-center gap-1.5 rounded-full bg-black/30 py-1 pr-2.5 pl-2 font-medium text-[10.5px] backdrop-blur-md">
					<span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
					Live · <CallTimer start={134} />
				</span>
			</div>

			{/* Captions */}
			<div className="absolute inset-x-[6%] top-[37%] flex flex-col gap-1.5">
				<div className="mb-0.5 flex items-center gap-2 text-white">
					<span className="leading-tight">
						<span className="block font-semibold text-[14px]">Emma</span>
						<span className="block text-[10.5px] text-white/70">
							Small talk · B1
						</span>
					</span>
					<span className="ml-auto flex size-7 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/25 backdrop-blur-md">
						<LiveBars count={4} className="h-3" />
					</span>
				</div>
				<GlassBubble side="tutor">
					How was your weekend? Did you do anything fun?
				</GlassBubble>
				<GlassBubble side="you">
					Yes! I <Mistake>visit</Mistake> my sister in London.
				</GlassBubble>
				<div className="min-h-[46px]">
					<AnimatePresence initial={false}>
						{fixed && (
							<motion.div
								initial={{ opacity: 0, y: 6, scale: 0.96 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								transition={{ duration: 0.35, ease: EASE }}
								className="w-fit rounded-xl bg-white px-2.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.25)]"
							>
								<p className="flex items-center gap-1.5 text-[#172033] text-[11.5px] leading-snug">
									<span className="flex size-3.5 items-center justify-center rounded-full bg-emerald-500 text-white">
										<Check className="size-2.5" strokeWidth={3.5} />
									</span>
									I{" "}
									<span className="font-semibold text-[#0062CC]">visited</span>{" "}
									my sister
								</p>
								<p className="mt-0.5 text-[#5B6478] text-[10px]">
									Past simple for finished actions.
								</p>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</div>

			{/* Controls */}
			<div className="absolute inset-x-0 bottom-[6%] flex items-center justify-center gap-4 text-white">
				<span className="flex size-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
					<MicOff className="size-4" />
				</span>
				<span className="flex size-12 items-center justify-center rounded-full bg-[#FF3B30]">
					<PhoneOff className="size-5" />
				</span>
				<span className="flex size-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
					<Captions className="size-4" />
				</span>
			</div>
		</div>
	);
}

/**
 * iPhone 17 Pro frame with live content behind its transparent screen.
 * Screen insets and corner radius are measured from the 1350×2760 frame PNG.
 */
function Phone({ className }: { className?: string }) {
	return (
		<div className={cn("relative aspect-[1350/2760]", className)}>
			<div
				className="absolute overflow-hidden rounded-[15.7%/7.2%]"
				style={{ left: "5.2%", right: "5.2%", top: "2.4%", bottom: "2.4%" }}
			>
				<CallScreen />
			</div>
			<img
				src="/iphone-17-pro-silver.png"
				alt=""
				width={1350}
				height={2760}
				decoding="async"
				fetchPriority="high"
				draggable={false}
				className="pointer-events-none relative size-full select-none drop-shadow-[0_24px_32px_rgba(23,32,51,0.14)]"
			/>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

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
			className={cn("absolute scale-[0.86] max-xl:scale-[0.72]", className)}
			initial={
				reduceMotion
					? false
					: { opacity: 0, transform: "translate3d(0, 18px, 0)" }
			}
			animate={{ opacity: 1, transform: "translate3d(0, 0px, 0)" }}
			transition={{ delay: 0.45 + index * 0.08, duration: 0.7, ease: EASE }}
		>
			<div style={{ transform: `rotate(${rotate}deg)` }}>{children}</div>
		</motion.div>
	);
}

/** Dashed orbit that ties the floating blocks to the phone. */
function Orbit() {
	const reduceMotion = useReducedMotion();
	const paths = [
		"M500 40 C 330 10, 250 110, 300 250 S 360 470, 200 580",
		"M700 40 C 870 10, 950 110, 900 250 S 840 470, 1000 580",
	];
	return (
		<svg
			viewBox="0 0 1200 600"
			preserveAspectRatio="none"
			aria-hidden="true"
			className="absolute inset-0 size-full overflow-visible"
		>
			{paths.map((d) => (
				<motion.path
					key={d}
					d={d}
					fill="none"
					stroke="#28A4FE"
					strokeOpacity="0.35"
					strokeWidth="1.5"
					strokeDasharray="5 7"
					strokeLinecap="round"
					vectorEffect="non-scaling-stroke"
					initial={{ strokeDashoffset: 0 }}
					animate={reduceMotion ? undefined : { strokeDashoffset: -120 }}
					transition={{
						duration: 6,
						repeat: Number.POSITIVE_INFINITY,
						ease: "linear",
					}}
				/>
			))}
		</svg>
	);
}

export default function HeroPhone() {
	const { t } = useTranslation("home");
	const reduceMotion = useReducedMotion();

	return (
		<section className="relative pt-6 md:pt-10">
			{/* Stage: phone in the middle, product blocks orbiting around it. */}
			<div className="relative mx-auto h-[420px] sm:h-[500px] lg:h-[580px]">
				<div
					aria-hidden="true"
					className="-translate-x-1/2 pointer-events-none absolute top-0 left-1/2 hidden h-[600px] w-[min(1200px,calc(100vw-2rem))] select-none lg:block"
				>
					<Orbit />

					{/* Left: far column + inner column */}
					<Floating
						index={0}
						rotate={-3}
						className="top-0 left-6 origin-top-left"
					>
						<Category icon="speech-bubbles" label="Conversation">
							<CafeThread />
						</Category>
					</Floating>
					<Floating
						index={1}
						rotate={2}
						className="top-[150px] right-[calc(50%+150px)] origin-top-right"
					>
						<Category icon="book" label="Vocabulary" delay={0.8}>
							<WordCard />
						</Category>
					</Floating>
					<Floating
						index={2}
						rotate={-2}
						className="top-[300px] left-4 origin-top-left"
					>
						<Category icon="pencil" label="Grammar" delay={1.6}>
							<GrammarCard />
						</Category>
					</Floating>

					{/* Right: inner column + far column */}
					<Floating
						index={3}
						rotate={-2}
						className="top-6 left-[calc(50%+175px)] origin-top-left"
					>
						<StreakChip />
					</Floating>
					<Floating
						index={4}
						rotate={3}
						className="top-12 right-4 origin-top-right"
					>
						<Category
							icon="microphone"
							label="Pronunciation"
							corner="top-right"
							delay={0.4}
						>
							<PronunciationCard />
						</Category>
					</Floating>
					<Floating
						index={5}
						rotate={-2}
						className="top-[215px] left-[calc(50%+185px)] origin-top-left"
					>
						<Category icon="graduation-cap" label="Lessons" delay={1.2}>
							<LessonCard />
						</Category>
					</Floating>
					<Floating
						index={6}
						rotate={2.5}
						className="top-[345px] right-6 origin-top-right"
					>
						<Category
							icon="chart"
							label="Progress"
							corner="top-right"
							delay={2}
						>
							<ProgressCard />
						</Category>
					</Floating>
				</div>

				{/* Small screens: just the 3D objects orbiting the phone. */}
				<div
					aria-hidden="true"
					className="-translate-x-1/2 pointer-events-none absolute top-0 left-1/2 h-full w-[380px] select-none sm:w-[460px] lg:hidden"
				>
					<Object3D
						name="speech-bubbles"
						size={52}
						rotate={-12}
						className="absolute top-16 left-0"
					/>
					<Object3D
						name="book"
						size={44}
						rotate={-8}
						delay={1.2}
						className="absolute top-60 left-3"
					/>
					<Object3D
						name="microphone"
						size={50}
						rotate={12}
						delay={0.6}
						className="absolute top-24 right-0"
					/>
					<Object3D
						name="chart"
						size={44}
						rotate={8}
						delay={1.8}
						className="absolute top-64 right-2"
					/>
				</div>

				<motion.div
					aria-hidden="true"
					className="-translate-x-1/2 absolute top-0 left-1/2 z-10 px-12 [mask-image:linear-gradient(180deg,#000_62%,transparent_96%)]"
					initial={reduceMotion ? false : { opacity: 0, y: 40 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.9, ease: EASE }}
				>
					<Phone className="w-[230px] sm:w-[270px] lg:w-[300px]" />
				</motion.div>
			</div>

			{/* Copy overlaps the fading bottom of the phone. */}
			<motion.div
				className="lg:-mt-10 relative z-20 mx-auto flex w-full flex-col items-center pb-6 text-center"
				initial={reduceMotion ? false : { opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
			>
				<div
					aria-hidden="true"
					className="-top-24 -translate-x-1/2 pointer-events-none absolute left-1/2 h-[calc(100%+6rem)] w-[min(900px,100%)] bg-[radial-gradient(ellipse_at_50%_45%,var(--background)_45%,transparent_72%)]"
				/>
				<h1 className="relative pb-2 font-geist-serif text-[#16152a] text-[clamp(2.25rem,min(4.6vw,7svh),3.75rem)] leading-[1.15] tracking-[-0.05em] dark:text-white">
					<Trans components={{ br: <br className="hidden sm:inline" /> }}>
						{t("hero.title")}
					</Trans>
				</h1>

				<p className="relative mx-auto mt-3 max-w-xl text-muted-foreground leading-relaxed md:text-lg">
					{t("hero.subtitle")}
				</p>

				<div className="relative mt-7 flex items-center justify-center gap-2.5">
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
				<p className="relative mt-4 text-[13px] text-muted-foreground">
					{t("hero.noCard")}
				</p>
			</motion.div>
		</section>
	);
}
