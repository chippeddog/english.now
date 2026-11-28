import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { apiFetch } from "@/lib/api";
import {
	isOnboardingComplete,
	type OnboardingData,
	STEPS,
} from "@/lib/onboarding-options";
import {
	clearOnboardingProgress,
	useSavedOnboardingProgress,
} from "@/lib/onboarding-storage";
import { signOut } from "@/lib/social-auth";
import { queryClient, trpc } from "@/utils/trpc";

type OnboardingPayload = {
	nativeLanguage: string;
	proficiencyLevel: string;
	dailyGoal: number;
	focusAreas: string[];
	interests: string[];
	goal: string;
	timezone: string;
};

function getTimezone() {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
	} catch {
		return "UTC";
	}
}

function toPayload(data: OnboardingData): OnboardingPayload {
	return {
		nativeLanguage: data.nativeLanguage || "en",
		proficiencyLevel: data.level || "beginner",
		dailyGoal: Number.parseInt(data.time, 10) || 15,
		focusAreas: data.focus.length > 0 ? data.focus : ["speaking"],
		interests: data.interests,
		goal: data.goal || "personal",
		timezone: getTimezone(),
	};
}

export default function OnboardingScreen() {
	const { isHydrated, progress } = useSavedOnboardingProgress();
	const [isSigningOut, setIsSigningOut] = useState(false);
	const hasAutoSubmitted = useRef(false);

	const saveOnboardingMutation = useMutation({
		mutationFn: async (input: OnboardingPayload) => {
			const response = await apiFetch("/api/profile/onboarding", {
				method: "POST",
				body: JSON.stringify(input),
			});
			if (!response.ok) {
				throw new Error("Failed to save your answers. Please try again.");
			}
			return response.json();
		},
		onSuccess: async () => {
			await clearOnboardingProgress();
			await queryClient.invalidateQueries({
				queryKey: trpc.profile.get.queryKey(),
			});
		},
	});

	// Answers collected before sign-up are submitted without asking again.
	const hasFinishedBeforeSignUp =
		progress?.step === "plan" && isOnboardingComplete(progress.data);

	useEffect(() => {
		if (!hasFinishedBeforeSignUp || !progress || hasAutoSubmitted.current) {
			return;
		}
		hasAutoSubmitted.current = true;
		saveOnboardingMutation.mutate(toPayload(progress.data));
	}, [hasFinishedBeforeSignUp, progress, saveOnboardingMutation]);

	const handleSignOut = async () => {
		setIsSigningOut(true);
		await clearOnboardingProgress();
		await signOut();
		setIsSigningOut(false);
	};

	if (
		!isHydrated ||
		(hasFinishedBeforeSignUp && !saveOnboardingMutation.isError)
	) {
		return (
			<View className="flex-1 items-center justify-center gap-3 bg-subtle">
				<ActivityIndicator />
				{hasFinishedBeforeSignUp ? (
					<Text className="text-base text-ink-muted">
						Setting up your plan…
					</Text>
				) : null}
			</View>
		);
	}

	return (
		<OnboardingFlow
			steps={STEPS}
			initialProgress={progress}
			submitLabel="Start Learning"
			onSubmit={(data) => saveOnboardingMutation.mutate(toPayload(data))}
			isSubmitting={saveOnboardingMutation.isPending}
			error={saveOnboardingMutation.error?.message ?? null}
			headerAction={{
				icon: "log-out-outline",
				label: "Sign out",
				onPress: handleSignOut,
				disabled: isSigningOut,
			}}
		/>
	);
}
