import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";

export function RenewalNote({ plan }: { plan?: PaddlePlan }) {
	const { t } = useTranslation("app");
	if (!plan?.discount?.cycles) return null;
	return (
		<>
			{" "}
			{t("upgrade.discount.renewal", {
				count: plan.discount.cycles,
				price: plan.discount.originalTotalFormatted,
			})}
		</>
	);
}
