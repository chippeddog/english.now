import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
	defaultOnboardingData,
	type OnboardingData,
	STEPS,
	type StepId,
} from "@/lib/onboarding-options";

const STORAGE_KEY = "onboarding-progress";

export type OnboardingProgress = { data: OnboardingData; step: StepId };

function parseStep(value: unknown): StepId {
	if (typeof value === "number") {
		return STEPS[Math.min(Math.max(value, 0), STEPS.length - 1)];
	}
	return STEPS.find((step) => step === value) ?? STEPS[0];
}

export async function loadOnboardingProgress(): Promise<OnboardingProgress | null> {
	try {
		const saved = await AsyncStorage.getItem(STORAGE_KEY);
		if (!saved) {
			return null;
		}
		const parsed = JSON.parse(saved);
		return {
			data: { ...defaultOnboardingData, ...parsed.data },
			step: parseStep(parsed.step),
		};
	} catch {
		return null;
	}
}

export async function saveOnboardingProgress(progress: OnboardingProgress) {
	try {
		await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
	} catch {}
}

export async function clearOnboardingProgress() {
	try {
		await AsyncStorage.removeItem(STORAGE_KEY);
	} catch {}
}

export function useSavedOnboardingProgress() {
	const [state, setState] = useState<{
		isHydrated: boolean;
		progress: OnboardingProgress | null;
	}>({ isHydrated: false, progress: null });

	useEffect(() => {
		loadOnboardingProgress().then((progress) =>
			setState({ isHydrated: true, progress }),
		);
	}, []);

	return state;
}
