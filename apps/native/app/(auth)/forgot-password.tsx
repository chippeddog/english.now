import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AuthInput } from "@/components/auth/auth-input";
import { AuthScreen, InlineLink } from "@/components/auth/auth-screen";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { WEB_URL } from "@/lib/constants";

export default function ForgotPasswordScreen() {
	const [email, setEmail] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSent, setIsSent] = useState(false);

	const handleSubmit = async () => {
		if (!email.trim()) {
			setError("Enter the email you signed up with.");
			return;
		}

		setIsLoading(true);
		setError(null);

		const { error: resetError } = await authClient.requestPasswordReset({
			email: email.trim(),
			redirectTo: `${WEB_URL}/reset-password`,
		});

		setIsLoading(false);

		if (resetError) {
			setError(
				resetError.message || "Couldn't send the reset email. Try again.",
			);
			return;
		}

		setIsSent(true);
	};

	if (isSent) {
		return (
			<AuthScreen
				title="Check your email"
				subtitle={`If an account exists for ${email.trim()}, you'll get a link to reset your password.`}
			>
				<Button
					label="Back to sign in"
					onPress={() => router.replace("/sign-in")}
				/>
			</AuthScreen>
		);
	}

	return (
		<AuthScreen
			title="Reset your password"
			subtitle={
				<>
					Remembered it?{" "}
					<InlineLink
						label="Sign in"
						onPress={() => router.replace("/sign-in")}
					/>
				</>
			}
		>
			<FormMessage message={error} />

			<AuthInput
				label="Email"
				placeholder="you@example.com"
				value={email}
				onChangeText={setEmail}
				keyboardType="email-address"
				autoCapitalize="none"
				autoComplete="email"
				textContentType="emailAddress"
				returnKeyType="send"
				onSubmitEditing={handleSubmit}
			/>

			<View className="mt-1">
				<Button
					label="Send reset link"
					onPress={handleSubmit}
					isLoading={isLoading}
				/>
			</View>
		</AuthScreen>
	);
}
