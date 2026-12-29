import { resources, useTranslation } from "@english.now/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { PlanCards } from "@/components/pricing/plan-cards";
import { Section, SectionHeader } from "@/components/section";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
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

	return (
		<div className="container mx-auto max-w-6xl px-4 pt-14 pb-10 md:py-20">
			<SectionHeader
				as="h1"
				align="center"
				title={t("pricing.pageTitle")}
				description={t("pricing.pageSubtitle")}
			/>
			<PlanCards heading="h2" />

			<div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-slate-ink text-sm dark:text-slate-400">
				<Link
					to="/refund"
					className="inline-flex items-center gap-2 hover:text-cobalt focus-visible:outline-signal"
				>
					<ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
					{t("footer.cancellation")}
				</Link>
				<a
					href="https://paddle.com"
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-2 hover:text-cobalt focus-visible:outline-signal"
				>
					<LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
					{t("app:upgrade.secureCheckout")}
				</a>
			</div>

			<Section className="grid md:grid-cols-[1fr_3fr] md:gap-8">
				<SectionHeader
					align="stacked"
					title={t("pricing.faqSection.title")}
					description={t("pricing.faqSection.subtitle")}
					action={
						<a
							href="mailto:support@english.now"
							className="text-cobalt underline underline-offset-4 hover:text-cobalt-hover"
						>
							{t("faq.contact")}
						</a>
					}
					className="content-start md:mb-0"
				/>
				<Accordion
					type="single"
					collapsible
					className="divide-y divide-rule dark:divide-border"
				>
					{PRICING_FAQ_KEYS.map((key) => (
						<AccordionItem key={key} value={key}>
							<AccordionTrigger className="cursor-pointer gap-4 py-5 text-start text-ink hover:no-underline dark:text-foreground">
								{t(`pricing.faqSection.items.${key}.question`)}
							</AccordionTrigger>
							<AccordionContent className="max-w-[68ch] pb-5 text-base text-slate-ink leading-relaxed dark:text-slate-400">
								{t(`pricing.faqSection.items.${key}.answer`)}
							</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
			</Section>
		</div>
	);
}
