import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { DemoRequestForm } from "@/components/for-business/demo-request-form";
import { SectionHeader } from "@/components/section";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/for-business")({
	component: ForBusinessPage,
	head: () => seo(PUBLIC_PAGES.forBusiness),
});

const HERO_POINTS = [
	"Practice scenarios matched to each role",
	"Progress reporting for managers and L&D",
	"Available around the clock, in every time zone",
] as const;

function ForBusinessPage() {
	return (
		<div className="relative overflow-hidden bg-white">
			<section className="container mx-auto max-w-6xl px-4 pt-14 pb-16 md:pt-20 md:pb-20">
				<div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16">
					<div className="max-w-xl lg:pt-8">
						<SectionHeader
							as="h1"
							align="stacked"
							eyebrow="For Business"
							title="Confident spoken English for every team."
							description="English Now gives employees daily AI speaking practice built around their real work, from support calls to sales demos. Managers see who's practicing and how levels change."
							className="mb-8 md:mb-8"
						/>
						<ul className="space-y-3">
							{HERO_POINTS.map((point) => (
								<li key={point} className="flex items-start gap-3">
									<Check className="mt-1 size-4 shrink-0 text-now-deep" />
									<span className="leading-[1.6]">{point}</span>
								</li>
							))}
						</ul>
					</div>

					<div id="demo-request" className="scroll-mt-28">
						<DemoRequestForm />
					</div>
				</div>
			</section>
		</div>
	);
}
