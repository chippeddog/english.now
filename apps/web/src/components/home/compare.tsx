import { useTranslation } from "@english.now/i18n";
import { CheckIcon, GraduationCap, Mic, MinusIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

const lifted =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]";

const hairline = "border-[rgba(23,32,51,0.08)]";

const FEATURE_ROWS = [
	{ key: "availability", them: false },
	{ key: "personalizedFeedback", them: true },
	{ key: "selfPaced", them: false },
	{ key: "tracksProgress", them: false },
	{ key: "noScheduling", them: false },
	{ key: "builtInAI", them: false },
] as const;

const CALENDAR_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;

/** Index of the single open slot in the tutor's week; every other slot is booked. */
const OPEN_SLOT = { day: 3, slot: 0 };

const SLOTS_PER_DAY = [0, 1, 2, 3] as const;

function CostBar({
	label,
	icon,
	price,
	width,
	highlighted,
}: {
	label: string;
	icon: ReactNode;
	price: string;
	width: string;
	highlighted: boolean;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<div>
			<div className="flex items-center justify-between gap-3">
				<span className="flex items-center gap-2 font-medium text-[#172033] text-sm">
					{icon}
					{label}
				</span>
				<span
					className={cn(
						"tabular-nums",
						highlighted
							? "font-semibold text-[#172033] text-lg"
							: "text-[#5B6478]",
					)}
				>
					{price}
				</span>
			</div>
			<div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-[rgba(23,32,51,0.06)]">
				<motion.div
					className={cn(
						"h-full rounded-full",
						highlighted
							? "bg-linear-to-r from-[#1D92FB] to-[#28A4FE]"
							: "bg-[#C9CED8]",
					)}
					initial={reduceMotion ? false : { width: 0 }}
					whileInView={{ width }}
					style={reduceMotion ? { width } : undefined}
					viewport={{ once: true, amount: 0.8 }}
					transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
				/>
			</div>
		</div>
	);
}

function AvailabilityDemo() {
	const reduceMotion = useReducedMotion();
	return (
		<div
			aria-hidden="true"
			className="relative isolate min-h-[250px] flex-1 select-none overflow-hidden"
		>
			<div
				className={cn(
					"-bottom-4 absolute top-1 right-16 left-5 flex flex-col rounded-2xl bg-white p-3.5 pb-8 md:left-7",
					lifted,
				)}
			>
				<div className="flex items-baseline justify-between">
					<p className="font-semibold text-[#172033] text-[13px]">
						Tutor's calendar
					</p>
					<p className="text-[#5B6478] text-[11px]">This week</p>
				</div>
				<div className="mt-3 grid flex-1 grid-cols-5 gap-1.5">
					{CALENDAR_DAYS.map((day, dayIndex) => (
						<div key={day} className="flex flex-col gap-1.5">
							<span className="text-center text-[#5B6478] text-[10px]">
								{day}
							</span>
							{SLOTS_PER_DAY.map((slot) => {
								const open =
									dayIndex === OPEN_SLOT.day && slot === OPEN_SLOT.slot;
								return (
									<span
										key={slot}
										className={cn(
											"min-h-6 flex-1 rounded-md",
											open
												? "border border-[#C9CED8] border-dashed bg-white"
												: "bg-[repeating-linear-gradient(135deg,#EEF1F5_0_6px,#E4E8EE_6px_12px)]",
										)}
									/>
								);
							})}
						</div>
					))}
				</div>
				<p className="mt-3 text-[#5B6478] text-[11px]">
					Next free slot:{" "}
					<span className="font-medium text-[#172033]">Thu, 6:00 pm</span>
				</p>
			</div>

			<motion.div
				className={cn(
					"absolute right-4 bottom-12 z-10 w-[224px] rounded-2xl bg-white p-3.5",
					lifted,
				)}
				initial={reduceMotion ? false : { opacity: 0, y: 16 }}
				whileInView={{ opacity: 1, y: 0 }}
				viewport={{ once: true, amount: 0.6 }}
				transition={{ delay: 0.2, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
			>
				<div className="flex items-center gap-2">
					<LogoMark className="size-8" />
					<div>
						<p className="font-semibold text-[#172033] text-[13px] leading-tight">
							Now
						</p>
						<p className="flex items-center gap-1 text-[#5B6478] text-[11px]">
							<span className="size-1.5 rounded-full bg-emerald-500" />
							Ready when you are
						</p>
					</div>
				</div>
				<span className="mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg bg-linear-to-t from-[#1D92FB] to-[#28A4FE] font-medium text-[12px] text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)]">
					<Mic className="size-3.5" />
					Start speaking
				</span>
			</motion.div>
		</div>
	);
}

export function Compare() {
	const { t } = useTranslation("home");

	function renderValue(included: boolean, highlighted: boolean) {
		if (included) {
			return (
				<>
					<CheckIcon
						aria-hidden="true"
						className={cn(
							"size-4 md:size-5",
							highlighted ? "text-[#28A4FE]" : "text-[#5B6478]",
						)}
						strokeWidth={2.25}
					/>
					<span className="sr-only">{t("pricing.compare.included")}</span>
				</>
			);
		}
		return (
			<>
				<MinusIcon
					aria-hidden="true"
					className="size-4 text-neutral-300 dark:text-neutral-600"
				/>
				<span className="sr-only">{t("pricing.compare.notIncluded")}</span>
			</>
		);
	}

	return (
		<section className="mx-auto mt-20 md:mt-32">
			<div className="mb-10 grid gap-5 md:mb-14 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12">
				<h2 className="max-w-[20ch] text-balance font-geist-serif font-normal text-[#172033] text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] tracking-[-0.035em] dark:text-white">
					{t("compare.title")}
				</h2>
				<p className="max-w-[44ch] text-[#5B6478] text-lg leading-[1.55] md:pb-1.5">
					{t("compare.subtitle")}
				</p>
			</div>

			<div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
				<article className="flex flex-col overflow-hidden rounded-3xl bg-[#F5F7FA] ring-1 ring-[rgba(23,32,51,0.06)]">
					<div className="px-5 pt-6 pb-7 md:px-7 md:pt-7">
						<h3 className="font-semibold text-[#172033] text-[1.25rem] leading-[1.3] tracking-[-0.012em]">
							{t("compare.comparisons.costPerMonth")}
						</h3>
						<div className="mt-6 flex flex-col gap-5">
							<CostBar
								label="English Now"
								icon={<LogoMark className="size-6" />}
								price={t("compare.usPrice")}
								width="4%"
								highlighted
							/>
							<CostBar
								label={t("compare.realTutors")}
								icon={
									<span className="flex size-6 items-center justify-center rounded-full bg-white text-[#5B6478] ring-1 ring-[rgba(23,32,51,0.08)]">
										<GraduationCap className="size-3.5" />
									</span>
								}
								price={t("compare.themPrice")}
								width="100%"
								highlighted={false}
							/>
						</div>
					</div>
					<AvailabilityDemo />
				</article>

				<div
					className={cn(
						"rounded-3xl border bg-white px-5 pt-3 pb-5 md:px-7 md:pb-7",
						hairline,
					)}
				>
					<table className="w-full table-fixed border-separate border-spacing-0 text-sm md:text-[15px]">
						<caption className="sr-only">{t("compare.title")}</caption>
						<colgroup>
							<col />
							<col className="w-[92px] md:w-[148px]" />
							<col className="w-[84px] md:w-[132px]" />
						</colgroup>
						<thead>
							<tr>
								<th scope="col">
									<span className="sr-only">
										{t("pricing.compare.featureColumn")}
									</span>
								</th>
								<th
									scope="col"
									className="rounded-t-2xl bg-[#28A4FE]/[0.08] px-2 pt-4 pb-3 font-normal dark:bg-[#1A1F2E]"
								>
									<span className="flex flex-col items-center gap-1">
										<LogoMark className="size-8" />
										<span className="font-semibold text-[#172033] text-[13px] dark:text-white">
											English Now
										</span>
									</span>
								</th>
								<th
									scope="col"
									className="px-2 pt-4 pb-3 align-bottom font-medium text-[#5B6478] text-[13px]"
								>
									{t("compare.realTutors")}
								</th>
							</tr>
						</thead>
						<tbody>
							{FEATURE_ROWS.map((row, index) => {
								const isLast = index === FEATURE_ROWS.length - 1;
								return (
									<tr key={row.key}>
										<th
											scope="row"
											className={cn(
												"py-4 pr-4 text-left font-normal text-[#172033] leading-snug dark:text-neutral-200",
												!isLast && "border-b",
												hairline,
											)}
										>
											{t(`compare.comparisons.${row.key}`)}
										</th>
										<td
											className={cn(
												"bg-[#28A4FE]/[0.08] px-2 py-4 text-center dark:bg-[#1A1F2E]",
												isLast
													? "rounded-b-2xl"
													: "border-[#28A4FE]/15 border-b",
											)}
										>
											<span className="inline-flex items-center justify-center">
												{renderValue(true, true)}
											</span>
										</td>
										<td
											className={cn(
												"px-2 py-4 text-center",
												!isLast && "border-b",
												hairline,
											)}
										>
											<span className="inline-flex items-center justify-center">
												{renderValue(row.them, false)}
											</span>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
}
