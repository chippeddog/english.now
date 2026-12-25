import { getPreferredLanguage, useTranslation } from "@english.now/i18n";
import { useMemo } from "react";
import { LanguageFlag } from "./language-flag";
import { LANGUAGES } from "./onboarding-data";
import { OptionCard } from "./option-card";
import { StepHeading } from "./step-heading";

export default function NativeLanguageStep({
	selected,
	onSelect,
}: {
	selected: string;
	onSelect: (id: string) => void;
}) {
	const { t, i18n } = useTranslation("onboarding");
	const locale = i18n.resolvedLanguage ?? "en";

	// The browser language is the most likely answer, so it comes first.
	const languages = useMemo(() => {
		const likely = getPreferredLanguage();
		return [...LANGUAGES].sort(
			(a, b) => Number(b.id === likely) - Number(a.id === likely),
		);
	}, []);
	const names = useMemo(
		() => new Intl.DisplayNames(locale, { type: "language" }),
		[locale],
	);

	return (
		<>
			<StepHeading title={t("nativeLanguage.title")}>
				{t("nativeLanguage.subtitle")}
			</StepHeading>
			<fieldset className="grid grid-cols-2 gap-2.5">
				<legend className="sr-only">{t("nativeLanguage.title")}</legend>
				{languages.map((language) => {
					const name = names.of(language.id);
					return (
						<OptionCard
							key={language.id}
							selected={selected === language.id}
							onClick={() => onSelect(language.id)}
							className="min-h-14 gap-3 px-3 py-2.5"
						>
							<LanguageFlag code={language.id} className="size-8" />
							<span className="min-w-0 flex-1">
								<span className="block truncate font-semibold text-ink text-sm">
									<bdi>{language.nativeName}</bdi>
								</span>
								{name &&
								name.toLowerCase() !== language.nativeName.toLowerCase() ? (
									<span className="block truncate text-slate-ink text-xs">
										{name}
									</span>
								) : null}
							</span>
						</OptionCard>
					);
				})}
			</fieldset>
		</>
	);
}
