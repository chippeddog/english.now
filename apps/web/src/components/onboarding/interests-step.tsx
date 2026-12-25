import { useTranslation } from "@english.now/i18n";
import { cn } from "@/lib/utils";
import { INTERESTS } from "./onboarding-data";
import { OptionCard } from "./option-card";
import { StepHeading } from "./step-heading";

export default function InterestsStep({
	selected,
	onToggle,
}: {
	selected: string[];
	onToggle: (id: string) => void;
}) {
	const { t } = useTranslation("onboarding");

	return (
		<>
			<StepHeading title={t("interests.title")}>
				{t("interests.subtitle")}
			</StepHeading>
			<fieldset className="flex flex-wrap justify-center gap-2.5">
				<legend className="sr-only">{t("interests.title")}</legend>
				{INTERESTS.map((interest) => {
					const isSelected = selected.includes(interest.id);
					return (
						<OptionCard
							key={interest.id}
							selected={isSelected}
							onClick={() => onToggle(interest.id)}
							className="min-h-12 gap-2.5 rounded-full ps-4 pe-5 font-medium text-[15px] text-ink"
						>
							<interest.icon
								aria-hidden="true"
								className={cn(
									"size-[18px] shrink-0 transition-colors",
									isSelected ? "text-sky-bottom" : "text-slate-ink",
								)}
							/>
							{t(`interests.options.${interest.id}`)}
						</OptionCard>
					);
				})}
			</fieldset>
		</>
	);
}
