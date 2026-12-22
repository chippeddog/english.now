import { resources, useTranslation } from "@english.now/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	BillingToggle,
	PlanCards,
	usePlanCheckout,
	usePlanPricing,
} from "@/components/pricing/plan-cards";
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
			<div className="container relative mx-auto max-w-6xl px-4 py-10 md:py-20">
				<div className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
					<h1 className="mb-5 font-bold font-geist-serif text-4xl text-neutral-900 tracking-tight md:text-5xl dark:text-white">
						{t("pricing.pageTitle")}
					</h1>
					<p className="mx-auto max-w-2xl text-balance text-muted-foreground md:text-lg">
						{t("pricing.pageSubtitle")}
					</p>
					<div className="mt-8">
						<BillingToggle
							pricing={pricing}
							value={billingPeriod}
							onChange={setBillingPeriod}
						/>
					</div>
				</div>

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

				<div className="mx-auto mt-20 max-w-4xl md:mt-32">
					<div className="mb-10 text-center">
						<h2 className="mb-2 font-bold font-geist-serif text-4xl tracking-tight md:text-5xl">
							{t("pricing.faqSection.title")}
						</h2>
						<p className="text-lg text-muted-foreground">
							{t("pricing.faqSection.subtitle")}
						</p>
					</div>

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
				</div>
			</div>
		</div>
	);
}
