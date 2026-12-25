import { useTranslation } from "@english.now/i18n";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { FOCUS_AREAS } from "./onboarding-data";
import { OptionCard } from "./option-card";
import { StepHeading } from "./step-heading";

export default function FocusAreasStep({
	selected,
	onToggle,
}: {
	selected: string[];
	onToggle: (id: string) => void;
}) {
	const { t } = useTranslation("onboarding");

	return (
		<>
			<StepHeading title={t("focus.title")}>{t("focus.subtitle")}</StepHeading>
			<fieldset className="grid gap-2.5 sm:grid-cols-2">
				<legend className="sr-only">{t("focus.title")}</legend>
				{FOCUS_AREAS.map((area) => {
					const isSelected = selected.includes(area.id);
					return (
						<OptionCard
							key={area.id}
							selected={isSelected}
							onClick={() => onToggle(area.id)}
							className="gap-3.5 p-3.5 pe-4 sm:flex-col sm:items-start sm:gap-4 sm:p-4"
						>
							<span
								className={cn(
									"flex size-11 shrink-0 items-center justify-center rounded-xl",
									area.tintClass,
								)}
							>
								<area.icon className={cn("size-5", area.iconClass)} />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-semibold text-[15px] text-ink">
									{t(`focus.options.${area.id}`)}
								</span>
								<span className="mt-0.5 block text-[13.5px] text-slate-ink leading-snug">
									{t(`focus.descriptions.${area.id}`)}
								</span>
							</span>
							<span
								aria-hidden="true"
								className={cn(
									"flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors sm:absolute sm:end-4 sm:top-4",
									isSelected
										? "border-sky-bottom bg-sky-bottom text-white"
										: "border-ink/20 bg-white",
								)}
							>
								{isSelected ? (
									<CheckIcon className="size-3.5" strokeWidth={3.5} />
								) : null}
							</span>
						</OptionCard>
					);
				})}
			</fieldset>
		</>
	);
}
