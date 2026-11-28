import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";

export default function NameSheet() {
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const { data: session } = authClient.useSession();
	const currentName = session?.user.name ?? "";
	const [name, setName] = useState(currentName);
	const [isSaving, setIsSaving] = useState(false);

	const handleSave = async () => {
		const trimmed = name.trim();
		if (!trimmed) {
			showMessage("Name cannot be empty");
			return;
		}
		if (trimmed === currentName) {
			router.back();
			return;
		}
		setIsSaving(true);
		const { error } = await authClient.updateUser({ name: trimmed });
		setIsSaving(false);
		if (error) {
			showMessage("Failed to update name", error.message);
			return;
		}
		router.back();
	};

	return (
		<View
			className="px-6 pt-8"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<Text
				className="mb-6 text-center font-bold text-[22px] text-ink tracking-tight"
				accessibilityRole="header"
			>
				Your name
			</Text>
			<TextInput
				value={name}
				onChangeText={setName}
				placeholder="Your name"
				placeholderTextColor={colors.inkFaint}
				autoCapitalize="words"
				autoFocus
				returnKeyType="done"
				onSubmitEditing={handleSave}
				className="rounded-2xl border-2 border-line bg-subtle px-4 py-3.5 text-base text-ink"
			/>
			<View className="mt-6">
				<Button
					label="Save"
					size="lg"
					onPress={handleSave}
					isLoading={isSaving}
				/>
			</View>
		</View>
	);
}
