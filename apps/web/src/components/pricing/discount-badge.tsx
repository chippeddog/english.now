import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";

type Discount = NonNullable<PaddlePlan["discount"]>;

export function DiscountLabel({ discount }: { discount: Discount }) {
	const { t } = useTranslation("app");
	return discount.percent
		? t("upgrade.discount.percentOff", { percent: Number(discount.percent) })
		: t("upgrade.discount.amountOff", { amount: discount.amountFormatted });
}

export function DiscountBadge({ discount }: { discount: Discount }) {
	return (
		<span className="inline-flex rounded-full bg-[#ECFDF5] px-2 py-0.5 font-semibold text-[#047857] text-[11px] tabular-nums leading-tight ring-1 ring-[#A7F3D0]/70">
			<DiscountLabel discount={discount} />
		</span>
	);
}
