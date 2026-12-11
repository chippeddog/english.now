import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "../ui/button";

export function Start() {
	const { t } = useTranslation("home");
	const { t: tCommon } = useTranslation("common");
	const reduceMotion = useReducedMotion();

	return (
		<section className="mt-16 mb-10 md:mt-32 md:mb-16">
			<div className="relative isolate overflow-hidden rounded-3xl bg-[#0B111D]">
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
