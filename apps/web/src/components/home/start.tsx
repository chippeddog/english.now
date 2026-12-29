import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Section, SectionHeader } from "../section";
import { Button } from "../ui/button";

export function Start() {
	const { t } = useTranslation("home");
	const { t: tCommon } = useTranslation("common");

	return (
		<Section className="mt-14 mb-6 flex flex-col items-center rounded-3xl bg-ice bg-radial-[at_50%_25%] from-white/50 via-transparent to-sky-top/10 px-4 py-12 text-center md:mt-20 md:mb-8 md:rounded-[28px] md:py-18 dark:bg-night dark:from-transparent">
			<SectionHeader
				align="center"
				className="mb-6 max-w-xl md:mb-8"
				title={t("start.title")}
			/>
			<div className="grid min-w-[min(20rem,100%)] max-w-full grid-cols-2 gap-2.5">
				<Button size="lg" className="max-sm:px-2.5" asChild>
					<Link to="/login">{tCommon("actions.getStarted")}</Link>
				</Button>
				<Button size="lg" variant="outline" className="max-sm:px-2.5" asChild>
					<Link to="/book-a-demo">{t("start.bookDemo")}</Link>
				</Button>
			</div>
			<p className="mt-3 text-balance font-medium text-[13px] text-slate-ink md:mt-4 dark:text-slate-400">
				{t("start.subtitle")}
			</p>
		</Section>
	);
}
