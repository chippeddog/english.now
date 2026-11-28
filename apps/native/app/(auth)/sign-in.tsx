import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { AuthScreen, InlineLink } from "@/components/auth/auth-screen";
import { FormMessage } from "@/components/auth/form-message";
import { SocialButtons } from "@/components/auth/social-buttons";

export default function SignInScreen() {
	const [error, setError] = useState<string | null>(null);

	return (
		<AuthScreen
			alignBottom
			avoidKeyboard={false}
			title="Welcome back!"
			subtitle="Good to see you again. Pick up where you left off."
			footer={
				<Text className="text-[15px] text-ink-muted">
					New to english.now?{" "}
					<InlineLink
						label="Get started"
						onPress={() => router.replace("/onboarding")}
					/>
				</Text>
			}
			showLegal
		>
			<FormMessage message={error} />
			<SocialButtons
				onError={setError}
				onEmailPress={() => {
					setError(null);
					router.push("/sign-in-email");
				}}
			/>
		</AuthScreen>
	);
}
