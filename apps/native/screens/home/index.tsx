import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { TabScreen } from "@/components/tab-screen";
import { authClient } from "@/lib/auth-client";
import { getDeviceTimezone } from "@/lib/date";
import { openOnWeb } from "@/lib/open-on-web";
import { panelShadow, SERIF_FONT, useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/lib/trpc";
import { DailyReviewCards } from "@/screens/home/components/daily-review-cards";
import { PracticeHub } from "@/screens/home/components/practice-hub";
import { TutorPracticeCard } from "@/screens/home/components/tutor-practice-card";

function getGreeting(timezone: string, firstName: string) {
	let hour = new Date().getHours();
	try {
		hour = Number(
			new Intl.DateTimeFormat("en-US", {
				hour: "numeric",
				hourCycle: "h23",
				timeZone: timezone,
			}).format(new Date()),
		);
	} catch {
		// Fall back to device local hour if timezone is invalid.
	}
	if (hour >= 5 && hour < 12) return `Good morning, ${firstName}`;
	if (hour >= 12 && hour < 18) return `Good afternoon, ${firstName}`;
	return `Good evening, ${firstName}`;
}

function formatTodayDate(timezone: string) {
	try {
		return new Intl.DateTimeFormat("en-US", {
			weekday: "long",
			month: "long",
			day: "numeric",
			timeZone: timezone,
		}).format(new Date());
	} catch {
		return new Intl.DateTimeFormat("en-US", {
			weekday: "long",
			month: "long",
			day: "numeric",
		}).format(new Date());
	}
}

export function Home() {
	const colors = useThemeColors();
	const { data: session } = authClient.useSession();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const timezone = profile?.timezone || getDeviceTimezone();
	const firstName = session?.user.name?.split(" ")[0] || "Learner";

	const [isRefreshing, setIsRefreshing] = useState(false);

	const invalidateHome = useCallback(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: trpc.profile.pathKey() }),
			queryClient.invalidateQueries({ queryKey: trpc.practice.pathKey() }),
			queryClient.invalidateQueries({ queryKey: trpc.vocabulary.pathKey() }),
			queryClient.invalidateQueries({ queryKey: trpc.mistakeBank.pathKey() }),
			queryClient.invalidateQueries({ queryKey: trpc.grammar.pathKey() }),
		]);
	}, []);

	const refresh = useCallback(async () => {
		setIsRefreshing(true);
		try {
			await invalidateHome();
		} finally {
			setIsRefreshing(false);
		}
	}, [invalidateHome]);

	useFocusEffect(
		useCallback(() => {
			void queryClient.invalidateQueries({
				queryKey: trpc.vocabulary.getReviewCounts.queryKey(),
			});
			void queryClient.invalidateQueries({
				queryKey: trpc.mistakeBank.summary.queryKey(),
			});
			void queryClient.invalidateQueries({
				queryKey: trpc.practice.pathKey(),
			});

			const listener = AppState.addEventListener("change", (state) => {
				if (state === "active") {
					void invalidateHome();
				}
			});
			return () => listener.remove();
		}, [invalidateHome]),
	);

	const openWebPage = useCallback(
		async (path: string) => {
			try {
				const result = await openOnWeb(path);
				if (result.type !== "opened") {
					await invalidateHome();
				}
			} catch {
				showMessage("Couldn't open page", "Please try again.");
			}
		},
		[invalidateHome],
	);

	return (
		<TabScreen refreshing={isRefreshing} onRefresh={refresh}>
			<View className="mb-5 pt-1">
				<Text className="mb-1 font-medium text-ink-muted text-sm">
					{formatTodayDate(timezone)}
				</Text>
				<Text
					accessibilityRole="header"
					className="text-[32px] text-ink leading-[36px] tracking-tight"
					style={{ fontFamily: SERIF_FONT }}
				>
					{getGreeting(timezone, firstName)}
				</Text>
			</View>

			<View className="gap-6">
				<TutorPracticeCard onOpenWeb={(path) => void openWebPage(path)} />

				<DailyReviewCards onOpenWeb={(path) => void openWebPage(path)} />

				<PracticeHub onOpenWeb={(path) => void openWebPage(path)} />

				<Pressable
					onPress={() => void openWebPage("/sessions")}
					accessibilityRole="button"
					accessibilityLabel="Recent sessions. Resume practice or review your feedback"
					className="flex-row items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-subtle"
					style={panelShadow}
				>
					<View className="min-w-0 flex-1 flex-row items-center gap-3">
						<View className="size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-subtle">
							<Ionicons name="time-outline" size={18} color={colors.inkMuted} />
						</View>
						<View className="min-w-0 flex-1">
							<Text className="font-medium text-ink text-sm" numberOfLines={1}>
								Recent sessions
							</Text>
							<Text className="text-ink-muted text-xs" numberOfLines={1}>
								Resume practice or review your feedback
							</Text>
						</View>
					</View>
					<Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
				</Pressable>
			</View>
		</TabScreen>
	);
}
