import { resources, useTranslation } from "@english.now/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	BillingToggle,
	PlanCards,
	usePlanCheckout,
	usePlanPricing,
} from "@/components/pricing/plan-cards";
import { Section, SectionHeader } from "@/components/section";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import type { BillingPeriod } from "@/lib/plans";
import {
	faqSchema,
	jsonLd,
	PUBLIC_PAGES,
	seo,
	softwareApplicationSchema,
} from "@/utils/seo";

const PRICING_FAQ_KEYS = [
	"switchPlans",
	"paymentMethods",
	"studentDiscounts",
	"cancelAnytime",
	"progressSaved",
] as const;

export const Route = createFileRoute("/_public/pricing")({
	component: PricingPage,
	head: () => ({
		...seo(PUBLIC_PAGES.pricing),
		scripts: [
			jsonLd(softwareApplicationSchema()),
			jsonLd(
				faqSchema(
					PRICING_FAQ_KEYS.map(
						(key) => resources.en.home.pricing.faqSection.items[key],
					),
				),
			),
		],
	}),
});

function PricingPage() {
	const { t } = useTranslation("home");
	const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("yearly");
	const pricing = usePlanPricing(billingPeriod);
	const { checkoutTier, selectPlan } = usePlanCheckout(pricing);

	return (
		<div className="relative">
			<div className="container relative mx-auto max-w-6xl px-4 pt-14 pb-10 md:py-20">
				<SectionHeader
					as="h1"
					align="center"
					title={t("pricing.pageTitle")}
					description={t("pricing.pageSubtitle")}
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

				<p className="mt-6 flex flex-col items-center gap-1.5 text-foreground/40 text-sm sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-2.5">
					<span>14-day money-back guarantee</span>
					<span
						aria-hidden="true"
						className="hidden text-foreground/20 sm:inline"
					>
						·
					</span>
					<a
						href="https://paddle.com"
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground/65"
					>
						Secure checkout via{" "}
						<img src="/paddle-logo.svg" alt="Paddle" className="size-11" />
					</a>
				</p>

				<Section className="mx-auto max-w-4xl">
					<SectionHeader
						align="center"
						title={t("pricing.faqSection.title")}
						description={t("pricing.faqSection.subtitle")}
					/>

					<Accordion
						type="single"
						collapsible
						className="divide-y transition-all duration-300"
					>
						{PRICING_FAQ_KEYS.map((faqKey, index) => (
							<AccordionItem key={faqKey} value={`item-${index}`}>
								<AccordionTrigger className="py-5 text-left font-medium hover:no-underline">
									{t(`pricing.faqSection.items.${faqKey}.question`)}
								</AccordionTrigger>
								<AccordionContent className="pb-5 text-muted-foreground transition-all duration-300">
									{t(`pricing.faqSection.items.${faqKey}.answer`)}
								</AccordionContent>
							</AccordionItem>
						))}
					</Accordion>
				</Section>
			</div>
		</div>
	);
}
