import { Ionicons } from "@expo/vector-icons";
import * as Application from "expo-application";
import * as Clipboard from "expo-clipboard";
import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Logo } from "@/components/common/logo";
import { useThemeColors } from "@/lib/theme";

const COPIED_RESET_MS = 1500;

function getVersionLabel() {
	const version =
		Application.nativeApplicationVersion ?? Constants.expoConfig?.version;
	const build = Application.nativeBuildVersion;
	if (!version) return null;
	return build ? `Version ${version} (${build})` : `Version ${version}`;
}

export function AppInfoFooter({ userId }: { userId?: string }) {
	const colors = useThemeColors();
	const [copied, setCopied] = useState(false);
	const versionLabel = getVersionLabel();

	useEffect(() => {
		if (!copied) return;
		const timeout = setTimeout(() => setCopied(false), COPIED_RESET_MS);
		return () => clearTimeout(timeout);
	}, [copied]);

	const handleCopy = async () => {
		if (!userId) return;
		await Clipboard.setStringAsync(userId);
		setCopied(true);
	};

	return (
		<View className="mt-10 items-center gap-1.5">
			<Logo className="grayscale" variant="none" size={24} />
			<Text className="mt-1 font-semibold text-ink-muted text-sm">
				english.now
			</Text>
			{versionLabel ? (
				<Text className="text-ink-muted text-xs">{versionLabel}</Text>
			) : null}
			{userId ? (
				<Pressable
					onPress={handleCopy}
					accessibilityRole="button"
					accessibilityLabel={copied ? "User ID copied" : "Copy user ID"}
					hitSlop={8}
					className="mt-1.5 flex-row items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 active:opacity-70"
				>
					<Text
						className="max-w-48 text-ink-muted text-xs"
						numberOfLines={1}
						ellipsizeMode="middle"
					>
						ID: {userId}
					</Text>
					<Ionicons
						name={copied ? "checkmark" : "copy-outline"}
						size={13}
						color={copied ? colors.success : colors.inkMuted}
					/>
				</Pressable>
			) : null}
		</View>
	);
}
