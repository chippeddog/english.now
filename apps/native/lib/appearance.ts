import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";
import { useSyncExternalStore } from "react";

export type AppearancePreference = "light" | "dark" | "system";

export const APPEARANCE_OPTIONS: AppearancePreference[] = [
	"dark",
	"light",
	"system",
];

const STORAGE_KEY = "appearance-preference";

let preference: AppearancePreference = "system";
const listeners = new Set<() => void>();

function isPreference(value: unknown): value is AppearancePreference {
	return value === "light" || value === "dark" || value === "system";
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

function getPreference() {
	return preference;
}

function apply(next: AppearancePreference) {
	preference = next;
	colorScheme.set(next);
	for (const listener of listeners) listener();
}

export async function restoreAppearancePreference() {
	try {
		const saved = await AsyncStorage.getItem(STORAGE_KEY);
		if (isPreference(saved)) {
			apply(saved);
		}
	} catch {}
}

export function setAppearancePreference(next: AppearancePreference) {
	if (next === preference) return;
	apply(next);
	AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
}

export function useAppearancePreference() {
	return useSyncExternalStore(subscribe, getPreference, getPreference);
}
