import Constants from "expo-constants";
import { Platform } from "react-native";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);
// The Android emulator reaches the host machine's loopback through this alias.
const ANDROID_EMULATOR_HOST = "10.0.2.2";

// A physical device can't reach the dev machine through a loopback URL, so in development
// native builds swap it for the host Metro is served from. Web uses the page's own host so the
// SameSite=Lax session cookie stays same-site (e.g. a page on a LAN IP calling localhost is cross-site).
function getDevHost() {
	if (Platform.OS === "web") {
		return typeof window === "undefined" ? undefined : window.location.hostname;
	}

	const hostUri =
		Constants.expoConfig?.hostUri ??
		Constants.expoGoConfig?.debuggerHost ??
		Constants.manifest2?.extra?.expoGo?.debuggerHost;
	const host = hostUri?.split(":")[0];
	if (!host) {
		return undefined;
	}

	// A tunnel only forwards Metro's port, so the API must keep its configured URL.
	if (host.endsWith(".exp.direct") || host.includes("ngrok")) {
		return undefined;
	}

	// Metro started with --localhost on an emulator reports a loopback host that points at the
	// emulator itself.
	if (
		Platform.OS === "android" &&
		LOOPBACK_HOSTS.has(host) &&
		isAndroidEmulator()
	) {
		return ANDROID_EMULATOR_HOST;
	}

	return host;
}

function isAndroidEmulator() {
	const { Fingerprint = "", Model = "" } = Platform.constants as {
		Fingerprint?: string;
		Model?: string;
	};
	return (
		/generic|emulator|sdk_gphone/i.test(Fingerprint) ||
		/emulator|android sdk built for/i.test(Model)
	);
}

function resolveDevUrl(configured: string) {
	if (!__DEV__) {
		return configured;
	}

	const devHost = getDevHost();
	if (!devHost) {
		return configured;
	}

	try {
		const url = new URL(configured);
		if (!LOOPBACK_HOSTS.has(url.hostname)) {
			return configured;
		}
		url.hostname = devHost;
		return url.origin;
	} catch {
		return configured;
	}
}

export const SERVER_URL = resolveDevUrl(
	process.env.EXPO_PUBLIC_SERVER_URL ?? "",
);

// Auth callback URLs are built from this, so it must be a server trusted origin or auth returns 403.
export const WEB_URL = resolveDevUrl(
	process.env.EXPO_PUBLIC_WEB_URL || "https://english.now",
);

if (__DEV__) {
	if (!SERVER_URL) {
		console.warn(
			"[config] EXPO_PUBLIC_SERVER_URL is not set; API and auth requests will fail.",
		);
	} else {
		console.info(`[config] API ${SERVER_URL} · web ${WEB_URL}`);
	}
}
