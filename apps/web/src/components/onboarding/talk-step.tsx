import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { motion, useReducedMotion } from "motion/react";
import { TUTOR_CARD_PALETTES } from "@/components/dashboard/home/tutor-practice";
import { cn } from "@/lib/utils";
import { getGoal } from "./onboarding-data";
import { StepHeading } from "./step-heading";

/** A first exchange in the setting the learner chose, slip and fix included. */
export default function TalkStep({ goal }: { goal: string }) {
	const { t, i18n } = useTranslation("onboarding");
	const reduceMotion = useReducedMotion();
	const { tutorId, exchange } = getGoal(goal);
	const tutor = getCallTutor(tutorId);
	const palette = TUTOR_CARD_PALETTES[tutorId];

	const arrive = (order: number) =>
		reduceMotion
			? {}
			: {
					initial: { opacity: 0, y: 12, scale: 0.96 },
					animate: { opacity: 1, y: 0, scale: 1 },
					transition: {
						delay: 0.35 + order * 0.75,
						duration: 0.4,
						ease: [0.22, 1, 0.36, 1] as const,
					},
				};

	return (
		<>
			<StepHeading title={t("talk.title")}>{t("talk.subtitle")}</StepHeading>
			<div className="mx-auto w-full max-w-md">
				<div
					className="relative h-52 short:h-36 overflow-hidden rounded-[28px] sm:h-60"
					style={{
						backgroundImage: `radial-gradient(90% 120% at 50% 100%, ${palette.backdrop}, ${palette.backdropGlow} 60%, ${palette.surfaceMid})`,
					}}
				>
					<img
						src={`/images/home/tutor-${tutor.id}-pose-transparent.png`}
						alt=""
						className="-translate-x-1/2 absolute top-3 left-1/2 short:w-36 w-60 max-w-none sm:w-68"
					/>
					<span className="absolute start-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-night/65 px-3 py-1 font-semibold text-white text-xs">
						<span className="size-1.5 rounded-full bg-[#22C55E]" />
						{tutor.name}
					</span>
				</div>

				<div
					lang="en"
					dir="ltr"
					className="-mt-9 short:-mt-4 relative grid gap-2 px-3 text-base leading-snug sm:px-5"
				>
					<motion.p
						{...arrive(0)}
						className={cn(
							bubble,
							"justify-self-start rounded-bl-md bg-white text-ink shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_24px_-8px_rgba(23,32,51,0.18)]",
						)}
					>
						{exchange.opening}
					</motion.p>
					<motion.p
						{...arrive(1)}
						className={cn(
							bubble,
							"justify-self-end rounded-br-md bg-signal text-white",
						)}
					>
						{exchange.before}
						<span className="underline decoration-[#FFB4C0] decoration-wavy underline-offset-4">
							{exchange.slip}
						</span>
						{exchange.after}
					</motion.p>
					<motion.div
						{...arrive(2)}
						className="max-w-[88%] justify-self-end rounded-[18px] border border-sky-top/25 bg-ice px-4 py-2.5"
					>
						<p
							lang={i18n.resolvedLanguage}
							dir="auto"
							className="font-medium text-slate-ink text-xs"
						>
							{t("talk.better")}
						</p>
						<p className="mt-0.5 text-ink">
							{exchange.before}
							<strong className="font-semibold text-cobalt">
								{exchange.fix}
							</strong>
							{exchange.after}
						</p>
					</motion.div>
				</div>
			</div>
		</>
	);
}

const bubble = "max-w-[88%] rounded-[18px] px-4 py-2.5";
