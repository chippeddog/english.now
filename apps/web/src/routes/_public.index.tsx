import { resources } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Compare } from "@/components/home/compare";
import FAQ from "@/components/home/faq";
import { Features } from "@/components/home/features";
import Hero from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Pricing } from "@/components/home/pricing";
import { SocialProof } from "@/components/home/social-proof";
import { Start } from "@/components/home/start";
import {
	faqSchema,
	jsonLd,
	PUBLIC_PAGES,
	seo,
	softwareApplicationSchema,
} from "@/utils/seo";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_public/")({
	component: HomeComponent,
	head: () => ({
		...seo(PUBLIC_PAGES.home),
		scripts: [
			jsonLd(softwareApplicationSchema()),
			jsonLd(faqSchema(Object.values(resources.en.home.faq.items))),
		],
	}),
});

function HomeComponent() {
	const trpc = useTRPC();
	useQuery(trpc.healthCheck.queryOptions());

	return (
		<div className="container relative z-10 mx-auto max-w-6xl px-4">
			<Hero />
			<hr className="my-16 border-border/50 border-t md:my-24" />
			<Features />
			{/* <HowItWorks /> */}
			<SocialProof />
			{/* <FeaturesA /> */}
			{/* <UseCases /> */}
			{/* <OldNew /> */}
			<Compare />
			{/* <Letter /> */}
			<Pricing />
			<FAQ />
			<Start />
		</div>
	);
}
