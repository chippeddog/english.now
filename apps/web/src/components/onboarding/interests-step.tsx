import { useTranslation } from "@english.now/i18n";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { INTERESTS, OPTION_CARD_SHADOW } from "./onboarding-data";

export default function InterestsStep({
	selected,
	onToggle,
	onNext,
	canProceed,
	ctaLabel,
}: {
	selected: string[];
	onToggle: (id: string) => void;
	onNext: () => void;
	canProceed: boolean;
	ctaLabel?: string;
}) {
	const { t } = useTranslation("onboarding");
	const { t: tCommon } = useTranslation("common");

	return (
		<div className="flex flex-col">
			<div className="mb-7 text-center">
				<h1 className="font-geist-serif font-normal text-[#16152a] text-[2rem] leading-[1.12] tracking-[-0.035em] sm:text-[2.5rem]">
					{t("interests.title")}
				</h1>
			</div>

			<div className="grid grid-cols-2 gap-2.5">
				{INTERESTS.map((interest) => {
					const isSelected = selected.includes(interest.id);

					return (
						<button
							key={interest.id}
							type="button"
							aria-pressed={isSelected}
							onClick={() => onToggle(interest.id)}
							className={cn(
								"group relative flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 active:scale-[0.99]",
								isSelected
									? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
									: cn(
											"border-transparent bg-white hover:bg-[#FAFBFD]",
											OPTION_CARD_SHADOW,
										),
							)}
						>
							<span
								className={cn(
									"flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
									isSelected
										? "bg-[#1D92FB] text-white"
										: "bg-[#F5F7FA] text-[#5B6478] group-hover:text-[#172033]",
								)}
							>
								<interest.icon className="size-4" />
							</span>
							<span className="min-w-0 flex-1 truncate font-medium text-[#172033] text-sm">
								{t(`interests.options.${interest.id}`)}
							</span>
							<span
								className={cn(
									"flex size-5 shrink-0 items-center justify-center rounded-md border transition-all",
									isSelected
										? "border-[#1D92FB] bg-[#1D92FB] text-white"
										: "border-[rgba(23,32,51,0.16)] bg-white",
								)}
							>
								{isSelected ? (
									<Check className="size-3" strokeWidth={3} />
								) : null}
							</span>
						</button>
					);
				})}
			</div>

			<div className="mt-7 flex flex-col items-center gap-2.5">
				<Button
					size="lg"
					variant="gradientBlue"
					className="h-12 w-full cursor-pointer rounded-xl font-medium text-[15px]"
					disabled={!canProceed}
					onClick={onNext}
				>
					{ctaLabel ?? tCommon("actions.continue")}
					<ArrowRight className="size-4" />
				</Button>
				<span className="font-medium text-[#5B6478] text-xs tabular-nums">
					{selected.length > 0
						? t("interests.selectedCount", { count: selected.length })
						: t("interests.hint")}
				</span>
			</div>
		</div>
	);
}
