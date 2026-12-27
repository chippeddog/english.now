import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { OptionCard } from "./option-card";
import { StepHeading } from "./step-heading";

export type PortraitOption = {
	id: string;
	label: ReactNode;
	/** A file in /images/onboarding. Options without one sit below the cards. */
	portrait?: string;
};

/** A question about the learner, answered by picking a face or passing on it. */
export default function PortraitStep({
	title,
	subtitle,
	options,
	selected,
	onSelect,
}: {
	title: string;
	subtitle: string;
	options: PortraitOption[];
	selected: string;
	onSelect: (id: string) => void;
}) {
	const cards = options.filter(({ portrait }) => portrait);
	return (
		<>
			<StepHeading title={title}>{subtitle}</StepHeading>
			<fieldset className="mx-auto w-full max-w-lg">
				<legend className="sr-only">{title}</legend>
				<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
					{cards.map(({ id, label, portrait }) => (
						<OptionCard
							key={id}
							selected={selected === id}
							onClick={() => onSelect(id)}
							className="flex-col items-stretch p-1.5"
						>
							<span
								className={cn(
									"relative block overflow-hidden rounded-[11px] transition-colors",
									cards.length > 2
										? "aspect-[4/3] short:aspect-[3/2] sm:short:aspect-[2/1]"
										: "aspect-square sm:short:aspect-[4/3]",
									selected === id ? "bg-white/70" : "bg-mist",
								)}
							>
								<img
									src={`/images/onboarding/${portrait}.webp`}
									alt=""
									width={480}
									height={498}
									className="-translate-x-1/2 absolute bottom-0 left-1/2 h-[94%] w-auto max-w-none"
								/>
							</span>
							<span className="block px-2 pt-2.5 pb-2 text-center font-semibold text-[15px] text-ink leading-snug">
								{label}
							</span>
						</OptionCard>
					))}
				</div>
				<div className="mt-3 flex flex-wrap justify-center gap-2">
					{options
						.filter(({ portrait }) => !portrait)
						.map(({ id, label }) => (
							<OptionCard
								key={id}
								selected={selected === id}
								onClick={() => onSelect(id)}
								className="min-h-11 rounded-full px-4.5 py-2 font-medium text-ink text-sm"
							>
								{label}
							</OptionCard>
						))}
				</div>
			</fieldset>
		</>
	);
}
