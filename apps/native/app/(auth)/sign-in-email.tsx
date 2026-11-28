import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, Text, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthInput } from "@/components/auth/auth-input";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { WEB_URL } from "@/lib/constants";
import { queryClient } from "@/utils/trpc";

export default function SignInEmailSheet() {
	const insets = useSafeAreaInsets();
	const passwordRef = useRef<TextInputInstance>(null);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [needsVerification, setNeedsVerification] = useState(false);

	const handleSignIn = async () => {
		if (!email.trim() || !password) {
			setError("Enter your email and password.");
			return;
		}

		setIsLoading(true);
		setError(null);
		setInfo(null);
		setNeedsVerification(false);

		const { error: signInError } = await authClient.signIn.email({
			email: email.trim(),
			password,
		});

		setIsLoading(false);

		if (signInError) {
			if (signInError.code === "EMAIL_NOT_VERIFIED") {
				setNeedsVerification(true);
				setError("Verify your email first. Check your inbox for the link.");
				return;
			}
			setError(signInError.message || "Couldn't sign in. Try again.");
			return;
		}

		queryClient.invalidateQueries();
	};

	const handleResendVerification = async () => {
		setError(null);
		const { error: resendError } = await authClient.sendVerificationEmail({
			email: email.trim(),
			callbackURL: `${WEB_URL}/home`,
		});
		if (resendError) {
			setError(
				resendError.message || "Couldn't resend the verification email.",
			);
			return;
		}
		setNeedsVerification(false);
		setInfo("Verification email sent. Check your inbox.");
	};

	const openForgotPassword = () => {
		router.back();
		router.push("/forgot-password");
	};

	return (
		<View
			className="px-6 pt-8"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<Text
				className="mb-6 text-center font-bold text-[22px] text-ink tracking-tight"
				accessibilityRole="header"
			>
				Sign in with email
			</Text>

			<FormMessage message={error} />
			<FormMessage message={info} variant="success" />

			{needsVerification ? (
				<Pressable
					onPress={handleResendVerification}
					accessibilityRole="button"
					hitSlop={8}
					className="mb-4 self-start"
				>
					<Text className="font-semibold text-[15px] text-accent">
						Resend verification email
					</Text>
				</Pressable>
			) : null}

			<AuthInput
				label="Email"
				placeholder="you@example.com"
				value={email}
				onChangeText={setEmail}
				autoFocus
				keyboardType="email-address"
				autoCapitalize="none"
				autoCorrect={false}
				autoComplete="email"
				textContentType="emailAddress"
				returnKeyType="next"
				submitBehavior="submit"
				onSubmitEditing={() => passwordRef.current?.focus()}
			/>
			<AuthInput
				ref={passwordRef}
				label="Password"
				placeholder="Your password"
				value={password}
				onChangeText={setPassword}
				canToggleSecure
				autoComplete="password"
				textContentType="password"
				returnKeyType="go"
				onSubmitEditing={handleSignIn}
				trailing={
					<Pressable
						onPress={openForgotPassword}
						accessibilityRole="link"
						hitSlop={8}
					>
						<Text className="font-semibold text-[13px] text-accent">
							Forgot password?
						</Text>
					</Pressable>
				}
			/>

			<View className="mt-2">
				<Button
					label="Sign in"
					size="lg"
					onPress={handleSignIn}
					isLoading={isLoading}
				/>
			</View>
		</View>
	);
}
