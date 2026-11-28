import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { AuthInput } from "@/components/auth/auth-input";
import { AuthScreen, InlineLink } from "@/components/auth/auth-screen";
import { FormMessage } from "@/components/auth/form-message";
import { AuthDivider, SocialButtons } from "@/components/auth/social-buttons";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { WEB_URL } from "@/lib/constants";

const MIN_PASSWORD_LENGTH = 8;

export default function SignUpScreen() {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sentToEmail, setSentToEmail] = useState<string | null>(null);

	const handleSignUp = async () => {
		if (!name.trim() || !email.trim() || !password) {
			setError("Fill in your name, email, and password.");
			return;
		}
		if (password.length < MIN_PASSWORD_LENGTH) {
			setError(
				`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`,
			);
			return;
		}

		setIsLoading(true);
		setError(null);

		const { error: signUpError } = await authClient.signUp.email({
			name: name.trim(),
			email: email.trim(),
			password,
			callbackURL: `${WEB_URL}/home`,
		});

		setIsLoading(false);

		if (signUpError) {
			setError(
				signUpError.message || "Couldn't create your account. Try again.",
			);
			return;
		}

		setSentToEmail(email.trim());
		setPassword("");
	};

	if (sentToEmail) {
		return (
			<AuthScreen
				title="Check your email"
				subtitle={`We sent a verification link to ${sentToEmail}. Open it to activate your account, then sign in.`}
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
			title="Create your account"
			subtitle={
				<>
					Already have an account?{" "}
					<InlineLink
						label="Sign in"
						onPress={() => router.replace("/sign-in")}
					/>
				</>
			}
			showLegal
		>
			<FormMessage message={error} />

			<SocialButtons onError={setError} disabled={isLoading} />

			<AuthDivider />

			<AuthInput
				label="Name"
				placeholder="Your name"
				value={name}
				onChangeText={setName}
				autoComplete="name"
				textContentType="name"
				returnKeyType="next"
			/>
			<AuthInput
				label="Email"
				placeholder="you@example.com"
				value={email}
				onChangeText={setEmail}
				keyboardType="email-address"
				autoCapitalize="none"
				autoComplete="email"
				textContentType="emailAddress"
				returnKeyType="next"
			/>
			<AuthInput
				label="Password"
				placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
				value={password}
				onChangeText={setPassword}
				canToggleSecure
				autoComplete="new-password"
				textContentType="newPassword"
				returnKeyType="go"
				onSubmitEditing={handleSignUp}
			/>

			<View className="mt-1">
				<Button
					label="Create account"
					onPress={handleSignUp}
					isLoading={isLoading}
				/>
			</View>
		</AuthScreen>
	);
}
