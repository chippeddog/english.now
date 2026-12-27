import { useTranslation } from "@english.now/i18n";
import { Section, SectionHeader } from "@/components/section";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

const faqData = [
	{ key: "howDoesItHelp" },
	{ key: "doINeedToPay" },
	{ key: "canIPracticeSpeaking" },
	{ key: "isProgressSaved" },
	{ key: "howIsDifferent" },
	{ key: "canIUseOffline" },
];

export default function FAQ() {
	const { t } = useTranslation("home");

	return (
		<Section>
			<div className="flex flex-col md:flex-row md:gap-4">
				<SectionHeader
					align="stacked"
					title={t("faq.title")}
					description={t("faq.subtitle")}
					action={
						<a
							href="mailto:support@english.now"
							className="text-blue-700 underline transition-colors hover:text-blue-700/80"
						>
							{t("faq.contact")}
						</a>
					}
					className="content-start md:mb-0 md:w-1/4"
				/>
				<div className="md:w-3/4">
					<div>
						<Accordion type="single" collapsible className="w-full">
							{faqData.map((item) => (
								<AccordionItem
									key={item.key}
									value={item.key}
									className="border-border/50 border-b bg-background py-1 transition-all duration-300 first:rounded-t-2xl last:rounded-b-2xl last:border-b-0"
								>
									<AccordionTrigger className="cursor-pointer text-left font-medium text-sm transition-all duration-300 hover:no-underline md:text-base">
										{t(`faq.items.${item.key}.question`)}
									</AccordionTrigger>
									<AccordionContent>
										<p className="text-muted-foreground text-xs leading-relaxed transition-all duration-300 md:text-base">
											{t(`faq.items.${item.key}.answer`)}
										</p>
									</AccordionContent>
								</AccordionItem>
							))}
						</Accordion>
					</div>
				</div>
			</div>
		</Section>
	);
}
