import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";

export function FounderLetter() {
	const { t } = useTranslation("home");

	return (
		<>
			<p>{t("letter.intro")}</p>
			<p>{t("letter.experience")}</p>
			<p className="text-balance font-geist-serif text-[clamp(1.25rem,5.5vw,1.5rem)] text-ink leading-tight tracking-tight md:text-3xl dark:text-slate-100">
				{t("letter.motivation")}
			</p>
			<p>{t("letter.practice")}</p>
			<p>{t("letter.review")}</p>
			<p>{t("letter.closing")}</p>
			<p className="pt-2">
				{t("letter.signOff")}{" "}
				<span className="font-medium text-ink dark:text-slate-100">
					{t("letter.founder")}
				</span>
			</p>
			<p className="border-rule border-t border-dashed pt-5 text-slate-ink text-sm leading-relaxed sm:text-base dark:border-white/15 dark:text-slate-400">
				<Trans
					ns="home"
					i18nKey="letter.postscript"
					components={{
						start: (
							<Link
								to="/login"
								className="rounded-sm font-medium text-cobalt underline underline-offset-4 hover:text-cobalt-hover focus-visible:outline-2 focus-visible:outline-signal focus-visible:outline-offset-4 dark:text-sky-top"
							/>
						),
					}}
				/>
			</p>
		</>
	);
}
