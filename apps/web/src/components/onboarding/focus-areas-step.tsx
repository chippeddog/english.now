import { useTranslation } from "@english.now/i18n";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FOCUS_AREAS, OPTION_CARD_SHADOW } from "./onboarding-data";

export default function FocusAreasStep({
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
					{t("focus.title")}
				</h1>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{FOCUS_AREAS.map((area) => {
					const isSelected = selected.includes(area.id);

					return (
						<button
							key={area.id}
							type="button"
							aria-pressed={isSelected}
							onClick={() => onToggle(area.id)}
							className={cn(
								"group relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 active:scale-[0.99]",
								isSelected
									? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
									: cn(
											"border-transparent bg-white hover:bg-[#FAFBFD]",
											OPTION_CARD_SHADOW,
										),
							)}
						>
							<div className="flex w-full items-start justify-between gap-2">
								<span
									className={cn(
										"flex size-11 items-center justify-center rounded-xl transition-transform duration-150",
										area.tintClass,
									)}
								>
									<area.icon className={cn("size-5", area.iconClass)} />
								</span>
								<span
									className={cn(
										"flex size-5 items-center justify-center rounded-md border transition-all",
										isSelected
											? "border-[#1D92FB] bg-[#1D92FB] text-white"
											: "border-[rgba(23,32,51,0.18)] bg-white group-hover:border-[rgba(23,32,51,0.3)]",
									)}
								>
									{isSelected ? (
										<Check className="size-3.5" strokeWidth={3} />
									) : null}
								</span>
							</div>

							<span className="mt-3.5 font-semibold text-[#172033] text-[15px]">
								{t(`focus.options.${area.id}`)}
							</span>
							<p className="mt-1 text-[#5B6478] text-[13px] leading-snug">
								{t(`focus.descriptions.${area.id}`)}
							</p>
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
				{selected.length > 0 ? (
					<span className="font-medium text-[#5B6478] text-xs tabular-nums">
						{t("focus.selectedCount", { count: selected.length })}
					</span>
				) : null}
			</div>
		</div>
	);
}
