import { useTranslation } from "@english.now/i18n";
import {
	ArrowLeft,
	ArrowRight,
	Captions,
	Check,
	Keyboard,
	Lightbulb,
	Mic,
	PhoneOff,
	Volume2,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import {
	Carousel,
	type CarouselApi,
	CarouselContent,
	CarouselItem,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

type StepId =
	| "mic"
	| "translate"
	| "check"
	| "hint"
	| "review"
	| "call"
	| "remember";

const STEP_IDS: readonly StepId[] = [
	"mic",
	"translate",
	"check",
	"hint",
	"review",
	"call",
	"remember",
];

function PulseRings() {
	const reduceMotion = useReducedMotion();
	if (reduceMotion) return null;
	return (
		<>
			{[0, 1].map((ring) => (
				<motion.span
					key={ring}
					className="absolute inset-0 rounded-full bg-[#28A4FE]"
					initial={{ opacity: 0.45, scale: 1 }}
					animate={{ opacity: 0, scale: 1.9 }}
					transition={{
						duration: 2,
						delay: ring,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeOut",
					}}
				/>
			))}
		</>
	);
}

/** Bottom edge of a phone, tilted, with the conversation toolbar. */
function PhoneEdge({
	children,
	highlight,
	className,
}: {
	children?: ReactNode;
	highlight?: "mic" | "hint";
	className?: string;
}) {
	return (
		<div
			className={cn(
				"absolute inset-x-7 top-6 h-[176px] rounded-b-[38px] border-[#3A4357] border-x-[5px] border-b-[5px] bg-[linear-gradient(180deg,rgba(11,15,23,0)_0%,#0B0F17_55%)] shadow-[0_30px_50px_-20px_rgba(0,0,0,0.8)]",
				className,
			)}
		>
			{children}
			<div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-5">
				<span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white/70">
					<Keyboard className="size-3.5" />
				</span>
				<span className="relative flex size-12 items-center justify-center rounded-full bg-linear-to-t from-[#1D92FB] to-[#28A4FE] text-white">
					{highlight === "mic" ? <PulseRings /> : null}
					<Mic className="relative size-5" />
				</span>
				<span
					className={cn(
						"flex size-8 items-center justify-center rounded-full",
						highlight === "hint"
							? "bg-[#FACC15]/20 text-[#FACC15]"
							: "bg-white/10 text-white/70",
					)}
				>
					<Lightbulb className="size-3.5" />
				</span>
			</div>
			<span className="-translate-x-1/2 absolute bottom-2 left-1/2 h-1 w-20 rounded-full bg-white/70" />
		</div>
	);
}

function StepVisual({ id }: { id: StepId }) {
	switch (id) {
		case "mic":
			return <PhoneEdge highlight="mic" className="rotate-[-3deg]" />;
		case "translate":
			return (
				<div className="absolute inset-x-6 top-12 rounded-[24px] bg-[#1C2333] p-4 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
					<span className="mx-auto mb-3 block h-1 w-8 rounded-full bg-white/20" />
					<p className="flex items-center gap-2 font-semibold text-[26px] text-white tracking-[-0.01em]">
						incredible
						<span className="flex size-6 items-center justify-center rounded-full bg-white/10">
							<Volume2 className="size-3.5" />
						</span>
					</p>
					<p className="mt-0.5 text-[12px] text-white/55">
						/ɪnˈkredəbl/ · increíble
					</p>
					<span className="mt-4 flex h-9 items-center justify-center rounded-xl bg-linear-to-t from-[#1D92FB] to-[#28A4FE] font-medium text-[13px] text-white">
						Add to vocabulary
					</span>
				</div>
			);
		case "check":
			return (
				<PhoneEdge className="rotate-[2deg]">
					<div className="-top-2 absolute right-[-18px] w-[190px] rotate-[-6deg] rounded-[18px] rounded-br-md bg-[#007AFF] px-3.5 py-2.5 text-[14px] text-white leading-snug shadow-[0_16px_30px_-10px_rgba(0,122,255,0.6)]">
						Hello, my name is Antony. Nice to meet you!
						<span className="mt-1.5 flex items-center gap-1 text-[11px] text-white/85">
							<span className="flex size-3.5 items-center justify-center rounded-full bg-emerald-400 text-[#0B3B1F]">
								<Check className="size-2.5" strokeWidth={3.5} />
							</span>
							Sounds natural
						</span>
					</div>
				</PhoneEdge>
			);
		case "hint":
			return (
				<PhoneEdge highlight="hint" className="rotate-[-2deg]">
					<div className="absolute top-4 right-3 left-10 rounded-2xl bg-[#3B3410] p-3 ring-1 ring-[#FACC15]/30">
						<p className="flex items-center gap-1.5 font-semibold text-[#FACC15] text-[12px]">
							<Lightbulb className="size-3.5" />
							Hint
						</p>
						<p className="mt-1 text-[12px] text-white/85 leading-snug">
							Try: “Could I get a table by the window?”
						</p>
					</div>
				</PhoneEdge>
			);
		case "review":
			return (
				<div className="absolute inset-x-6 top-10 rounded-[24px] bg-[#1C2333] p-4 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
					<div className="flex items-center justify-between">
						<div>
							<p className="text-[11px] text-white/55">Session feedback</p>
							<p className="font-semibold text-[15px] text-white">
								3 things to work on
							</p>
						</div>
						<span className="relative flex size-11 items-center justify-center rounded-full bg-[conic-gradient(#28A4FE_0_86%,rgba(255,255,255,0.1)_86%_100%)]">
							<span className="flex size-[34px] items-center justify-center rounded-full bg-[#1C2333] font-semibold text-[12px] text-white">
								86
							</span>
						</span>
					</div>
					<div className="mt-3 space-y-2">
						{[
							["on name", "under the name"],
							["have arrived", "arrived"],
						].map(([said, better]) => (
							<p
								key={said}
								className="rounded-xl bg-white/[0.05] px-3 py-2 text-[12px]"
							>
								<span className="text-white/40 line-through decoration-rose-400">
									{said}
								</span>{" "}
								<span className="font-semibold text-[#5BBEFF]">{better}</span>
							</p>
						))}
					</div>
				</div>
			);
		case "call":
			return (
				<div className="absolute inset-x-0 top-8 flex flex-col items-center">
					<span className="relative flex size-24 items-center justify-center">
						<PulseRings />
						<img
							src="/images/home/tutor-leo.jpg"
							alt=""
							width={96}
							height={96}
							loading="lazy"
							decoding="async"
							className="relative size-24 rounded-full object-cover object-[50%_15%] ring-4 ring-[#0F1726]"
						/>
					</span>
					<p className="mt-3 font-semibold text-[15px] text-white">Leo</p>
					<p className="text-[11px] text-white/55 tabular-nums">00:42</p>
					<div className="mt-4 flex gap-3">
						<span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white">
							<Mic className="size-4" />
						</span>
						<span className="flex size-10 items-center justify-center rounded-full bg-white text-[#172033]">
							<Captions className="size-4" />
						</span>
						<span className="flex size-10 items-center justify-center rounded-full bg-[#FF3B30] text-white">
							<PhoneOff className="size-4" />
						</span>
					</div>
				</div>
			);
		case "remember":
			return (
				<div className="absolute inset-x-8 top-12">
					<div className="absolute inset-x-4 top-[-10px] h-full rotate-[-4deg] rounded-[22px] bg-white/[0.06] ring-1 ring-white/10" />
					<div className="relative rounded-[22px] bg-[#1C2333] p-4 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
						<p className="text-[11px] text-white/50">4 of 12</p>
						<p className="mt-2 font-semibold text-[22px] text-white">
							check in
						</p>
						<p className="text-[12px] text-white/55">phrasal verb</p>
						<div className="mt-4 grid grid-cols-2 gap-2">
							<span className="flex h-8 items-center justify-center rounded-lg bg-white/[0.06] font-medium text-[12px] text-white/80">
								Don't know
							</span>
							<span className="flex h-8 items-center justify-center rounded-lg bg-linear-to-t from-[#1D92FB] to-[#28A4FE] font-medium text-[12px] text-white">
								Know
							</span>
						</div>
						<p className="mt-2.5 text-center text-[11px] text-white/45">
							Next review in 4 days
						</p>
					</div>
				</div>
			);
	}
}

export function HowItWorks() {
	const { t } = useTranslation("home");
	const [api, setApi] = useState<CarouselApi>();
	const [selected, setSelected] = useState(0);
	const [snapCount, setSnapCount] = useState(0);
	const [canPrev, setCanPrev] = useState(false);
	const [canNext, setCanNext] = useState(false);

	const sync = useCallback((carousel: NonNullable<CarouselApi>) => {
		setSelected(carousel.selectedScrollSnap());
		setSnapCount(carousel.scrollSnapList().length);
		setCanPrev(carousel.canScrollPrev());
		setCanNext(carousel.canScrollNext());
	}, []);

	useEffect(() => {
		if (!api) return;
		sync(api);
		api.on("select", sync);
		api.on("reInit", sync);
		return () => {
			api.off("select", sync);
			api.off("reInit", sync);
		};
	}, [api, sync]);

	return (
		<section className="mt-4 overflow-hidden rounded-[32px] bg-[#0B111D] py-9 md:py-12">
			<div className="flex flex-col gap-6 px-6 md:flex-row md:items-end md:justify-between md:px-10">
				<div className="max-w-xl">
					<p className="font-semibold text-[#5BBEFF] text-[11px] tracking-[0.2em]">
						{t("howItWorks.eyebrow").toUpperCase()}
					</p>
					<h2 className="mt-3 text-balance font-geist-serif font-normal text-[clamp(2rem,4vw,3rem)] text-white leading-[1.05] tracking-[-0.03em]">
						{t("howItWorks.title")}
					</h2>
					<p className="mt-3 text-[15px] text-white/60 leading-[1.55] md:text-base">
						{t("howItWorks.subtitle")}
					</p>
				</div>
				<div className="hidden gap-2 md:flex">
					<button
						type="button"
						onClick={() => api?.scrollPrev()}
						disabled={!canPrev}
						aria-label={t("howItWorks.previous")}
						className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 disabled:cursor-default disabled:opacity-35"
					>
						<ArrowLeft className="size-4" />
					</button>
					<button
						type="button"
						onClick={() => api?.scrollNext()}
						disabled={!canNext}
						aria-label={t("howItWorks.next")}
						className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 disabled:cursor-default disabled:opacity-35"
					>
						<ArrowRight className="size-4" />
					</button>
				</div>
			</div>

			<Carousel
				setApi={setApi}
				opts={{ align: "start", containScroll: "trimSnaps" }}
				className="mt-8 md:mt-10"
				aria-label={t("howItWorks.title")}
			>
				<CarouselContent className="mr-6 ml-2 md:mr-10 md:ml-6">
					{STEP_IDS.map((id, index) => (
						<CarouselItem
							key={id}
							className="basis-[78%] pl-4 sm:basis-[300px] md:basis-[280px]"
						>
							<div className="relative h-[380px] cursor-grab select-none overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#132442_0%,#0F1726_48%,#1A2130_100%)] ring-1 ring-white/[0.07] active:cursor-grabbing">
								<div
									aria-hidden="true"
									className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_55%_at_50%_0%,rgba(40,164,254,0.35)_0%,rgba(40,164,254,0)_100%)]"
								/>
								<div aria-hidden="true">
									<StepVisual id={id} />
								</div>
								<div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,rgba(26,33,48,0)_0%,#1A2130_40%)] px-6 pt-10 pb-6">
									<p className="font-medium text-[12px] text-white/40 tabular-nums">
										{String(index + 1).padStart(2, "0")}
									</p>
									<h3 className="mt-1 font-medium text-[22px] text-white leading-[1.15] tracking-[-0.01em]">
										{t(`howItWorks.steps.${id}`)}
									</h3>
								</div>
							</div>
						</CarouselItem>
					))}
				</CarouselContent>
			</Carousel>

			{snapCount > 1 ? (
				<div className="mt-7 flex justify-center gap-1.5">
					{Array.from({ length: snapCount }, (_, index) => (
						<button
							// biome-ignore lint/suspicious/noArrayIndexKey: one dot per scroll snap
							key={index}
							type="button"
							onClick={() => api?.scrollTo(index)}
							aria-label={`${index + 1} / ${snapCount}`}
							aria-current={index === selected}
							className={cn(
								"h-1.5 cursor-pointer rounded-full transition-all duration-300",
								index === selected
									? "w-6 bg-[#28A4FE]"
									: "w-1.5 bg-white/25 hover:bg-white/40",
							)}
						/>
					))}
				</div>
			) : null}
		</section>
	);
}
