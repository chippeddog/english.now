import i18n, { type i18n as I18n, type InitOptions } from "i18next";
import resourcesToBackend from "i18next-resources-to-backend";
import {
	I18nextProvider,
	initReactI18next,
	Trans,
	useTranslation,
} from "react-i18next";

// Only English is eagerly loaded (for instant fallback and TypeScript type inference).
// All other languages are lazy-loaded on demand via i18next-resources-to-backend.
import en from "./locales/en";

export const defaultNS = "common";
export const fallbackLng = "en";

export const namespaces = ["app", "common", "onboarding", "home"] as const;
export type Namespace = (typeof namespaces)[number];

export const supportedLanguages = [
	"en",
	"uk",
	"fr",
	"es",
	"de",
	"pt",
	"it",
	"pl",
	"ja",
	"ko",
	"zh",
	"ar",
	"hi",
	"tr",
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

// Resources type is derived from the English locale for TypeScript augmentation.
// At runtime, only English is bundled; other languages are loaded lazily.
export const resources = { en } as const;

export const languageNames: Record<SupportedLanguage, string> = {
	en: "English",
	uk: "Українська",
	fr: "Français",
	es: "Español",
	de: "Deutsch",
	pt: "Português",
	it: "Italiano",
	pl: "Polski",
	ja: "日本語",
	ko: "한국어",
	zh: "中文",
	ar: "العربية",
	hi: "हिंदी",
	tr: "Türkçe",
};

const rtlLanguages: ReadonlySet<SupportedLanguage> = new Set(["ar"]);

/**
 * Check if a language uses right-to-left text direction.
 */
export function isRTL(lng: SupportedLanguage): boolean {
	return rtlLanguages.has(lng);
}

// English is bundled for instant availability; other languages are lazy-loaded.
function lazyLocales() {
	return resourcesToBackend(
		(language: string, namespace: string) =>
			import(`./locales/${language}/${namespace}.json`),
	);
}

function getInitOptions(lng: SupportedLanguage): InitOptions {
	return {
		lng,
		fallbackLng,
		defaultNS,
		ns: [...namespaces],
		partialBundledLanguages: true,
		resources: { en },
		interpolation: {
			escapeValue: false, // React already escapes values
		},
		react: {
			useSuspense: false,
		},
	};
}

/**
 * Create a separate i18next instance for one server request. Requests overlap
 * on the server, so sharing the global instance would render one visitor's page
 * in another visitor's language.
 */
export async function createI18n(lng: SupportedLanguage): Promise<I18n> {
	const instance = i18n.createInstance();
	await instance.use(lazyLocales()).init(getInitOptions(lng));
	return instance;
}

/**
 * Initialize the global i18next instance. Browser only: on the server use
 * `createI18n` instead.
 *
 * @param lng - Initial language to use (defaults to "en")
 */
export async function initI18n(lng: SupportedLanguage = "en") {
	setLanguageCookie(lng);

	if (i18n.isInitialized) {
		if (i18n.language !== lng) {
			await i18n.changeLanguage(lng);
		}
		return i18n;
	}

	await i18n.use(initReactI18next).use(lazyLocales()).init(getInitOptions(lng));

	return i18n;
}

/**
 * Persist the language choice to a cookie so the server can read it during SSR.
 * Max-age is 1 year.
 */
function setLanguageCookie(lng: string) {
	if (typeof document !== "undefined") {
		document.cookie = `interface-language=${lng};path=/;max-age=31536000;SameSite=Lax`;
	}
}

/**
 * Change the current language and persist the choice to localStorage + cookie.
 *
 * @param lng - The language code to switch to
 */
export function changeLanguage(lng: SupportedLanguage) {
	if (typeof localStorage !== "undefined") {
		localStorage.setItem("interface-language", lng);
	}
	setLanguageCookie(lng);
	return i18n.changeLanguage(lng);
}

/**
 * Check if a language is supported.
 */
export function isLanguageSupported(lng: string): lng is SupportedLanguage {
	return supportedLanguages.includes(lng as SupportedLanguage);
}

/**
 * Get browser's preferred language if supported, otherwise return fallback.
 */
export function getPreferredLanguage(): SupportedLanguage {
	return matchLanguage(
		typeof navigator === "undefined" ? [] : navigator.languages,
	);
}

/**
 * Pick the preferred language from an HTTP Accept-Language header,
 * e.g. "pt-BR,pt;q=0.9,en;q=0.8" -> "pt".
 */
export function parseAcceptLanguage(header = ""): SupportedLanguage {
	const ranges = header.split(",").map((range) => {
		const [tag = "", ...params] = range.trim().split(";");
		const quality = params.find((param) => param.trim().startsWith("q="));
		return { tag, quality: quality ? Number(quality.trim().slice(2)) : 1 };
	});
	return matchLanguage(
		ranges
			.filter(({ quality }) => quality > 0)
			.sort((a, b) => b.quality - a.quality)
			.map(({ tag }) => tag),
	);
}

/**
 * Return the first supported language, most preferred first. Handles regional
 * variants (e.g. "pt-BR" -> "pt", "zh-TW" -> "zh").
 */
function matchLanguage(languages: readonly string[]): SupportedLanguage {
	for (const lang of languages) {
		// Try exact match first (e.g., "en")
		if (isLanguageSupported(lang)) return lang;
		// Try base language (e.g., "pt-BR" -> "pt")
		const base = lang.split("-")[0] ?? "";
		if (isLanguageSupported(base)) return base;
	}

	return fallbackLng;
}

// Re-export hooks and components from react-i18next
export { I18nextProvider, useTranslation, Trans };

// Export i18n instance for advanced usage
export { i18n };
