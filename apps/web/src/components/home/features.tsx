import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import {
	ArrowUpRightIcon,
	Bookmark,
	BookOpenText,
	Check,
	ChevronDown,
	Drama,
	Languages,
	Layers,
	Mic,
	PhoneCall,
	PhoneOff,
	Sparkles,
	SpellCheck2,
	Video,
	Volume2,
	X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const lifted =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]";

const cardTitle =
	"whitespace-pre-line text-balance font-semibold text-[1.75rem] leading-[1.08] tracking-[-0.03em] md:text-[2rem]";

const TUTORS = [
	{
		id: "jack",
		name: "Jack",
		tagline: "Casual everyday chat",
		rotate: -7,
		offset: 22,
	},
	{
		id: "emma",
		name: "Emma",
		tagline: "Warm and encouraging",
		rotate: -2,
		offset: 0,
	},
	{
		id: "priya",
		name: "Priya",
		tagline: "Patient and clear",
		rotate: 3,
		offset: 6,
	},
	{
		id: "leo",
		name: "Leo",
		tagline: "Work and interview coach",
		rotate: 8,
		offset: 26,
	},
] as const;

const SELECTED_TUTOR = "emma";

const SCENARIO_ROWS = [
	[
		"☕ Ordering coffee",
		"💼 Job interview",
		"🏨 Hotel check-in",
		"🩺 Doctor's visit",
		"🛫 At the airport",
	],
	[
		"🤝 Small talk at work",
		"💸 Asking for a raise",
		"🏠 Renting a flat",
		"🍝 Dinner with friends",
		"📞 Calling customer support",
	],
	[
		"🎤 Giving a presentation",
		"🛍️ Returning an item",
		"🗺️ Asking for directions",
		"🧑‍💻 Daily stand-up",
		"🎉 Meeting new people",
	],
] as const;

function tutorImage(id: string) {
	return `/images/home/tutor-${id}.jpg`;
}

function FadeUp({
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
			className={className}
			initial={reduceMotion ? false : { opacity: 0, y: 14 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.5 }}
			transition={{ delay, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
		>
			{children}
		</motion.div>
	);
}

function LiveBars({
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
					animate={reduceMotion ? undefined : { scaleY: [0.35, 1, 0.5, 0.85] }}
					transition={{
						duration: 1 + index * 0.17,
						repeat: Number.POSITIVE_INFINITY,
						repeatType: "mirror",
						ease: "easeInOut",
					}}
				/>
			))}
		</span>
	);
}

function StatusBar({ dark = false }: { dark?: boolean }) {
	const tone = dark ? "bg-white" : "bg-[#0B0F17]";
	return (
		<div
			className={cn(
				"relative z-20 flex h-10 items-center justify-between px-6 pt-1 font-semibold text-[12px]",
				dark ? "text-white" : "text-[#0B0F17]",
			)}
		>
			<span>9:41</span>
			<span className="flex items-center gap-1.5">
				<span className="flex items-end gap-[1.5px]">
					{[4, 6, 8, 10].map((height) => (
						<span
							key={height}
							className={cn("w-[3px] rounded-[1px]", tone)}
							style={{ height }}
						/>
					))}
				</span>
				<span
					className={cn(
						"relative h-[10px] w-[21px] rounded-[3px] border p-[1.5px]",
						dark ? "border-white/60" : "border-[#0B0F17]/50",
					)}
				>
					<span className={cn("block h-full w-[75%] rounded-[1.5px]", tone)} />
				</span>
			</span>
		</div>
	);
}

/**
 * iPhone 17 Pro frame with live content behind its transparent screen.
 * Screen insets and corner radius are measured from the 1350×2760 frame PNG.
 */
function Phone({
	children,
	className,
	dark = false,
}: {
	children: ReactNode;
	className?: string;
	dark?: boolean;
}) {
	return (
		<div
			className={cn("relative isolate aspect-[1350/2760] shrink-0", className)}
		>
			<div
				className={cn(
					"absolute z-0 overflow-hidden rounded-[15.7%/7.2%] shadow-[0_24px_48px_-12px_rgba(23,32,51,0.22)]",
					dark ? "bg-black" : "bg-white",
				)}
				style={{ left: "5.2%", right: "5.2%", top: "2.4%", bottom: "2.4%" }}
			>
				{children}
			</div>
			<img
				src="/iphone-17-pro-silver.png"
				alt=""
				width={1350}
				height={2760}
				loading="lazy"
				decoding="async"
				draggable={false}
				className="pointer-events-none relative z-10 size-full select-none"
			/>
		</div>
	);
}

function Mistake({ children }: { children: ReactNode }) {
	return (
		<span className="underline decoration-[#F43F5E] decoration-wavy underline-offset-[3px]">
			{children}
		</span>
	);
}

// ---------------------------------------------------------------------------
// Practice freely: a learner mid-sentence, with live captions
// ---------------------------------------------------------------------------

function PracticeFreelyCard({ title }: { title: string }) {
	return (
		<article className="relative h-[480px] overflow-hidden rounded-[28px] bg-[#1C1B22] md:h-[580px] lg:col-span-5">
			<img
				src="/images/home/practice.jpg"
				alt=""
				width={675}
				height={900}
				loading="lazy"
				decoding="async"
				className="absolute inset-0 size-full object-cover object-[50%_30%]"
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,15,23,0.6)_0%,rgba(11,15,23,0)_34%,rgba(11,15,23,0)_52%,rgba(11,15,23,0.75)_100%)]"
			/>
			<h3 className={cn(cardTitle, "relative max-w-[14ch] p-7 text-white")}>
				{title}
			</h3>
			<div
				aria-hidden="true"
				className="absolute inset-x-5 bottom-5 flex select-none flex-col items-start gap-2 md:inset-x-7 md:bottom-7"
			>
				<FadeUp className="flex items-center gap-2 rounded-full bg-black/35 py-1.5 pr-3 pl-2 text-[12px] text-white backdrop-blur-md">
					<span className="flex size-5 items-center justify-center rounded-full bg-[#28A4FE]">
						<Mic className="size-3" />
					</span>
					Listening
					<LiveBars className="h-3" />
				</FadeUp>
				<FadeUp
					delay={0.15}
					className="max-w-[92%] rounded-[20px] rounded-bl-md bg-white/15 px-4 py-2.5 text-[15px] text-white leading-snug ring-1 ring-white/25 backdrop-blur-md"
				>
					Could I book a table for two at eight, please?
				</FadeUp>
				<FadeUp
					delay={0.35}
					className="flex items-center gap-1.5 rounded-full bg-white py-1 pr-3 pl-1 font-medium text-[#172033] text-[12px]"
				>
					<span className="flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white">
						<Check className="size-3" strokeWidth={3} />
					</span>
					Sounds natural
				</FadeUp>
			</div>
		</article>
	);
}

// ---------------------------------------------------------------------------
// Pronunciation: read a sentence aloud, get a score for every word
// ---------------------------------------------------------------------------

const PRONUNCIATION_SCORES = [
	{ label: "Accuracy", value: 78, tone: "bg-emerald-500" },
	{ label: "Fluency", value: 82, tone: "bg-emerald-500" },
	{ label: "Completeness", value: 91, tone: "bg-emerald-500" },
	{ label: "Rhythm", value: 69, tone: "bg-amber-400" },
] as const;

function PronunciationCard({
	title,
	description,
}: {
	title: string;
	description: string;
}) {
	return (
		<article className="relative h-[640px] overflow-hidden rounded-[28px] bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)] md:h-[580px] lg:col-span-7">
			<div className="relative z-10 max-w-[22rem] p-7 md:max-w-[calc(100%-300px)]">
				<h3 className={cn(cardTitle, "text-[#172033]")}>{title}</h3>
				<p className="mt-3 text-[#5B6478] text-[15px] leading-[1.55]">
					{description}
				</p>
			</div>

			<div aria-hidden="true" className="select-none">
				<Phone className="-translate-x-1/2 md:-translate-x-0 absolute top-[250px] left-1/2 w-[268px] md:top-10 md:right-6 md:left-auto">
					<StatusBar />
					<div className="flex items-center justify-between px-5 pt-2">
						<X className="size-4 text-[#5B6478]" />
						<span className="font-semibold text-[#172033] text-[13px]">
							Read aloud
						</span>
						<span className="text-[#5B6478] text-[11px] tabular-nums">3/8</span>
					</div>
					<div className="mt-3 flex gap-1 px-5">
						{[0, 1, 2, 3, 4, 5, 6, 7].map((step) => (
							<span
								key={step}
								className={cn(
									"h-1 flex-1 rounded-full",
									step < 3 ? "bg-[#28A4FE]" : "bg-[#EEF1F5]",
								)}
							/>
						))}
					</div>
					<div className="px-5 pt-7">
						<p className="font-semibold text-[22px] leading-[1.2] tracking-[-0.01em]">
							<span className="text-emerald-600">I worked there for six </span>
							<span className="text-amber-500">months</span>
						</p>
						<p className="mt-2 text-[#5B6478] text-[13px]">
							Trabajé allí durante seis meses
						</p>
						<div className="mt-3 flex gap-1.5">
							<span className="flex size-8 items-center justify-center rounded-full bg-[#F5F7FA] text-[#172033]">
								<Volume2 className="size-4" />
							</span>
							<span className="flex size-8 items-center justify-center rounded-full bg-[#F5F7FA] text-[#172033]">
								<Bookmark className="size-4" />
							</span>
						</div>
					</div>
					<div className="mt-8 flex flex-col items-center gap-3">
						<span className="relative flex size-16 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white shadow-[0_10px_24px_-8px_rgba(29,146,251,0.7)]">
							<span className="absolute inset-0 animate-ping rounded-full bg-[#28A4FE]/30 [animation-duration:2s]" />
							<Mic className="relative size-6" />
						</span>
						<span className="text-[#5B6478] text-[11px]">Tap to try again</span>
					</div>
				</Phone>

				<FadeUp
					delay={0.15}
					className={cn(
						"absolute right-4 bottom-5 left-4 z-10 rounded-3xl bg-white p-4 md:right-auto md:bottom-7 md:left-7 md:w-[292px]",
						lifted,
					)}
				>
					<p className="font-semibold text-[#172033] text-[15px]">
						Pronunciation
					</p>
					<div className="relative mt-5 mb-4 h-2.5 rounded-full bg-[linear-gradient(90deg,#F43F5E_0%,#F59E0B_42%,#84CC16_70%,#16A34A_100%)]">
						<span className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-[82%] flex size-10 items-center justify-center rounded-full bg-white font-semibold text-[#172033] text-[14px] shadow-[0_4px_12px_rgba(23,32,51,0.15)] ring-[3px] ring-emerald-500">
							82
						</span>
					</div>
					<div className="hidden grid-cols-2 gap-x-4 gap-y-3 md:grid">
						{PRONUNCIATION_SCORES.map((score) => (
							<div key={score.label}>
								<p className="text-[#5B6478] text-[11px]">{score.label}</p>
								<p className="font-semibold text-[#172033] text-[15px] tabular-nums">
									{score.value}
								</p>
								<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EEF1F5]">
									<div
										className={cn("h-full rounded-full", score.tone)}
										style={{ width: `${score.value}%` }}
									/>
								</div>
							</div>
						))}
					</div>
					<div className="-mx-4 mt-4 flex items-center gap-2.5 border-[rgba(23,32,51,0.08)] border-t px-4 pt-3">
						<img
							src={tutorImage("priya")}
							alt=""
							width={32}
							height={32}
							loading="lazy"
							className="size-8 shrink-0 rounded-full object-cover object-top"
						/>
						<p className="text-[#172033] text-[12.5px] leading-snug">
							Hold the “th” in <b>months</b> a little longer.
						</p>
					</div>
				</FadeUp>
			</div>
		</article>
	);
}

// ---------------------------------------------------------------------------
// All skills: a video chat with Emma and a voice call with Priya
// ---------------------------------------------------------------------------

function SkillsCard({
	title,
	description,
	chips,
}: {
	title: string;
	description: string;
	chips: { label: string; icon: typeof Mic }[];
}) {
	return (
		<article className="relative h-[760px] overflow-hidden rounded-[28px] bg-white ring-1 ring-[rgba(23,32,51,0.08)] md:h-[740px] lg:col-span-12 lg:h-[560px]">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_70%_at_80%_100%,rgba(40,164,254,0.14)_0%,rgba(40,164,254,0)_100%)]"
			/>
			<div className="relative z-10 flex flex-col p-7 md:p-10 lg:h-full lg:max-w-[400px] xl:max-w-[440px]">
				<h3
					className={cn(
						cardTitle,
						"text-[#172033] md:text-[2.25rem] lg:text-[2.5rem]",
					)}
				>
					{title}
				</h3>
				<div className="lg:mt-auto">
					<p className="mt-4 text-[#5B6478] text-[15px] leading-[1.6] md:text-base">
						{description}
					</p>
					<ul className="mt-5 flex flex-wrap gap-2">
						{chips.map((chip) => (
							<li
								key={chip.label}
								className="flex items-center gap-1.5 rounded-full bg-[#F5F7FA] px-3 py-1.5 font-medium text-[#172033] text-[13px] ring-1 ring-[rgba(23,32,51,0.06)]"
							>
								<chip.icon className="size-3.5 text-[#1D92FB]" />
								{chip.label}
							</li>
						))}
					</ul>
				</div>
			</div>

			<div
				aria-hidden="true"
				className="-translate-x-1/2 lg:-translate-x-0 absolute top-[380px] left-1/2 flex select-none gap-6 md:top-[350px] lg:top-12 lg:right-12 lg:left-auto"
			>
				<Phone className="w-[268px]">
					<StatusBar />
					<div className="flex items-center justify-between px-4 pt-1 pb-2.5">
						<X className="size-4 text-[#5B6478]" />
						<span className="flex items-center gap-0.5 font-semibold text-[#172033] text-[13px]">
							Emma
							<ChevronDown className="size-3.5 text-[#5B6478]" />
						</span>
						<span className="w-4" />
					</div>
					<div className="relative mx-3 h-[170px] overflow-hidden rounded-[20px] bg-[#C5E0FF]">
						<img
							src={tutorImage("emma")}
							alt=""
							width={675}
							height={900}
							loading="lazy"
							decoding="async"
							className="size-full object-cover object-[50%_18%]"
						/>
						<span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 font-medium text-[10px] text-white backdrop-blur">
							<span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
							Live
						</span>
						<span className="absolute right-2.5 bottom-2.5 flex gap-1.5">
							<span className="flex size-7 items-center justify-center rounded-full bg-white/80 text-[#172033] backdrop-blur">
								<Volume2 className="size-3.5" />
							</span>
							<span className="flex size-7 items-center justify-center rounded-full bg-white/80 text-[#172033] backdrop-blur">
								<Video className="size-3.5" />
							</span>
						</span>
					</div>
					<div className="flex flex-col gap-2 px-3 pt-3">
						<div className="max-w-[88%] rounded-[18px] rounded-tl-md bg-[#F2F4F7] px-3 py-2">
							<p className="text-[#172033] text-[12.5px] leading-snug">
								Hi! I'm Emma, your English tutor. What would you like to
								practice today?
							</p>
							<span className="mt-1.5 flex gap-2 text-[#5B6478]">
								<Volume2 className="size-3.5" />
								<Languages className="size-3.5" />
							</span>
						</div>
						<p className="ml-auto max-w-[80%] rounded-[18px] rounded-br-md bg-[#007AFF] px-3 py-2 text-[12.5px] text-white leading-snug">
							Small talk for work, please!
						</p>
						<div className="max-w-[88%] rounded-[18px] rounded-tl-md bg-[#F2F4F7] px-3 py-2">
							<p className="text-[#172033] text-[12.5px] leading-snug">
								Great choice. Imagine we just met at the coffee machine…
							</p>
						</div>
					</div>
				</Phone>

				<Phone dark className="mt-14 hidden w-[268px] md:block">
					<img
						src={tutorImage("priya")}
						alt=""
						width={675}
						height={900}
						loading="lazy"
						decoding="async"
						className="absolute inset-0 size-full object-cover object-[50%_20%]"
					/>
					<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0)_22%,rgba(0,0,0,0)_45%,rgba(0,0,0,0.82)_100%)]" />
					<StatusBar dark />
					<div className="relative z-10 mt-2 text-center text-white">
						<p className="font-semibold text-[15px]">Priya</p>
						<p className="text-[11px] text-white/75 tabular-nums">02:14</p>
					</div>
					<div className="absolute inset-x-0 bottom-24 z-10 flex flex-col items-center px-5 text-center text-white">
						<p className="font-medium text-[15px] leading-snug">
							Take your time. Tell me about your weekend.
						</p>
						<p className="mt-4 font-semibold text-[10px] text-white/60 tracking-[0.2em]">
							LISTENING
						</p>
						<div className="mt-3 flex items-center gap-4">
							<span className="flex size-12 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-md">
								<LiveBars className="h-4" />
							</span>
							<span className="flex size-12 items-center justify-center rounded-full bg-[#FF3B30]">
								<PhoneOff className="size-5" />
							</span>
						</div>
					</div>
				</Phone>
			</div>
		</article>
	);
}

// ---------------------------------------------------------------------------
// Tutors: four personalities to choose from
// ---------------------------------------------------------------------------

function TutorsCard({
	title,
	description,
}: {
	title: string;
	description: string;
}) {
	return (
		<article className="relative h-[480px] overflow-hidden rounded-[28px] bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)] lg:col-span-7">
			<div className="relative z-10 p-7">
				<h3 className={cn(cardTitle, "max-w-[18ch] text-[#172033]")}>
					{title}
				</h3>
				<p className="mt-3 text-[#5B6478] text-[15px] leading-[1.55]">
					{description}
				</p>
			</div>
			<div
				aria-hidden="true"
				className="absolute inset-x-0 bottom-8 flex select-none justify-center px-4"
			>
				{TUTORS.map((tutor, index) => {
					const selected = tutor.id === SELECTED_TUTOR;
					return (
						<div
							key={tutor.id}
							className={cn(
								"-mx-2 md:-mx-1 hover:-translate-y-2 w-[112px] shrink-0 transition-transform duration-300 ease-out sm:w-[136px] md:w-[140px] xl:w-[150px]",
								selected ? "z-20" : "z-10",
								index === TUTORS.length - 1 && "hidden sm:block",
							)}
							style={{ rotate: `${tutor.rotate}deg`, marginTop: tutor.offset }}
						>
							<div
								className={cn(
									"relative rounded-[24px] bg-white p-1.5",
									lifted,
									selected && "ring-2 ring-[#28A4FE]",
								)}
							>
								<img
									src={tutorImage(tutor.id)}
									alt=""
									width={675}
									height={900}
									loading="lazy"
									decoding="async"
									className="aspect-[4/5] w-full rounded-[18px] object-cover object-top"
								/>
								{selected ? (
									<span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white shadow">
										<Check className="size-3.5" strokeWidth={3} />
									</span>
								) : null}
								<div className="px-1.5 pt-2 pb-1">
									<p className="font-semibold text-[#172033] text-[13px]">
										{tutor.name}
									</p>
									<p className="truncate text-[#5B6478] text-[11px]">
										{tutor.tagline}
									</p>
								</div>
							</div>
						</div>
					);
				})}
			</div>
		</article>
	);
}

// ---------------------------------------------------------------------------
// Mistakes: a correction with a better version and the reason
// ---------------------------------------------------------------------------

function MistakesCard({ title }: { title: string }) {
	return (
		<article className="relative h-[480px] overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_0%_0%,#5BBEFF_0%,#1D92FB_45%,#0A64D6_100%)] lg:col-span-5">
			<h3
				className={cn(cardTitle, "relative z-10 max-w-[14ch] p-7 text-white")}
			>
				{title}
			</h3>
			<div
				aria-hidden="true"
				className="-bottom-6 absolute inset-x-5 top-[132px] select-none rounded-t-[28px] bg-[#0B4FA8]/35 p-4 pt-3 ring-1 ring-white/20 backdrop-blur-sm md:inset-x-7"
			>
				<span className="mx-auto block h-1 w-10 rounded-full bg-white/35" />
				<p
					className={cn(
						"mt-4 ml-auto w-[90%] rotate-[-1.5deg] rounded-[18px] rounded-br-md bg-white px-3.5 py-2.5 text-[#172033] text-[13.5px] leading-snug",
						lifted,
					)}
				>
					I hope so! Sometimes I feel <Mistake>nervus</Mistake> when speaking,
					so I want to practice more.
				</p>
				<FadeUp delay={0.1} className="mt-5">
					<p className="flex items-center gap-2 font-semibold text-[16px] text-white">
						<span className="flex size-5 items-center justify-center rounded-full bg-emerald-400 text-[#0B3B1F]">
							<Check className="size-3" strokeWidth={3} />
						</span>
						Better to say
					</p>
					<p className="mt-1 pl-7 text-[13.5px] text-white/85 leading-snug">
						I hope so! Sometimes I feel{" "}
						<span className="font-semibold text-white">nervous</span> when
						speaking, so I want to practice more.
					</p>
				</FadeUp>
				<FadeUp delay={0.3} className="mt-4">
					<p className="flex items-center gap-2 font-semibold text-[16px] text-white">
						<span className="flex size-5 items-center justify-center rounded-full bg-amber-300 font-bold text-[#5A3A00] text-[12px]">
							?
						</span>
						Why
					</p>
					<p className="mt-1 pl-7 text-[13.5px] text-white/75 leading-snug">
						“Nervus” is a misspelling. The word you need is “nervous”.
					</p>
				</FadeUp>
			</div>
		</article>
	);
}

// ---------------------------------------------------------------------------
// Learning path: a course built for the learner's goal and level
// ---------------------------------------------------------------------------

function PathCard({ title }: { title: string }) {
	return (
		<article className="relative h-[440px] overflow-hidden rounded-[28px] bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)] lg:col-span-5">
			<div
				aria-hidden="true"
				className="absolute inset-x-5 top-6 select-none md:inset-x-7"
			>
				<div className="absolute inset-x-8 top-0 h-[180px] rounded-[26px] bg-[#DCE7F7]" />
				<div className="absolute inset-x-4 top-2.5 h-[180px] rounded-[26px] bg-[#C4D6F2]" />
				<div className="relative mt-6 overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#172033_0%,#1E3A8A_62%,#1D92FB_130%)] p-5 text-white shadow-[0_24px_48px_-20px_rgba(23,32,51,0.6)]">
					<div className="flex items-start justify-between gap-3">
						<div>
							<p className="font-semibold text-[10px] text-white/55 tracking-[0.18em]">
								COURSE
							</p>
							<p className="mt-1.5 font-semibold text-[22px] leading-tight tracking-[-0.01em]">
								Workplace English
							</p>
						</div>
						<span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[28px] ring-1 ring-white/15">
							💼
						</span>
					</div>
					<div className="mt-3 flex gap-1.5">
						<span className="rounded-md bg-white/10 px-2 py-0.5 font-medium text-[11px]">
							12 lessons
						</span>
						<span className="rounded-md bg-white/10 px-2 py-0.5 font-medium text-[11px]">
							B1
						</span>
					</div>
					<p className="mt-3 text-[13px] text-white/70 leading-snug">
						Meetings, emails, and small talk at work.
					</p>
					<div className="mt-4 flex items-center gap-3">
						<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
							<div className="h-full w-[42%] rounded-full bg-[#28A4FE]" />
						</div>
						<span className="text-[11px] text-white/70 tabular-nums">
							5 of 12
						</span>
					</div>
				</div>
			</div>
			<h3
				className={cn(
					cardTitle,
					"absolute right-7 bottom-7 left-7 max-w-[16ch] text-[#172033]",
				)}
			>
				{title}
			</h3>
		</article>
	);
}

// ---------------------------------------------------------------------------
// Scenarios: role-plays drifting past, for any situation
// ---------------------------------------------------------------------------

function MarqueeRow({
	items,
	reverse = false,
	duration,
}: {
	items: readonly string[];
	reverse?: boolean;
	duration: number;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<div className="flex overflow-hidden">
			<motion.div
				className="flex shrink-0"
				animate={
					reduceMotion
						? undefined
						: { x: reverse ? ["-50%", "0%"] : ["0%", "-50%"] }
				}
				transition={{
					duration,
					ease: "linear",
					repeat: Number.POSITIVE_INFINITY,
				}}
			>
				{[...items, ...items].map((item, index) => (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: the row is duplicated for a seamless loop
						key={index}
						className="mr-2.5 inline-flex items-center whitespace-nowrap rounded-2xl bg-white/[0.06] px-3.5 py-2.5 text-[14px] text-white/90 ring-1 ring-white/10"
					>
						{item}
					</span>
				))}
			</motion.div>
		</div>
	);
}

function ScenariosCard({ eyebrow, title }: { eyebrow: string; title: string }) {
	return (
		<article className="relative h-[440px] overflow-hidden rounded-[28px] bg-[#0E1524] lg:col-span-7">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_100%_0%,rgba(40,164,254,0.22)_0%,rgba(40,164,254,0)_100%)]"
			/>
			<p className="relative p-7 font-semibold text-[#5BBEFF] text-[11px] tracking-[0.2em]">
				{eyebrow.toUpperCase()}
			</p>
			<div
				aria-hidden="true"
				className="absolute inset-x-0 top-[76px] flex select-none flex-col gap-2.5 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]"
			>
				<MarqueeRow items={SCENARIO_ROWS[0]} duration={38} />
				<MarqueeRow items={SCENARIO_ROWS[1]} duration={46} reverse />
				<MarqueeRow items={SCENARIO_ROWS[2]} duration={42} />
				<div className="mt-1 flex justify-center gap-2.5">
					<span className="inline-flex items-center gap-1.5 rounded-2xl bg-linear-to-t from-[#1D92FB] to-[#28A4FE] px-3.5 py-2.5 font-medium text-[14px] text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)]">
						<Sparkles className="size-4" />
						Your own topic
					</span>
					<span className="inline-flex items-center gap-1.5 rounded-2xl bg-white/[0.06] px-3.5 py-2.5 text-[14px] text-white/90 ring-1 ring-white/10">
						<BookOpenText className="size-4" />
						Mini-class
					</span>
				</div>
			</div>
			<h3
				className={cn(
					cardTitle,
					"absolute right-7 bottom-7 left-7 max-w-[18ch] text-white",
				)}
			>
				{title}
			</h3>
		</article>
	);
}

export function Features() {
	const { t } = useTranslation("home");

	const skillChips = [
		{ label: t("features.cards.skills.chips.roleplays"), icon: Drama },
		{ label: t("features.cards.skills.chips.calls"), icon: PhoneCall },
		{ label: t("features.cards.skills.chips.pronunciation"), icon: Mic },
		{ label: t("features.cards.skills.chips.grammar"), icon: SpellCheck2 },
		{ label: t("features.cards.skills.chips.vocabulary"), icon: Layers },
		{ label: t("features.cards.skills.chips.miniClasses"), icon: BookOpenText },
	];

	return (
		<section className="relative mx-auto md:mt-24">
			<div className="mb-10 grid md:mb-14 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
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

			<div className="grid gap-4 lg:grid-cols-12">
				<PracticeFreelyCard title={t("features.cards.freely")} />
				<PronunciationCard
					title={t("features.cards.pronunciation.title")}
					description={t("features.cards.pronunciation.description")}
				/>
				<SkillsCard
					title={t("features.cards.skills.title")}
					description={t("features.cards.skills.description")}
					chips={skillChips}
				/>
				{/* <TutorsCard
					title={t("features.cards.tutors.title")}
					description={t("features.cards.tutors.description")}
				/>
				<MistakesCard title={t("features.cards.mistakes")} />
				<PathCard title={t("features.cards.path")} />
				<ScenariosCard
					eyebrow={t("features.cards.scenarios.eyebrow")}
					title={t("features.cards.scenarios.title")}
				/> */}
			</div>
		</section>
	);
}
