import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { COLORS, useThemeColors } from "@/lib/theme";

export function StreakFlame({ count }: { count: number }) {
	const { isDarkColorScheme } = useColorScheme();
	const active = count > 0;
	const outer = active
		? COLORS.flame
		: isDarkColorScheme
			? "#394253"
			: "#E9EAED";
	const inner = active ? "#FFBD59" : isDarkColorScheme ? "#505A6D" : "#CFD2D7";
	return (
		<View
			className="h-[166px] w-[142px] items-center justify-end"
			accessible
			accessibilityLabel={`${count} day streak`}
		>
			<Svg
				width="100%"
				height="100%"
				viewBox="0 0 144 176"
				style={{ position: "absolute" }}
			>
				<Path
					fill={outer}
					d="M89 2c-5 8-9 17-7 25 2 8 9 12 16 9 9-4 10-13 5-20C99 10 94 5 89 2ZM57 14C29 35 5 72 5 107c0 42 27 66 67 66s67-27 67-66c0-26-12-48-34-65-6 4-11 9-16 15C81 41 70 25 57 14Z"
				/>
				<Path
					fill={inner}
					d="M82 62C71 71 65 79 59 91l-10-10c-15 12-24 28-24 46 0 28 20 46 47 46s47-18 47-45c0-23-15-48-37-66Z"
				/>
			</Svg>
			<Text
				numberOfLines={1}
				adjustsFontSizeToFit
				className="mb-7 w-24 text-center font-bold text-[46px] tabular-nums"
				style={{
					color: active ? "#73300C" : isDarkColorScheme ? "#EFF1F5" : "#747982",
				}}
			>
				{count}
			</Text>
		</View>
	);
}

export function streakMessage(count: number, practicedToday: boolean) {
	if (practicedToday) return "You practiced today. See you tomorrow!";
	return count > 0
		? "Practice today to keep your streak"
		: "Practice today to start your streak";
}

export function ActivityStatus({
	failed,
	retry,
}: {
	failed: boolean;
	retry: () => void;
}) {
	const colors = useThemeColors();
	return (
		<View className="min-h-20 items-center justify-center">
			{failed ? (
				<Pressable
					onPress={retry}
					accessibilityRole="button"
					className="items-center p-2"
				>
					<Text className="text-ink-muted text-sm">
						Couldn't load your activity.
					</Text>
					<Text className="mt-1 font-semibold text-accent">Try again</Text>
				</Pressable>
			) : (
				<ActivityIndicator
					accessibilityLabel="Loading practice activity"
					color={colors.inkMuted}
				/>
			)}
		</View>
	);
}
