import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
	WELCOME_TIMING,
	WelcomeBackdrop,
	WelcomeHero,
	WelcomeReveal,
} from "@/components/auth/welcome-hero";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { openLegalPage } from "@/lib/open-on-web";

const revealDelay = (order: number) =>
	WELCOME_TIMING.contentDelay + order * WELCOME_TIMING.contentStagger;

export default function WelcomeScreen() {
	const insets = useSafeAreaInsets();

	return (
		<SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
			<ScrollView
				className="flex-1"
				contentContainerClassName="flex-grow"
				contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
				bounces={false}
				showsVerticalScrollIndicator={false}
			>
				<View className="min-h-[260px] flex-1 justify-center px-4 py-6">
					<WelcomeHero />
				</View>

				<WelcomeBackdrop />

				<View className="w-full max-w-md self-center px-6">
					<WelcomeReveal delay={revealDelay(0)}>
						<View className="items-center">
							<Logo variant="none" size={90} />
						</View>
					</WelcomeReveal>

					<WelcomeReveal delay={revealDelay(1)}>
						<Text
							className="mt-6 text-center font-bold text-[30px] text-ink leading-[36px] tracking-tight"
							accessibilityRole="header"
						>
							Speak English{"\n"}with confidence.
						</Text>
						<Text className="mt-3 text-center text-base text-ink-muted leading-6">
							Real conversations with an AI tutor and instant feedback on what
							you say.
						</Text>
					</WelcomeReveal>

					<WelcomeReveal delay={revealDelay(2)}>
						<View className="mt-8 gap-3">
							<Button
								label="Get started"
								size="lg"
								onPress={() => router.push("/onboarding")}
							/>
							<Button
								label="Already have an account?"
								size="lg"
								variant="glass"
								onPress={() => router.push("/sign-in")}
							/>
						</View>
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
					</WelcomeReveal>
				</View>
			</ScrollView>
		</SafeAreaView>
	);
}
