import DateTimePicker, {
	DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useColorScheme } from "@/hooks/use-color-scheme";
import {
	dailyReminderOptions,
	formatReminderTime,
	saveDailyReminder,
} from "@/lib/daily-reminder";
import { showMessage } from "@/lib/toast";
import { queryClient } from "@/lib/trpc";

export default function DailyReminderSheet() {
	const insets = useSafeAreaInsets();
	const { colorScheme } = useColorScheme();
	const reminder = useQuery(dailyReminderOptions);
	const [draft, setDraft] = useState<Date>();
	const time =
		draft ??
		new Date(2000, 0, 1, reminder.data?.hour ?? 21, reminder.data?.minute ?? 0);
	const save = useMutation({
		mutationFn: saveDailyReminder,
		onSuccess: (_, saved) => {
			queryClient.setQueryData(dailyReminderOptions.queryKey, saved);
			router.back();
		},
		onError: (error) => showMessage("Couldn't save reminder", error.message),
	});
	return (
		<View
			className="gap-4 px-6 pt-6"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<View className="flex-row items-center justify-between">
				<Text
					accessibilityRole="header"
					className="font-semibold text-[22px] text-ink"
				>
					Daily reminder
				</Text>
				<IconButton
					label="Close daily reminder"
					icon="close"
					size={36}
					onPress={() => router.back()}
				/>
			</View>
			<Text className="text-base text-ink-muted">
				Choose when to get a practice reminder on this device.
			</Text>
			{Platform.OS === "ios" ? (
				<DateTimePicker
					value={time}
					mode="time"
					display="spinner"
					themeVariant={colorScheme}
					onValueChange={(_, value) => setDraft(value)}
				/>
			) : (
				<Button
					variant="soft"
					label={formatReminderTime(time.getHours(), time.getMinutes())}
					accessibilityLabel="Choose reminder time"
					onPress={() =>
						DateTimePickerAndroid.open({
							value: time,
							mode: "time",
							onValueChange: (_, value) => setDraft(value),
						})
					}
				/>
			)}
			<Button
				label="Save reminder"
				size="lg"
				disabled={reminder.isLoading}
				isLoading={save.isPending}
				onPress={() =>
					save.mutate({ hour: time.getHours(), minute: time.getMinutes() })
				}
			/>
			{reminder.data ? (
				<Button
					label="Turn off reminder"
					variant="ghost"
					disabled={save.isPending}
					onPress={() => save.mutate(null)}
				/>
			) : null}
		</View>
	);
}
