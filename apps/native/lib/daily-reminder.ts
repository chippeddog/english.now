import { queryOptions } from "@tanstack/react-query";
import { Platform } from "react-native";

const REMINDER_ID = "daily-practice-reminder";
const CHANNEL_ID = "practice-reminders";

export const dailyReminderOptions = queryOptions({
	queryKey: ["device", "daily-reminder"],
	retry: false,
	queryFn: async () => {
		const notifications = await import("expo-notifications");
		const requests = await notifications.getAllScheduledNotificationsAsync();
		const time = requests.find((request) => request.identifier === REMINDER_ID)
			?.content.data;
		if (
			time &&
			typeof time.hour === "number" &&
			typeof time.minute === "number"
		) {
			return { hour: time.hour, minute: time.minute };
		}
		return null;
	},
});

export function formatReminderTime(hour: number, minute: number) {
	return new Date(2000, 0, 1, hour, minute).toLocaleTimeString(undefined, {
		hour: "numeric",
		minute: "2-digit",
	});
}

export async function saveDailyReminder(
	time: { hour: number; minute: number } | null,
) {
	const notifications = await import("expo-notifications");
	if (!time) {
		await notifications.cancelScheduledNotificationAsync(REMINDER_ID);
		return;
	}
	if (Platform.OS === "android") {
		await notifications.setNotificationChannelAsync(CHANNEL_ID, {
			name: "Practice reminders",
			importance: notifications.AndroidImportance.DEFAULT,
		});
	}
	const permission = await notifications.requestPermissionsAsync({
		ios: { allowAlert: true, allowSound: true },
	});
	if (!permission.granted) {
		throw new Error(
			"Allow notifications in your device settings to receive practice reminders.",
		);
	}
	await notifications.scheduleNotificationAsync({
		identifier: REMINDER_ID,
		content: {
			title: "Time for your English practice",
			body: "A little practice today keeps your streak going.",
			data: time,
			sound: "default",
		},
		trigger: {
			type: notifications.SchedulableTriggerInputTypes.DAILY,
			...time,
			channelId: CHANNEL_ID,
		},
	});
}
