import type { ReactNode } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { OptionCard } from "./option-card";
import { StepHeading } from "./step-heading";

export type SelectionOption = {
	id: string;
	name: string;
	description: string;
	leading: ReactNode;
	badge?: ReactNode;
};

/** One question with one answer. Picking an option moves on. */
export default function SelectionStep({
	title,
	subtitle,
	options,
	selected,
	onSelect,
	columns = 1,
}: {
	title: string;
	subtitle?: string;
	options: SelectionOption[];
	selected: string;
	onSelect: (id: string) => void;
	columns?: 1 | 2;
}) {
	return (
		<>
			<StepHeading title={title}>{subtitle}</StepHeading>
			<fieldset
				className={cn("grid gap-2.5", columns === 2 && "sm:grid-cols-2")}
			>
				<legend className="sr-only">{title}</legend>
				{options.map((option) => (
					<OptionCard
						key={option.id}
						selected={selected === option.id}
						onClick={() => onSelect(option.id)}
						className={cn(
							"gap-3.5 p-3.5 pe-4",
							columns === 2 && "sm:flex-col sm:items-start sm:gap-3 sm:p-4",
						)}
					>
						{option.leading}
						<span className="min-w-0 flex-1">
							<span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-[15px] text-ink leading-snug">
								{option.name}
								{option.badge}
							</span>
							<span className="mt-0.5 block text-[13.5px] text-slate-ink leading-snug">
								{option.description}
							</span>
						</span>
						{selected === option.id ? (
							<CheckIcon
								aria-hidden="true"
								strokeWidth={3}
								className={cn(
									"size-5 shrink-0 text-sky-bottom",
									columns === 2 && "sm:absolute sm:end-4 sm:top-4",
								)}
							/>
						) : null}
					</OptionCard>
				))}
			</fieldset>
		</>
	);
}

/** Signal-style bars for a level, from 1 to 5. */
export function LevelBars({ value }: { value: number }) {
	return (
		<span
			aria-hidden="true"
			className="flex size-11 shrink-0 items-end justify-center gap-[3px] rounded-xl bg-ice pb-3"
		>
			{[1, 2, 3, 4, 5].map((bar) => (
				<span
					key={bar}
					className={cn(
						"w-1 rounded-full",
						bar <= value ? "bg-sky-bottom" : "bg-sky-bottom/20",
					)}
					style={{ height: 4 + bar * 3 }}
				/>
			))}
		</span>
	);
}

/** The share of one hour that a daily goal takes. */
export function HourDial({ minutes }: { minutes: number }) {
	return (
		<span
			aria-hidden="true"
			className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ice"
		>
			<svg viewBox="0 0 24 24" className="-rotate-90 size-7" aria-hidden="true">
				<circle
					cx="12"
					cy="12"
					r="10"
					fill="var(--color-sky-bottom)"
					fillOpacity="0.18"
				/>
				<circle
					cx="12"
					cy="12"
					r="5"
					fill="none"
					stroke="var(--color-sky-bottom)"
					strokeWidth="10"
					pathLength="60"
					strokeDasharray={`${minutes} 60`}
				/>
			</svg>
		</span>
	);
}
