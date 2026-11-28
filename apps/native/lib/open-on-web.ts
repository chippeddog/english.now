import * as WebBrowser from "expo-web-browser";
import { WEB_URL } from "@/lib/constants";

const LEGAL_URLS = {
	terms: "https://english.now/terms",
	privacy: "https://english.now/privacy",
} as const;

export function openOnWeb(path: string) {
	return WebBrowser.openBrowserAsync(`${WEB_URL}${path}`);
}

export function openLegalPage(page: keyof typeof LEGAL_URLS) {
	return WebBrowser.openBrowserAsync(LEGAL_URLS[page]);
}
