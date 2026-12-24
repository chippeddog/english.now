import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { DemoRequestForm } from "@/components/for-business/demo-request-form";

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
						<div className="flex items-center gap-2 font-medium text-sm">
							For Business
						</div>
						<h1 className="mt-6 max-w-[18ch] text-balance font-geist-serif font-normal text-[clamp(2.5rem,5.4vw,4.25rem)] leading-[1.02] tracking-[-0.035em]">
							Confident spoken English for every team.
						</h1>
						<p className="mt-5 max-w-[56ch] text-[#5B6478] text-lg leading-[1.55]">
							English Now gives employees daily AI speaking practice built
							around their real work, from support calls to sales demos.
							Managers see who's practicing and how levels change.
						</p>
						<ul className="mt-8 space-y-3">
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
