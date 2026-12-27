import {
	createI18n,
	getPreferredLanguage,
	initI18n,
	isLanguageSupported,
	parseAcceptLanguage,
	type SupportedLanguage,
} from "@english.now/i18n";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader } from "@tanstack/react-start/server";

/** Loads translations for this visitor. The server gets one instance per request. */
export const loadI18n = createIsomorphicFn()
	.server(() => {
		const saved = getCookie("interface-language");
		return createI18n(
			saved && isLanguageSupported(saved)
				? saved
				: parseAcceptLanguage(getRequestHeader("accept-language")),
		);
	})
	.client(() => initI18n(getBrowserLanguage()));

function getBrowserLanguage(): SupportedLanguage {
	const candidates = [
		document.cookie.match(/(?:^|;\s*)interface-language=([^;]+)/)?.[1],
		localStorage.getItem("interface-language"),
		// First visit: keep the language the server rendered, so hydration matches.
		document.documentElement.lang,
	];
	return (
		(candidates.find((lang) => lang && isLanguageSupported(lang)) as
			| SupportedLanguage
			| undefined) ?? getPreferredLanguage()
	);
}
