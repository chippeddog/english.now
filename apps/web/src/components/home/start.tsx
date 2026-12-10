import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Check, Flame, Mic, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

const glass =
	"bg-white/[0.07] ring-1 ring-white/[0.12] backdrop-blur-md shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)]";

function tutorImage(id: "emma" | "jack" | "priya" | "leo") {
	return `/images/home/tutor-${id}.jpg`;
}

function Drift({
	children,
	className,
	delay = 0,
	distance = 8,
	duration = 6,
}: {
	children: ReactNode;
	className?: string;
	delay?: number;
	distance?: number;
	duration?: number;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<motion.div
			className={cn("absolute", className)}
			initial={reduceMotion ? false : { opacity: 0, y: 12 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.3 }}
			transition={{ delay, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
		>
			<motion.div
				animate={reduceMotion ? undefined : { y: [0, -distance, 0] }}
				transition={{
					duration,
					delay,
					repeat: Number.POSITIVE_INFINITY,
					ease: "easeInOut",
				}}
			>
				{children}
			</motion.div>
		</motion.div>
	);
}

function LiveBars({
	className,
	count = 5,
}: {
	className?: string;
	count?: number;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<span className={cn("flex h-4 items-center gap-[3px]", className)}>
			{Array.from({ length: count }, (_, index) => (
				<motion.span
					// biome-ignore lint/suspicious/noArrayIndexKey: static decorative bars
					key={index}
					className="h-full w-[3px] rounded-full bg-white"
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

function MicOrb() {
	const reduceMotion = useReducedMotion();
	return (
		<span className="relative flex size-20 items-center justify-center">
			{reduceMotion
				? null
				: [0, 1, 2].map((ring) => (
						<motion.span
							key={ring}
							className="absolute inset-0 rounded-full border border-[#28A4FE]/60"
							initial={{ opacity: 0.7, scale: 1 }}
							animate={{ opacity: 0, scale: 2.4 }}
							transition={{
								duration: 3,
								delay: ring,
								repeat: Number.POSITIVE_INFINITY,
								ease: "easeOut",
							}}
						/>
					))}
			<span className="absolute inset-0 rounded-full bg-[#28A4FE]/30 blur-xl" />
			<span className="relative flex size-20 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#5BBEFF] text-white shadow-[inset_0_2px_6px_rgba(255,255,255,0.45),0_16px_40px_-10px_rgba(40,164,254,0.8)]">
				<Mic className="size-8" strokeWidth={1.8} />
			</span>
		</span>
	);
}

function FloatingScene() {
	return (
		<div aria-hidden="true" className="pointer-events-none select-none">
			<Drift className="top-12 left-10 hidden lg:block" delay={0.1}>
				<div className="flex items-end gap-2">
					<img
						src={tutorImage("emma")}
						alt=""
						width={44}
						height={44}
						loading="lazy"
						decoding="async"
						className="size-11 rounded-full object-cover object-[50%_18%] ring-2 ring-white/15"
					/>
					<p
						className={cn(
							"rounded-[18px] rounded-bl-md px-3.5 py-2 text-[13px] text-white",
							glass,
						)}
					>
						Hi! Ready for today's chat? 👋
					</p>
				</div>
			</Drift>

			<Drift
				className="top-16 right-12 hidden lg:block"
				delay={0.3}
				duration={7}
			>
				<div className={cn("w-[210px] rounded-2xl p-3 text-white", glass)}>
					<div className="flex items-center justify-between">
						<span className="rounded-md bg-white/10 px-1.5 py-0.5 font-medium text-[10.5px] text-white/70">
							expression
						</span>
						<span className="flex items-center gap-1 font-medium text-[10.5px] text-emerald-300">
							<Check className="size-3" strokeWidth={3} />
							Saved
						</span>
					</div>
					<p className="mt-2 font-semibold text-[15px]">look forward to</p>
					<p className="text-[11.5px] text-white/55">esperar con ganas</p>
				</div>
			</Drift>

			<Drift
				className="bottom-16 left-14 hidden lg:block"
				delay={0.5}
				duration={6.5}
			>
				<div
					className={cn(
						"flex items-center gap-2.5 rounded-2xl py-2.5 pr-4 pl-2.5 text-white",
						glass,
					)}
				>
					<span className="flex size-9 items-center justify-center rounded-xl bg-orange-500/15">
						<Flame className="size-5 fill-orange-400 text-orange-400" />
					</span>
					<span className="leading-tight">
						<span className="block font-semibold text-[14px]">12 days</span>
						<span className="block text-[11px] text-white/55">
							Speaking streak
						</span>
					</span>
				</div>
			</Drift>

			<Drift
				className="right-14 bottom-14 hidden lg:block"
				delay={0.7}
				duration={5.5}
			>
				<div className="flex flex-col items-end gap-2">
					<span className="flex items-center gap-2 rounded-[18px] rounded-br-md bg-[#007AFF] py-2 pr-3 pl-2 text-white shadow-[0_16px_30px_-12px_rgba(0,122,255,0.7)]">
						<span className="flex size-6 items-center justify-center rounded-full bg-white/20">
							<Play className="size-3 fill-white" />
						</span>
						<LiveBars count={12} className="h-4" />
						<span className="text-[11px] text-white/80">0:06</span>
					</span>
					<span
						className={cn(
							"flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-[12px] text-white",
							glass,
						)}
					>
						<span className="flex size-6 items-center justify-center rounded-full bg-emerald-400/20 font-semibold text-[10px] text-emerald-300">
							92
						</span>
						Clear “th”
					</span>
				</div>
			</Drift>

			<Drift
				className="top-[46%] left-[6%] hidden xl:block"
				delay={0.9}
				distance={12}
				duration={8}
			>
				<img
					src={tutorImage("leo")}
					alt=""
					width={40}
					height={40}
					loading="lazy"
					decoding="async"
					className="size-10 rounded-full object-cover object-[50%_15%] opacity-80 ring-2 ring-white/10"
				/>
			</Drift>

			<Drift
				className="top-[44%] right-[7%] hidden xl:block"
				delay={1.1}
				distance={10}
				duration={7.5}
			>
				<img
					src={tutorImage("priya")}
					alt=""
					width={36}
					height={36}
					loading="lazy"
					decoding="async"
					className="size-9 rounded-full object-cover object-top opacity-80 ring-2 ring-white/10"
				/>
			</Drift>
		</div>
	);
}

export function Start() {
	const { t } = useTranslation("home");
	const { t: tCommon } = useTranslation("common");
	const reduceMotion = useReducedMotion();

	return (
		<section className="mt-16 mb-10 md:mt-32 md:mb-16">
			<div className="relative isolate overflow-hidden rounded-[32px] bg-[#0B111D]">
				<div
					aria-hidden="true"
					className="-z-10 absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:radial-gradient(60%_70%_at_50%_50%,black,transparent)]"
				/>
				<motion.div
					aria-hidden="true"
					className="-z-10 -translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 size-[680px] rounded-full bg-[radial-gradient(circle,rgba(40,164,254,0.32)_0%,rgba(40,164,254,0)_65%)]"
					animate={
						reduceMotion
							? undefined
							: { scale: [1, 1.12, 1], opacity: [0.75, 1, 0.75] }
					}
					transition={{
						duration: 8,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
				/>
				<div
					aria-hidden="true"
					className="-z-10 absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(91,190,255,0.6),transparent)]"
				/>

				<FloatingScene />

				<div className="relative flex flex-col items-center justify-center px-6 py-16 text-center md:px-10 md:py-24">
					<h2 className="mt-6 max-w-[18ch] text-balance font-geist-serif font-normal text-[clamp(2.25rem,4.8vw,3.75rem)] text-white leading-[1.05] tracking-[-0.035em]">
						<Trans components={{ br: <br className="hidden sm:inline" /> }}>
							{t("start.title")}
						</Trans>
					</h2>

					<div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
						<Button
							size="lg"
							variant="gradientBlue"
							asChild
							className="rounded-[10px] px-5 focus-visible:ring-[#28A4FE]/50"
						>
							<Link to="/login">{tCommon("actions.getStarted")}</Link>
						</Button>
						<Button
							size="lg"
							variant="outline"
							asChild
							className="rounded-[10px] border-white/15 bg-white/[0.06] px-5 text-white shadow-none hover:bg-white/[0.12] hover:text-white focus-visible:ring-[#28A4FE]/50 dark:border-white/15 dark:bg-white/[0.06] dark:hover:bg-white/[0.12]"
						>
							<Link to="/book-a-demo">Book a demo</Link>
						</Button>
					</div>

					<p className="mt-4 font-medium text-[13px] text-white/50">
						{t("start.subtitle")}
					</p>
				</div>
			</div>
		</section>
	);
}
