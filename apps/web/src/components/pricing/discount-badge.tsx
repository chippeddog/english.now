import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";
import { cn } from "@/lib/utils";

type Discount = NonNullable<PaddlePlan["discount"]>;

export function DiscountLabel({ discount }: { discount: Discount }) {
	const { t } = useTranslation("app");
	return discount.percent
		? t("upgrade.discount.percentOff", { percent: Number(discount.percent) })
		: t("upgrade.discount.amountOff", { amount: discount.amountFormatted });
}

export function DiscountBadge({
	discount,
	selected = true,
	className,
}: {
	discount: Discount;
	selected?: boolean;
	className?: string;
}) {
	return (
		<span
			dir="ltr"
			className={cn(
				"inline-flex rounded-full px-2 py-0.5 font-semibold text-[11px] tabular-nums leading-tight transition-colors",
				selected ? "bg-red-600 text-white" : "bg-ink/10 text-slate-ink",
				className,
			)}
		>
			<DiscountLabel discount={discount} />
		</span>
	);
}
