import { useTranslation } from "@english.now/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { WaveformIcon } from "@/components/ui/icons";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/about")({
	component: About,
	head: () => seo(PUBLIC_PAGES.about),
});

function ConversationPhoto() {
	return (
		<div
			aria-hidden="true"
			className="relative mt-8 aspect-square overflow-hidden rounded-3xl bg-mist sm:mt-12 sm:aspect-2/1 md:aspect-5/2"
		>
			<img
				src="/images/about-kyiv.webp"
				alt=""
				width={1983}
				height={793}
				fetchPriority="high"
				className="size-full object-cover object-[88%_center] sm:object-center"
			/>
			<div
				lang="en"
				className="absolute bottom-5 left-4 flex w-[calc(100%-2rem)] max-w-72 flex-col gap-2.5 text-sm leading-snug sm:inset-y-0 sm:left-[5%] sm:w-[45%] sm:max-w-md sm:justify-center sm:gap-4 md:text-base lg:gap-6 lg:text-xl"
			>
				<div className="flex items-end gap-2.5 self-start">
					<img
						src="/images/home/tutor-emma.jpg"
						alt=""
						width={56}
						height={56}
						className="size-9 rounded-full object-cover object-[50%_18%] ring-2 ring-white md:size-11 lg:size-14"
					/>
					<p className="rounded-[18px] rounded-es-md bg-white px-3.5 py-2 text-ink shadow-[0_8px_24px_rgba(23,32,51,0.14)] sm:px-4 sm:py-3 lg:px-5">
						<span dir="ltr">What do you love about Kyiv?</span>
					</p>
				</div>
				<p className="flex items-center gap-2 self-end rounded-[18px] rounded-ee-md bg-cobalt px-3.5 py-2 text-white shadow-[0_8px_24px_rgba(23,32,51,0.14)] sm:px-4 sm:py-3 lg:gap-3 lg:px-5">
					<WaveformIcon className="size-5 lg:size-7" />
					<span dir="ltr">The view from here.</span>
				</p>
			</div>
		</div>
	);
}

export default function About() {
	const { t } = useTranslation("home");

	return (
		<article className="container mx-auto max-w-6xl px-4 pt-10 pb-8 text-ink md:pt-14 md:pb-16 dark:text-slate-100">
			<header className="text-center">
				<h1 className="mx-auto max-w-[7.75em] text-balance font-geist-serif font-normal text-[clamp(2.5rem,5vw,4.25rem)] text-foreground leading-[1.08] tracking-[-0.055em] sm:max-w-none">
					{t("letter.title")}
				</h1>
				<p className="mx-auto mt-4 max-w-xs text-pretty text-slate-ink leading-[1.55] sm:max-w-md sm:text-lg dark:text-slate-400">
					{t("features.cards.skills.description")}
				</p>
			</header>

			<ConversationPhoto />

			<section className="mt-14 grid gap-8 md:mt-24 md:grid-cols-[5fr_7fr] md:gap-12">
				<div>
					<h2 className="text-balance font-geist-serif font-normal text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] tracking-[-0.035em]">
						{t("letter.greeting")}
					</h2>
					<p className="mt-4 max-w-sm text-pretty text-slate-ink leading-relaxed dark:text-slate-400">
						{t("letter.subtitle")}
					</p>
				</div>

				<div className="max-w-[68ch] space-y-6 text-pretty text-slate-ink leading-relaxed lg:text-lg dark:text-slate-400">
					<p>{t("letter.paragraph1")}</p>
					<p>
						{t("letter.thatsWhenItHitMe")}{" "}
						<strong className="font-medium text-ink dark:text-slate-100">
							{t("letter.highlight1")}
						</strong>{" "}
						{t("letter.paragraph2")}
					</p>
					<p>
						{t("letter.paragraph3")}{" "}
						<strong className="font-medium text-ink dark:text-slate-100">
							{t("letter.highlight2")}
						</strong>{" "}
						{t("letter.paragraph4")}
					</p>
					<p>
						{t("letter.isItCompletely")}{" "}
						<Link
							to="/login"
							className="rounded-sm font-medium text-cobalt underline underline-offset-4 hover:text-cobalt-hover focus-visible:outline-2 focus-visible:outline-signal focus-visible:outline-offset-4 dark:text-sky-top"
						>
							{t("letter.freeToStart")}
						</Link>
						{t("letter.freeNote")}
					</p>
					<p>{t("letter.signOff")}</p>
					<div>
						<a
							href="https://x.com/chippeddog"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-1 rounded-sm font-medium text-ink hover:text-cobalt focus-visible:outline-2 focus-visible:outline-signal focus-visible:outline-offset-4 dark:text-slate-100 dark:hover:text-sky-top"
						>
							{t("letter.founder")}
							<span className="sr-only"> (X)</span>
							<ArrowUpRight
								aria-hidden="true"
								className="rtl:-scale-x-100 size-4"
							/>
						</a>
						<p className="text-sm">{t("letter.founderTitle")}</p>
					</div>
				</div>
			</section>
		</article>
	);
}
