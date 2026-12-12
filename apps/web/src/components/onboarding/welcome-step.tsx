import { Trans, useTranslation } from "@english.now/i18n";
import { ArrowRight, Clock } from "lucide-react";
import {
	AnimatePresence,
	motion,
	useAnimate,
	useReducedMotion,
} from "motion/react";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Mascot, type MascotMood } from "@/components/mascot";
import { Button } from "@/components/ui/button";
import { WelcomeBackdrop } from "./welcome-backdrop";

interface DialogueBeat {
	id: string;
	mood: MascotMood;
	content: ReactNode;
}

function InlineDialogueIcon({ src }: { src: string }) {
	return (
		<img
			src={src}
			alt=""
			aria-hidden="true"
			width={28}
			height={28}
			decoding="async"
			className="mx-0.5 inline-block size-[1.22em] select-none align-[-0.22em]"
		/>
	);
}

export default function WelcomeStep({
	onNext,
	firstName,
}: {
	onNext: () => void;
	firstName?: string | null;
}) {
	const { t } = useTranslation("onboarding");
	const { t: tCommon } = useTranslation("common");
	const reduceMotion = useReducedMotion();

	const [beatIndex, setBeatIndex] = useState(0);
	const [bubbleScope, animateBubble] = useAnimate();
	const isInitialBubbleMount = useRef(true);

	const beats: DialogueBeat[] = [
		{
			id: "greet",
			mood: "celebrate",
			content: firstName
				? t("welcome.dialogue.greetWithName", { name: firstName })
				: t("welcome.dialogue.greetGeneric"),
		},
		{
			id: "journey",
			mood: "curious",
			content: (
				<Trans
					i18nKey="welcome.dialogue.journey"
					ns="onboarding"
					components={{
						talk: (
							<InlineDialogueIcon src="/images/home/icons/speech-bubbles.webp" />
						),
						mic: (
							<InlineDialogueIcon src="/images/home/icons/microphone.webp" />
						),
						book: <InlineDialogueIcon src="/images/home/icons/book.webp" />,
					}}
				/>
			),
		},
		{
			id: "encourage",
			mood: "encourage",
			content: t("welcome.dialogue.encourage"),
		},
	];

	const currentBeat = beats[beatIndex] ?? beats[0];
	const isLastBeat = beatIndex === beats.length - 1;

	const handleAdvance = useCallback(() => {
		if (isLastBeat) {
			onNext();
			return;
		}
		setBeatIndex((prev) => Math.min(prev + 1, beats.length - 1));
	}, [beats.length, isLastBeat, onNext]);

	// Allow Escape to step back through the welcome dialogue beats
	useEffect(() => {
		if (beatIndex === 0) return;
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			const target = event.target as HTMLElement | null;
			if (
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.isContentEditable)
			) {
				return;
			}
			setBeatIndex((prev) => Math.max(0, prev - 1));
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [beatIndex]);

	// Gentle speech-bubble pop whenever a new dialogue line arrives
	useEffect(() => {
		if (reduceMotion || !bubbleScope.current) return;
		if (isInitialBubbleMount.current) {
			isInitialBubbleMount.current = false;
			return;
		}
		void animateBubble(
			bubbleScope.current,
			{ scale: [0.97, 1.015, 1] },
			{ duration: 0.28, ease: [0.22, 1, 0.36, 1] },
		);
	}, [animateBubble, beatIndex, bubbleScope, reduceMotion]);

	return (
		<div className="relative flex flex-1 flex-col items-center justify-between overflow-x-clip px-4 pt-6 pb-8 sm:px-6 sm:pt-10 sm:pb-12">
			<h1 className="sr-only">{t("welcome.title")}</h1>

			{/* Centered theatrical stage: Liquid Glass speech bubble pinned cleanly above the mascot */}
			<div className="relative z-10 flex w-full max-w-[440px] flex-1 flex-col items-center justify-center">
				<WelcomeBackdrop />

				<motion.div
					initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.95 }}
					animate={{ opacity: 1, y: 0, scale: 1 }}
					transition={{
						duration: 0.42,
						delay: 0.08,
						ease: [0.22, 1, 0.36, 1],
					}}
					className="relative z-10 flex min-h-[136px] w-full items-end justify-center pb-5 sm:min-h-[148px]"
				>
					<div
						ref={bubbleScope}
						className="relative w-full max-w-[366px] rounded-[26px] px-6 py-5 text-center backdrop-blur-2xl backdrop-saturate-160 sm:px-7 sm:py-6"
						style={{
							transformOrigin: "50% 100%",
							background:
								"linear-gradient(168deg, rgba(255, 255, 255, 0.86) 0%, rgba(248, 249, 251, 0.66) 54%, rgba(242, 244, 247, 0.76) 100%)",
							boxShadow:
								"inset 0 1.5px 1px rgba(255, 255, 255, 0.96), inset 0 -1.5px 2px rgba(20, 24, 34, 0.06), inset 1px 0 1px rgba(255, 255, 255, 0.8), inset -1px 0 1px rgba(255, 255, 255, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.9), 0 0 0 1.5px rgba(23, 32, 51, 0.07), 0 18px 38px -12px rgba(23, 32, 51, 0.1), 0 4px 12px -2px rgba(23, 32, 51, 0.05)",
						}}
					>
						{/* Clipped liquid-glass optical reflections */}
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]"
						>
							{/* Curved top liquid meniscus specular highlight */}
							<div className="absolute inset-x-2 top-1 h-[48%] rounded-[20px] bg-[linear-gradient(180deg,rgba(255,255,255,0.85)_0%,rgba(255,255,255,0.18)_48%,rgba(255,255,255,0)_100%)]" />
							{/* Subtle neutral glass refraction bounce along the lower inner rim */}
							<div className="absolute inset-x-5 bottom-0 h-8 rounded-full bg-[radial-gradient(60%_100%_at_50%_100%,rgba(255,255,255,0.65)_0%,rgba(255,255,255,0)_100%)]" />
							{/* Subtle light sheen gliding across the glass on each new message */}
							{!reduceMotion ? (
								<motion.div
									key={`sheen-${currentBeat.id}`}
									initial={{ x: "-130%", opacity: 0.85 }}
									animate={{ x: "145%", opacity: 0 }}
									transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
									className="-skew-x-12 absolute inset-y-0 w-1/2 bg-linear-to-r from-transparent via-white/70 to-transparent"
								/>
							) : null}
						</div>

						<div
							aria-live="polite"
							className="relative z-10 flex min-h-14 items-center justify-center sm:min-h-[62px]"
						>
							<AnimatePresence mode="wait" initial={false}>
								<motion.p
									key={currentBeat.id}
									initial={reduceMotion ? false : { opacity: 0, y: 6 }}
									animate={{ opacity: 1, y: 0 }}
									exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
									transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
									className="text-balance font-medium text-[17px] leading-[1.38] tracking-[-0.02em] sm:text-[19px]"
								>
									{currentBeat.content}
								</motion.p>
							</AnimatePresence>
						</div>

						{/* Seamless liquid-glass speech-bubble tail pointing down to the mascot */}
						<svg
							aria-hidden="true"
							width="24"
							height="12"
							viewBox="0 0 24 12"
							fill="none"
							className="-bottom-[11px] -translate-x-1/2 pointer-events-none absolute left-1/2 drop-shadow-[0_4px_8px_rgba(23,32,51,0.06)]"
						>
							<path
								d="M1 0 L23 0 L13.6 9.5 Q12 11.1 10.4 9.5 Z"
								fill="rgba(244, 245, 248, 0.92)"
							/>
							<path
								d="M1 0.6 L10.4 9.7 Q12 11.3 13.6 9.7 L23 0.6"
								stroke="rgba(255, 255, 255, 0.92)"
								strokeWidth="1.5"
								strokeLinecap="round"
							/>
							<path
								d="M0.6 0.6 L10.4 10.1 Q12 11.7 13.6 10.1 L23.4 0.6"
								stroke="rgba(23, 32, 51, 0.08)"
								strokeWidth="1"
								strokeLinecap="round"
							/>
						</svg>
					</div>
				</motion.div>

				{/* Animated mascot centerpiece */}
				<div className="relative z-10 mt-1 flex flex-col items-center">
					<Mascot
						mood={currentBeat.mood}
						pulseKey={beatIndex}
						ariaLabel={t("welcome.mascotLabel")}
						className="size-44 sm:size-48"
					/>
				</div>
			</div>

			{/* Clean bottom action bar */}
			<div className="relative z-10 mt-6 flex w-full max-w-[380px] flex-col items-center gap-3">
				<Button
					size="lg"
					variant="gradientBlue"
					className="h-12 w-full cursor-pointer rounded-xl px-7 font-medium text-[15px] active:scale-[0.985]"
					onClick={handleAdvance}
				>
					{isLastBeat ? (
						<>
							{t("welcome.cta")}
							<ArrowRight className="size-4" />
						</>
					) : (
						tCommon("actions.continue")
					)}
				</Button>

				<div className="flex h-5 items-center justify-center">
					<AnimatePresence mode="wait" initial={false}>
						{isLastBeat ? (
							<motion.span
								key="estimate"
								initial={reduceMotion ? false : { opacity: 0, y: 3 }}
								animate={{ opacity: 1, y: 0 }}
								exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
								transition={{ duration: 0.16 }}
								className="flex items-center gap-1.5 text-[#5B6478] text-xs"
							>
								<Clock className="size-3.5" />
								{t("welcome.estimate")}
							</motion.span>
						) : null}
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}
