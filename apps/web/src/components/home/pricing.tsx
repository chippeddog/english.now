import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import {
	BillingToggle,
	PlanCards,
	usePlanCheckout,
	usePlanPricing,
} from "@/components/pricing/plan-cards";
import { Section, SectionHeader } from "@/components/section";
import type { BillingPeriod } from "@/lib/plans";

export function Pricing() {
	const { t } = useTranslation("home");
	const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("yearly");
	const pricing = usePlanPricing(billingPeriod);
	const { checkoutTier, selectPlan } = usePlanCheckout(pricing);

	return (
		<Section>
			<SectionHeader
				align="center"
				title={t("pricing.title")}
				description={t("pricing.subtitle")}
				action={
					<BillingToggle
						pricing={pricing}
						value={billingPeriod}
						onChange={setBillingPeriod}
					/>
				}
			/>
			<PlanCards
				pricing={pricing}
				checkoutTier={checkoutTier}
				onSelect={selectPlan}
			/>
		</Section>
	);
}
