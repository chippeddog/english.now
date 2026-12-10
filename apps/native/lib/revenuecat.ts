import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import Purchases, { type CustomerInfo } from "react-native-purchases";
import { apiFetch } from "@/lib/api";
import type { RouterOutputs } from "@/lib/api-types";
import { queryClient, trpc } from "@/lib/trpc";

const iosKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const androidKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
const testKey = process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
const apiKey = Platform.select({
	ios: iosKey?.startsWith("appl_") ? iosKey : undefined,
	android: androidKey?.startsWith("goog_") ? androidKey : undefined,
});
const usesTestStore =
	Platform.OS !== "web" && __DEV__ && !!testKey?.startsWith("test_");
const sdkKey = usesTestStore ? testKey : apiKey;
const entitlementId = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT;

let account: string | null = null;
let operations = Promise.resolve<unknown>(undefined);
let syncing:
	| {
			userId: string;
			result: Promise<RouterOutputs["profile"]["getBillingStatus"]>;
	  }
	| undefined;

function enqueue<T>(work: () => Promise<T>) {
	const result = operations.then(work);
	operations = result.catch(() => undefined);
	return result;
}

export function hasNativeEntitlement(info: CustomerInfo) {
	if (!entitlementId) return false;
	const entitlement = info.entitlements.active[entitlementId];
	return (
		!!entitlement &&
		["APP_STORE", "PLAY_STORE", "TEST_STORE"].includes(entitlement.store)
	);
}

async function selectAccount(userId: string) {
	if (!sdkKey) throw new Error("The store is unavailable in this build.");
	if (!(await Purchases.isConfigured())) {
		Purchases.configure({ apiKey: sdkKey, appUserID: userId });
		return;
	}
	if ((await Purchases.getAppUserID()) === userId) return;
	if (!(await Purchases.isAnonymous())) await Purchases.logOut();
	await Purchases.logIn(userId);
}

export function withRevenueCat<T>(userId: string, work: () => Promise<T>) {
	return enqueue(async () => {
		if (account !== userId)
			throw new Error("Your account changed. Open the paywall again.");
		await selectAccount(userId);
		if (account !== userId) throw new Error("Your account changed.");
		return work();
	});
}

export function refreshNativeSubscription(userId: string) {
	if (syncing?.userId === userId) return syncing.result;
	const result = syncNativeSubscription(userId).finally(() => {
		if (syncing?.result === result) syncing = undefined;
	});
	syncing = { userId, result };
	return result;
}

async function syncNativeSubscription(userId: string) {
	if (account !== userId) throw new Error("Your account changed.");
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 15_000);
	let summary: RouterOutputs["profile"]["getBillingStatus"];
	try {
		const response = await apiFetch("/api/revenuecat/sync", {
			method: "POST",
			body: JSON.stringify({ userId }),
			signal: controller.signal,
		});
		if (!response.ok)
			throw new Error(`Subscription sync failed (${response.status})`);
		summary = await response.json();
	} catch (error) {
		throw new Error(
			"Couldn't verify your subscription. Try again in a moment.",
			{ cause: error },
		);
	} finally {
		clearTimeout(timeout);
	}
	if (account !== userId) throw new Error("Your account changed.");
	queryClient.setQueryData(trpc.profile.getBillingStatus.queryKey(), summary);
	void queryClient.invalidateQueries();
	return summary;
}

export function useNativeBillingAvailable() {
	const { data } = useQuery({
		...trpc.meta.capabilities.queryOptions(),
		enabled: !!(sdkKey && entitlementId),
		staleTime: 60_000,
	});
	return !!(
		sdkKey &&
		entitlementId &&
		data?.revenueCat &&
		(!usesTestStore || data.revenueCatEnvironment === "sandbox")
	);
}

export function useRevenueCatAccount(userId: string | null) {
	const enabled = useNativeBillingAvailable();
	useEffect(() => {
		if (!enabled || !userId) {
			account = null;
			if (sdkKey) {
				void enqueue(async () => {
					if (
						(await Purchases.isConfigured()) &&
						!(await Purchases.isAnonymous())
					) {
						await Purchases.logOut();
					}
				}).catch((error) => console.warn("RevenueCat sign-out failed", error));
			}
			return;
		}
		account = userId;
		let active = true;
		const syncIfNeeded = (info: CustomerInfo) => {
			if (!active || account !== userId) return;
			const summary = queryClient.getQueryData(
				trpc.profile.getBillingStatus.queryKey(),
			);
			const wasNative =
				summary?.provider === "app_store" ||
				summary?.provider === "play_store" ||
				summary?.provider === "test_store";
			if (hasNativeEntitlement(info) ? !summary?.isPro : wasNative) {
				void refreshNativeSubscription(userId).catch((error) =>
					console.warn("RevenueCat account refresh failed", error),
				);
			}
		};
		Purchases.addCustomerInfoUpdateListener(syncIfNeeded);
		const refresh = () => {
			void withRevenueCat(userId, () => Purchases.getCustomerInfo())
				.then(syncIfNeeded)
				.catch((error) =>
					console.warn("RevenueCat account refresh failed", error),
				);
		};
		refresh();
		const listener = AppState.addEventListener("change", (state) => {
			if (state === "active") {
				void queryClient.invalidateQueries({
					queryKey: trpc.profile.getBillingStatus.queryKey(),
				});
				void queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				});
				refresh();
			}
		});
		return () => {
			active = false;
			listener.remove();
			Purchases.removeCustomerInfoUpdateListener(syncIfNeeded);
		};
	}, [enabled, userId]);
}
