import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";
import { UpgradeMarquee } from "@/components/dashboard/upgrade-marquee";
import {
	ProCheckoutButton,
	ProFeatures,
	ProLegal,
	type ProOffer,
	ProPlans,
} from "@/components/pricing/pro-offer";
import { Button } from "@/components/ui/button";
import { StepHeading } from "./step-heading";

export type SelectedPaywallPlan = "free" | PaddlePlan["key"];

/** The upgrade dialog's offer as a page, with the free plan always in reach. */
export default function PaywallStep({
	offer,
	onSelectPro,
	onSelectFree,
	submittingPlan,
}: {
	offer: ProOffer;
	onSelectPro: (plan: PaddlePlan) => void;
	onSelectFree: () => void;
	submittingPlan: SelectedPaywallPlan | null;
}) {
	const { t } = useTranslation("onboarding");
	const isBusy = submittingPlan !== null;

	return (
		<div className="mx-auto grid w-full max-w-[480px] flex-1 content-start px-4 sm:px-6 lg:max-w-5xl lg:grid-cols-2 lg:content-center lg:gap-x-16 lg:pb-16">
			<div className="lg:self-end">
				<UpgradeMarquee />
				<StepHeading
					title={t("app:upgrade.title")}
					className="mt-6 mb-6 lg:mb-8"
				>
					{offer.selected?.trialDays === 7
						? t("app:upgrade.trialCallout")
						: t("app:upgrade.cancelAnytime")}
				</StepHeading>
			</div>
			<div className="lg:self-end">
				<ProPlans
					offer={offer}
					disabled={isBusy}
					timezone={Intl.DateTimeFormat().resolvedOptions().timeZone}
				/>
			</div>
			<ProFeatures className="mt-6 lg:mt-0" />
			<footer className="sticky bottom-0 z-10 mt-6 bg-white pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center lg:static lg:mt-0 lg:pt-6">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-linear-to-t from-white to-transparent lg:hidden"
				/>
				<ProCheckoutButton
					offer={offer}
					loading={isBusy && submittingPlan !== "free"}
					disabled={isBusy}
					onCheckout={onSelectPro}
				/>
				<Button
					variant="ghost"
					size="xl"
					disabled={isBusy}
					loading={submittingPlan === "free"}
					onClick={onSelectFree}
					className="mt-1.5 w-full flex-col gap-0 rounded-full text-ink"
				>
					{t("paywall.getStarted")}
					<span className="text-balance font-normal text-slate-ink text-xs">
						{t("paywall.freeLimits")}
					</span>
				</Button>
				<ProLegal className="mt-2 max-lg:hidden" />
			</footer>
			<ProLegal className="pb-6 text-center lg:hidden" />
		</div>
	);
}
