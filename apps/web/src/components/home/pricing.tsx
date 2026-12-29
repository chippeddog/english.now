import { useTranslation } from "@english.now/i18n";
import { PlanCards } from "@/components/pricing/plan-cards";
import { Section, SectionHeader } from "@/components/section";

export function Pricing() {
	const { t } = useTranslation("home");

	return (
		<Section>
			<SectionHeader
				align="center"
				title={t("pricing.title")}
				description={t("pricing.subtitle")}
			/>
			<PlanCards />
		</Section>
	);
}
