import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { DAILY_GOALS } from "@/lib/onboarding-options";
import { COLORS, useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/utils/trpc";

export default function DailyGoalSheet() {
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const currentGoal = profile?.dailyGoal || 5;
	const [selected, setSelected] = useState(currentGoal);

	const updateMutation = useMutation(
		trpc.profile.updateProfile.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				});
				router.back();
			},
			onError: () => {
				showMessage("Failed to update daily goal");
			},
		}),
	);

	const handleSave = () => {
		if (selected === currentGoal) {
			router.back();
			return;
		}
		updateMutation.mutate({ dailyGoal: selected });
	};

	return (
		<View
			className="px-6 pt-8"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<View className="mb-6 items-center">
				<Text
					className="text-center font-bold text-[22px] text-ink tracking-tight"
					accessibilityRole="header"
				>
					Daily practice goal
				</Text>
			</View>

			<View className="flex-row flex-wrap gap-3" accessibilityRole="radiogroup">
				{DAILY_GOALS.map((goal) => {
					const isSelected = goal.minutes === selected;
					return (
						<Pressable
							key={goal.minutes}
							onPress={() => setSelected(goal.minutes)}
							accessibilityRole="radio"
							accessibilityState={{ selected: isSelected }}
							accessibilityLabel={`${goal.minutes} minutes a day, ${goal.label}`}
							className={`min-w-[46%] flex-1 rounded-2xl border-2 px-4 py-3.5 active:opacity-80 ${
								isSelected
									? "border-[#007AFF] bg-accent-soft"
									: "border-line bg-surface"
							}`}
						>
							<View className="flex-row items-start justify-between">
								<Text className="font-bold text-[28px] text-ink tracking-tight">
									{goal.minutes}
									<Text className="font-medium text-ink-muted text-sm">
										{" "}
										min
									</Text>
								</Text>
								<Ionicons
									name={isSelected ? "checkmark-circle" : "ellipse-outline"}
									size={20}
									color={isSelected ? COLORS.blueBright : colors.lineStrong}
								/>
							</View>
							<Text
								className={`mt-0.5 font-medium text-sm ${
									isSelected ? "text-accent" : "text-ink-muted"
								}`}
							>
								{goal.label}
							</Text>
						</Pressable>
					);
				})}
			</View>

			<View className="mt-6">
				<Button
					label="Save goal"
					size="lg"
					onPress={handleSave}
					isLoading={updateMutation.isPending}
				/>
			</View>
		</View>
	);
}
