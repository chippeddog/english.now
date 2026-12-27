import { createFileRoute } from "@tanstack/react-router";
import { SectionHeader } from "@/components/section";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/tools")({
	component: RouteComponent,
	head: () => seo(PUBLIC_PAGES.tools),
});

function RouteComponent() {
	return (
		<div className="container relative z-10 mx-auto max-w-6xl px-4 pt-14 pb-18 md:pt-20">
			<SectionHeader
				as="h1"
				align="center"
				title="Free English Tools"
				description="Simple, free tools to help you practice and improve your English every day."
			/>

			<div className="flex flex-col items-center gap-4 rounded-2xl border px-6 py-16 text-center">
				<span className="text-xl">🚧</span>
				<p className="max-w-md text-balance text-muted-foreground">
					New free tools for learners are on the way. In the meantime, start
					practicing with English Now.
				</p>
			</div>
		</div>
	);
}
