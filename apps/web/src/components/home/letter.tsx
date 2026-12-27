import { useTranslation } from "@english.now/i18n";
import { ChevronDownIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { FounderLetter } from "@/components/about/founder-letter";

const COLLAPSED_HEIGHT = 340;

export const Letter = () => {
	const { t } = useTranslation("home");
	const [expanded, setExpanded] = useState(false);

	return (
		<div className="container mx-auto max-w-5xl pt-16 md:pt-24">
			<h2 className="mx-auto mb-10 max-w-xl text-center font-geist-serif font-normal text-4xl tracking-tight md:mb-14 md:text-5xl">
				{t("letter.title")}
			</h2>
			<motion.div
				className="relative overflow-hidden px-4 pt-4 md:max-h-none! md:overflow-visible md:px-0"
				animate={{
					maxHeight: expanded ? 2000 : COLLAPSED_HEIGHT,
				}}
				initial={false}
				transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
			>
				<AnimatePresence>
					{!expanded && (
						<motion.div
							className="absolute inset-x-0 bottom-0 z-40 flex items-end justify-center bg-linear-to-t from-white via-white/90 to-transparent pb-5 md:hidden"
							style={{ height: 160 }}
							initial={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.3 }}
						>
							<button
								type="button"
								onClick={() => setExpanded(true)}
								className="flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 font-medium text-sm shadow-sm transition-colors hover:bg-neutral-50 active:bg-neutral-100"
							>
								{t("letter.readMore")}
								<ChevronDownIcon className="size-4" />
							</button>
						</motion.div>
					)}
				</AnimatePresence>
				<div className="flex justify-center lg:gap-20">
					<div className="-mt-1.5 relative w-full shrink-0 lg:w-[64%]">
						<div
							className="-rotate-2 sm:-rotate-2 absolute inset-0 transform rounded-lg bg-neutral-50 shadow-3 dark:shadow-none dark:ring dark:ring-border-strong"
							style={{
								boxShadow:
									"rgba(103, 103, 103, 0.08) 0px 0px 0px 1px, rgba(103, 103, 103, 0.12) 0px 4px 16px 0px",
							}}
						/>
						<div
							className="absolute inset-0 rotate-2 transform rounded-lg bg-neutral-50 shadow-2 sm:rotate-2 dark:bg-(--gray-2) dark:shadow-none dark:ring dark:ring-border-strong"
							style={{
								boxShadow:
									"rgba(103, 103, 103, 0.08) 0px 0px 0px 1px, rgba(103, 103, 103, 0.12) 0px 4px 16px 0px",
							}}
						/>
						<div className="relative z-30 size-full rounded-lg bg-white px-5 py-8 shadow-xs sm:px-14 sm:py-10 dark:ring dark:ring-border-strong">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								fill="none"
								width={44}
								height={44}
								aria-hidden="true"
								className="text-muted-foreground/40 dark:text-muted-foreground/70"
							>
								<path
									fill="currentColor"
									d="M30.632 33.25c4.345 0 7.868-3.526 7.868-7.875 0-4.35-3.523-7.875-7.868-7.875-1.085 0-2.12.22-3.06.618.187-.343.39-.666.608-.974 1.374-1.945 3.406-3.427 6.044-5.188a1.751 1.751 0 0 0 .485-2.427 1.747 1.747 0 0 0-2.424-.485c-2.606 1.74-5.164 3.538-6.96 6.078-1.845 2.611-2.787 5.85-2.56 10.301.026 4.327 3.538 7.827 7.867 7.827ZM11.4 33.25c4.346 0 7.868-3.526 7.868-7.875 0-4.35-3.522-7.875-7.867-7.875-1.086 0-2.12.22-3.061.618.187-.343.391-.666.609-.974 1.374-1.945 3.405-3.427 6.044-5.188a1.751 1.751 0 0 0 .485-2.427 1.747 1.747 0 0 0-2.425-.485c-2.606 1.74-5.164 3.538-6.959 6.078-1.845 2.611-2.788 5.85-2.56 10.301.025 4.327 3.538 7.827 7.867 7.827Z"
								/>
							</svg>
							<div className="mt-5 space-y-5 text-pretty text-muted-foreground text-sm leading-relaxed md:text-base">
								<p>{t("letter.greeting")}</p>
								<FounderLetter />
							</div>
						</div>
					</div>
				</div>
			</motion.div>
		</div>
	);
};
