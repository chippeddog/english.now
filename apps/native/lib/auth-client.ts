import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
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

export async function getAuthHeaders(): Promise<Record<string, string>> {
	const cookie = await authClient.getCookie();
	return cookie ? { Cookie: cookie } : {};
}
