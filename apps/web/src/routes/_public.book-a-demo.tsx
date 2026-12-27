import { createFileRoute } from "@tanstack/react-router";
import { BookDemoCalendar } from "@/components/for-business/book-demo-calendar";
import { SectionHeader } from "@/components/section";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/book-a-demo")({
	component: BookADemoPage,
	head: () => seo(PUBLIC_PAGES.bookADemo),
});

function BookADemoPage() {
	return (
		<div className="bg-white text-[#172033]">
			<section className="container mx-auto max-w-6xl px-4 pt-14 pb-16 md:pt-20 md:pb-24">
				<div className="gap-10">
					<SectionHeader
						as="h1"
						align="center"
						title="Book a demo"
						description="Pick a time for an intro call. We'll look at the teams you want to train and what a first pilot includes."
					/>

					<div>
						<BookDemoCalendar />
					</div>
				</div>
			</section>
		</div>
	);
}
