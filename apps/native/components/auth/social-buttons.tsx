import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { useColorScheme } from "@/hooks/use-color-scheme";
import {
	type SocialAuthResult,
	signInWithApple,
	signInWithGoogle,
} from "@/lib/social-auth";

type SocialButtonsProps = {
	onError: (message: string | null) => void;
	onEmailPress?: () => void;
	disabled?: boolean;
};

type Provider = "apple" | "google";

export function SocialButtons({
	onError,
	onEmailPress,
	disabled = false,
}: SocialButtonsProps) {
	const { isDarkColorScheme } = useColorScheme();
	const [isAppleAvailable, setIsAppleAvailable] = useState(false);
	const [pendingProvider, setPendingProvider] = useState<Provider | null>(null);

	useEffect(() => {
		if (Platform.OS !== "ios") {
			return;
		}
		AppleAuthentication.isAvailableAsync()
			.then(setIsAppleAvailable)
			.catch(() => setIsAppleAvailable(false));
	}, []);

	const run = async (
		provider: Provider,
		signIn: () => Promise<SocialAuthResult>,
	) => {
		if (pendingProvider) {
			return;
		}
		onError(null);
		setPendingProvider(provider);
		const { error } = await signIn();
		setPendingProvider(null);
		if (error) {
			onError(error);
		}
	};

	const isBlockedBy = (provider: Provider | "email") =>
		disabled || (pendingProvider !== null && pendingProvider !== provider);

	return (
		<View className="gap-3">
			{isAppleAvailable ? (
				<View
					style={{
						pointerEvents:
							isBlockedBy("apple") || pendingProvider === "apple"
								? "none"
								: "auto",
					}}
					className={
						isBlockedBy("apple") || pendingProvider === "apple"
							? "opacity-50"
							: ""
					}
				>
					<AppleAuthentication.AppleAuthenticationButton
						buttonType={
							AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
						}
						buttonStyle={
							isDarkColorScheme
								? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
								: AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
						}
						cornerRadius={28}
						style={{ height: 56, width: "100%" }}
						onPress={() => run("apple", signInWithApple)}
					/>
				</View>
			) : null}
			<Button
				label="Continue with Google"
				variant="soft"
				size="lg"
				icon="logo-google"
				onPress={() => run("google", signInWithGoogle)}
				disabled={isBlockedBy("google")}
				isLoading={pendingProvider === "google"}
			/>
			{onEmailPress ? (
				<Button
					label="Continue with Email"
					variant="soft"
					size="lg"
					icon="mail"
					onPress={onEmailPress}
					disabled={isBlockedBy("email")}
				/>
			) : null}
		</View>
	);
}

export function AuthDivider() {
	return (
		<View className="my-6 flex-row items-center gap-3">
			<View className="h-px flex-1 bg-line" />
			<Text className="text-[13px] text-ink-faint">or use email</Text>
			<View className="h-px flex-1 bg-line" />
		</View>
	);
}
