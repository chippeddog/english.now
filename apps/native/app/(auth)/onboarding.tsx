import { router } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { STEPS } from "@/lib/onboarding-options";
import { useSavedOnboardingProgress } from "@/lib/onboarding-storage";

// The welcome screen already introduces the app, so guests start at the first question.
const GUEST_STEPS = STEPS.filter((step) => step !== "welcome");

function exitToWelcome() {
	if (router.canGoBack()) {
		router.back();
		return;
	}
	router.replace("/");
}

export default function GuestOnboardingScreen() {
	const { isHydrated, progress } = useSavedOnboardingProgress();

	if (!isHydrated) {
		return (
			<View className="flex-1 items-center justify-center bg-subtle">
				<ActivityIndicator />
			</View>
		);
	}

	return (
		<OnboardingFlow
			steps={GUEST_STEPS}
			initialProgress={progress}
			submitLabel="Create account"
			planSubtitle="Create a free account to save your plan and start learning"
			onSubmit={() => router.push("/sign-up")}
			onExit={exitToWelcome}
		/>
	);
}
