import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { OPTION_CARD_SHADOW } from "./onboarding-data";

export type SelectionOption = {
	id: string;
	name: string;
	description: string;
	/** Level variant: CEFR tag + bar strength (1..5) */
	cefr?: string;
	cefrBadgeClass?: string;
	levelBars?: number;
	/** Goal variant: tinted Lucide icon */
	IconComponent?: LucideIcon;
	tintClass?: string;
	iconClass?: string;
	/** Time variant: short badge + meta tag */
	shortLabel?: string;
	meta?: string;
	badge?: string;
};

export default function SelectionStep({
	title,
	options,
	selected,
	onSelect,
	columns = 1,
}: {
	title: string;
	options: SelectionOption[];
	selected: string;
	onSelect: (id: string) => void;
	columns?: 1 | 2;
}) {
	return (
		<div className="flex flex-col">
			<div className="mb-7 text-center">
				<h1 className="font-geist-serif font-normal text-[#16152a] text-[2rem] leading-[1.12] tracking-[-0.035em] sm:text-[2.5rem]">
					{title}
				</h1>
			</div>

			<fieldset
				className={cn(
					columns === 2
						? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
						: "space-y-2.5",
				)}
			>
				<legend className="sr-only">{title}</legend>
				{options.map((option) => {
					const isSelected = selected === option.id;

					return (
						<button
							key={option.id}
							type="button"
							aria-pressed={isSelected}
							onClick={() => onSelect(option.id)}
							className={cn(
								"group flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 active:scale-[0.995]",
								isSelected
									? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
									: cn(
											"border-transparent bg-white hover:bg-[#FAFBFD]",
											OPTION_CARD_SHADOW,
										),
							)}
						>
							{/* Left visual indicator */}
							{option.cefr ? (
								<div className="flex shrink-0 flex-col items-center gap-1.5">
									<span
										className={cn(
											"inline-flex h-8 w-11 items-center justify-center rounded-xl font-semibold text-xs tracking-wide",
											option.cefrBadgeClass ?? "bg-neutral-100 text-[#172033]",
										)}
									>
										{option.cefr}
									</span>
									{typeof option.levelBars === "number" ? (
										<span
											aria-hidden="true"
											className="flex items-end gap-[2.5px]"
										>
											{[1, 2, 3, 4, 5].map((bar) => (
												<span
													key={bar}
													className={cn(
														"w-[3px] rounded-full transition-colors",
														bar <= (option.levelBars ?? 0)
															? isSelected
																? "bg-[#1D92FB]"
																: "bg-[#172033]"
															: "bg-[rgba(23,32,51,0.14)]",
													)}
													style={{ height: 4 + bar * 2 }}
												/>
											))}
										</span>
									) : null}
								</div>
							) : option.IconComponent ? (
								<div
									className={cn(
										"flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
										isSelected
											? "bg-[#1D92FB] text-white"
											: cn(
													option.tintClass ?? "bg-[#F5F7FA]",
													option.iconClass ?? "text-[#172033]",
												),
									)}
								>
									<option.IconComponent className="size-5" />
								</div>
							) : option.shortLabel ? (
								<div
									className={cn(
										"flex h-11 min-w-13 shrink-0 items-center justify-center rounded-xl px-2 font-semibold text-sm tabular-nums transition-colors",
										isSelected
											? "bg-[#1D92FB] text-white"
											: "bg-[#F5F7FA] text-[#172033]",
									)}
								>
									{option.shortLabel}
								</div>
							) : null}

							{/* Copy */}
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-center gap-2">
									<span className="font-semibold text-[#172033] text-[15px]">
										{option.name}
									</span>
									{option.badge ? (
										<span className="rounded-md bg-[#EEF7FF] px-1.5 py-0.5 font-medium text-[#0062CC] text-[11px]">
											{option.badge}
										</span>
									) : null}
								</div>
								<p className="mt-0.5 text-[#5B6478] text-[13.5px] leading-snug">
									{option.description}
								</p>
							</div>

							{/* Right meta + radio check */}
							<div className="flex shrink-0 items-center gap-3">
								{option.meta ? (
									<span className="hidden text-[#5B6478] text-xs tabular-nums sm:inline">
										{option.meta}
									</span>
								) : null}
								<span
									className={cn(
										"flex size-5 items-center justify-center rounded-full border transition-all",
										isSelected
											? "border-[#1D92FB] bg-[#1D92FB] text-white"
											: "border-[rgba(23,32,51,0.18)] bg-white group-hover:border-[rgba(23,32,51,0.3)]",
									)}
								>
									{isSelected ? (
										<Check className="size-3" strokeWidth={3} />
									) : null}
								</span>
							</div>
						</button>
					);
				})}
			</fieldset>
		</div>
	);
}
