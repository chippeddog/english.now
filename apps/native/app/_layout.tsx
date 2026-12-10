import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import React, { useEffect } from "react";
import {
	ActivityIndicator,
	Platform,
	Pressable,
	Text,
	View,
} from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { setAndroidNavigationBar } from "@/lib/android-navigation-bar";
import { restoreAppearancePreference } from "@/lib/appearance";
import { authClient } from "@/lib/auth-client";
import { useRevenueCatAccount } from "@/lib/revenuecat";
import { signOut } from "@/lib/social-auth";
import { PALETTE } from "@/lib/theme";
import { queryClient, trpc } from "@/lib/trpc";

function navigationTheme(scheme: "light" | "dark"): typeof DefaultTheme {
	const base = scheme === "dark" ? DarkTheme : DefaultTheme;
	const colors = PALETTE[scheme];
	return {
		...base,
		colors: {
			...base.colors,
			background: colors.canvas,
			card: colors.surface,
			border: colors.line,
			primary: colors.accent,
			text: colors.ink,
		},
	};
}

const NAVIGATION_THEMES = {
	light: navigationTheme("light"),
	dark: navigationTheme("dark"),
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const { colorScheme, isDarkColorScheme } = useColorScheme();
	const [isColorSchemeLoaded, setIsColorSchemeLoaded] = React.useState(false);

	useEffect(() => {
		restoreAppearancePreference().finally(() => setIsColorSchemeLoaded(true));
	}, []);

	useEffect(() => {
		if (Platform.OS === "web") {
			document.documentElement.classList.add("bg-canvas");
		}
		setAndroidNavigationBar(colorScheme);
		SystemUI.setBackgroundColorAsync(PALETTE[colorScheme].canvas).catch(
			() => {},
		);
	}, [colorScheme]);

	if (!isColorSchemeLoaded) {
		return null;
	}

	return (
		<QueryClientProvider client={queryClient}>
			<ThemeProvider value={NAVIGATION_THEMES[colorScheme]}>
				<StatusBar style={isDarkColorScheme ? "light" : "dark"} />
				<GestureHandlerRootView style={{ flex: 1 }}>
					<RootNavigator />
				</GestureHandlerRootView>
			</ThemeProvider>
		</QueryClientProvider>
	);
}

function RootNavigator() {
	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const [hasLoadedSession, setHasLoadedSession] = React.useState(false);

	useEffect(() => {
		if (!isSessionPending) {
			setHasLoadedSession(true);
		}
	}, [isSessionPending]);

	const isSignedIn = !!session?.user;
	useRevenueCatAccount(session?.user.id ?? null);

	const profileQuery = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: isSignedIn,
	});
	const isOnboarded = !!profileQuery.data?.isOnboardingCompleted;

	const enrollmentQuery = useQuery({
		...trpc.content.getEnrollment.queryOptions(),
		enabled: isSignedIn && isOnboarded,
	});
	const isEnrolled = !!enrollmentQuery.data;

	const isUserStateLoading =
		isSignedIn &&
		(profileQuery.isPending || (isOnboarded && enrollmentQuery.isPending));

	const userStateError =
		isSignedIn &&
		(profileQuery.isError || (isOnboarded && enrollmentQuery.isError));

	useEffect(() => {
		if (hasLoadedSession && !isUserStateLoading) {
			SplashScreen.hideAsync();
		}
	}, [hasLoadedSession, isUserStateLoading]);

	if (!hasLoadedSession) {
		return null;
	}

	if (isUserStateLoading) {
		return (
			<View className="flex-1 items-center justify-center bg-canvas">
				<ActivityIndicator />
			</View>
		);
	}

	if (userStateError) {
		return (
			<View className="flex-1 items-center justify-center gap-4 bg-canvas px-6">
				<Text className="text-center text-base text-ink">
					Couldn't load your profile. Check your connection and try again.
				</Text>
				<Pressable
					onPress={() => {
						profileQuery.refetch();
						enrollmentQuery.refetch();
					}}
					accessibilityRole="button"
					className="rounded-xl border border-line-strong px-5 py-2.5 active:opacity-70"
				>
					<Text className="font-medium text-ink">Try Again</Text>
				</Pressable>
				<Pressable onPress={() => signOut()} accessibilityRole="button">
					<Text className="text-ink-muted text-sm">Sign out</Text>
				</Pressable>
			</View>
		);
	}

	return (
		<Stack>
			<Stack.Protected guard={isSignedIn && isOnboarded && isEnrolled}>
				<Stack.Screen name="(app)" options={{ headerShown: false }} />
			</Stack.Protected>
			<Stack.Protected guard={isSignedIn && isOnboarded && !isEnrolled}>
				<Stack.Screen name="generating" options={{ headerShown: false }} />
			</Stack.Protected>
			<Stack.Protected guard={isSignedIn && !isOnboarded}>
				<Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
			</Stack.Protected>
			<Stack.Protected guard={!isSignedIn}>
				<Stack.Screen name="(auth)" options={{ headerShown: false }} />
			</Stack.Protected>
		</Stack>
	);
}
