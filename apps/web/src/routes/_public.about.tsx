import { useTranslation } from "@english.now/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { ConversationPhoto } from "@/components/about/conversation-photo";
import { FounderLetter } from "@/components/about/founder-letter";
import { SectionHeader } from "@/components/section";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/about")({
	component: About,
	head: () => seo(PUBLIC_PAGES.about),
});

export default function About() {
	const { t } = useTranslation("home");

	return (
		<article className="container mx-auto max-w-6xl px-4 pt-14 pb-8 text-ink md:pt-20 md:pb-16 dark:text-slate-100">
			<SectionHeader
				as="h1"
				align="center"
				title={t("letter.title")}
				description={t("features.cards.skills.description")}
			/>

			<ConversationPhoto />

			<section className="wrap-anywhere relative isolate mx-auto mt-12 max-w-200 md:mt-20">
				<div
					aria-hidden="true"
					className="-rotate-2 -z-10 absolute inset-1 hidden rounded-2xl bg-ice ring-1 ring-cobalt/10 sm:block dark:bg-cobalt/20"
				/>
				<div className="rounded-2xl bg-white px-5 py-7 shadow-ink/8 shadow-xl ring-1 ring-rule sm:px-12 sm:py-10 lg:px-16 lg:py-12 dark:bg-slate-900 dark:ring-white/10">
					<div className="@container mb-6 flex items-center justify-between gap-2 sm:mb-8">
						<h2 className="title-section min-w-0">{t("letter.greeting")}</h2>
						<img
							src="/images/kyiv-stamp.svg"
							alt=""
							width={192}
							height={136}
							className="-me-2 -my-2 sm:-me-6 sm:-my-5 @3xs:block hidden w-[29%] max-w-40 shrink-0 select-none drop-shadow-ink/20 drop-shadow-sm"
						/>
					</div>
					<div className="space-y-5 text-pretty text-ink/85 leading-relaxed md:text-lg dark:text-slate-300">
						<FounderLetter />
					</div>
				</div>
			</section>
		</article>
	);
}
