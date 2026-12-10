import { Alert } from "react-native";

export function showMessage(title: string, message?: string) {
	Alert.alert(title, message);
}

export function confirmAction({
	title,
	message,
	confirmLabel,
	destructive = false,
}: {
	title: string;
	message?: string;
	confirmLabel: string;
	destructive?: boolean;
}): Promise<boolean> {
	return new Promise((resolve) => {
		Alert.alert(title, message, [
			{ text: "Cancel", style: "cancel", onPress: () => resolve(false) },
			{
				text: confirmLabel,
				style: destructive ? "destructive" : "default",
				onPress: () => resolve(true),
			},
		]);
	});
}
