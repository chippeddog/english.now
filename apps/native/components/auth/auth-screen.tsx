import { router } from "expo-router";
import type React from "react";
import {
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Logo } from "@/components/common/logo";
import { IconButton } from "@/components/ui/icon-button";
import { openLegalPage } from "@/lib/open-on-web";

type AuthScreenProps = {
	title: string;
	subtitle?: React.ReactNode;
	children: React.ReactNode;
	footer?: React.ReactNode;
	showLegal?: boolean;
	alignBottom?: boolean;
	avoidKeyboard?: boolean;
};

function goBack() {
	if (router.canGoBack()) {
		router.back();
		return;
	}
	router.replace("/");
}

export function AuthScreen({
	title,
	subtitle,
	children,
	footer,
	showLegal = false,
	alignBottom = false,
	avoidKeyboard = true,
}: AuthScreenProps) {
	return (
		<SafeAreaView className="flex-1">
			<View className="h-14 justify-center px-4">
				<IconButton icon="chevron-back" onPress={goBack} label="Back" />
			</View>
			<KeyboardAvoidingView
				className="flex-1"
				enabled={avoidKeyboard}
				behavior={Platform.OS === "ios" ? "padding" : undefined}
			>
				<ScrollView
					className="flex-1"
					contentContainerClassName="flex-grow px-5 pb-6"
					keyboardShouldPersistTaps="handled"
					keyboardDismissMode="interactive"
					showsVerticalScrollIndicator={false}
				>
					<View className="w-full max-w-md flex-1 self-center">
						{alignBottom ? <View className="flex-1" /> : null}
						<View className="items-center pt-2 pb-8">
							<Logo variant="none" size={84} />
							<Text
								className="mt-4 text-center font-bold text-[28px] text-ink leading-[34px] tracking-tight"
								accessibilityRole="header"
							>
								{title}
							</Text>
							{subtitle ? (
								<Text className="mt-2 text-center text-base text-ink-muted leading-6">
									{subtitle}
								</Text>
							) : null}
						</View>

						{children}

						{alignBottom ? null : <View className="flex-1" />}

						{footer ? (
							<View className={`items-center ${alignBottom ? "pt-6" : "pt-8"}`}>
								{footer}
							</View>
						) : null}
						{showLegal ? <AuthLegal /> : null}
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

export function InlineLink({
	label,
	onPress,
}: {
	label: string;
	onPress: () => void;
}) {
	return (
		<Text
			onPress={onPress}
			accessibilityRole="link"
			className="font-semibold text-accent"
		>
			{label}
		</Text>
	);
}

function AuthLegal() {
	return (
		<Text className="mt-4 text-center text-ink-faint text-xs leading-5">
			By continuing, you agree to our{"\n"}
			<Text
				onPress={() => openLegalPage("terms")}
				accessibilityRole="link"
				className="font-semibold text-ink-muted"
			>
				Terms & Conditions
			</Text>{" "}
			and{" "}
			<Text
				onPress={() => openLegalPage("privacy")}
				accessibilityRole="link"
				className="font-semibold text-ink-muted"
			>
				Privacy Policy
			</Text>
		</Text>
	);
}
