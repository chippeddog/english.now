import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { SERVER_URL } from "@/lib/constants";

export const authClient = createAuthClient({
	baseURL: SERVER_URL,
	plugins: [
		expoClient({
			scheme: Constants.expoConfig?.scheme as string,
			storagePrefix: Constants.expoConfig?.scheme as string,
			storage: SecureStore,
		}),
	],
});

// On web the browser attaches the httpOnly session cookie itself (with credentials: "include"),
// and SecureStore has no web implementation, so reading the stored cookie would throw.
export function getAuthCredentials(): RequestCredentials {
	return Platform.OS === "web" ? "include" : "omit";
}

export async function getAuthRequestInit(): Promise<
	Pick<RequestInit, "credentials"> & { headers: Record<string, string> }
> {
	const credentials = getAuthCredentials();
	if (Platform.OS === "web") {
		return { credentials, headers: {} };
	}
	const cookie = await authClient.getCookie();
	return { credentials, headers: cookie ? { Cookie: cookie } : {} };
}
