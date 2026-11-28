import { useState } from "react";
import {
	ActivityIndicator,
	Modal,
	Pressable,
	Text,
	TextInput,
	View,
} from "react-native";
import { authClient } from "@/lib/auth-client";
import { signOut } from "@/lib/social-auth";
import { useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";

const DELETE_KEYWORD = "DELETE";

export function DeleteAccountDialog({
	visible,
	onClose,
}: {
	visible: boolean;
	onClose: () => void;
}) {
	const colors = useThemeColors();
	const [confirmation, setConfirmation] = useState("");
	const [isDeleting, setIsDeleting] = useState(false);

	const close = () => {
		setConfirmation("");
		onClose();
	};

	const handleDelete = async () => {
		if (confirmation !== DELETE_KEYWORD) return;
		setIsDeleting(true);
		const { error } = await authClient.deleteUser();
		setIsDeleting(false);
		if (error) {
			showMessage("Failed to delete account", error.message);
			return;
		}
		close();
		await signOut();
	};

	return (
		<Modal
			visible={visible}
			transparent
			animationType="fade"
			onRequestClose={close}
		>
			<View className="flex-1 items-center justify-center bg-black/40 px-6">
				<View className="w-full max-w-sm rounded-3xl bg-surface p-6">
					<Text className="mb-2 font-bold text-lg text-red-600 dark:text-red-400">
						Delete Account
					</Text>
					<Text className="mb-4 text-ink-muted text-sm">
						This action is irreversible. All your data, progress, and
						subscription will be permanently deleted.
					</Text>
					<Text className="mb-2 text-ink-muted text-sm">
						Type <Text className="font-semibold">{DELETE_KEYWORD}</Text> to
						confirm
					</Text>
					<TextInput
						value={confirmation}
						onChangeText={setConfirmation}
						placeholder={DELETE_KEYWORD}
						placeholderTextColor={colors.inkFaint}
						autoCapitalize="characters"
						autoCorrect={false}
						className="rounded-xl border border-line bg-subtle px-4 py-3 text-base text-ink"
					/>
					<View className="mt-5 flex-row justify-end gap-2">
						<Pressable
							onPress={close}
							accessibilityRole="button"
							className="rounded-xl border border-line px-4 py-2.5 active:opacity-70"
						>
							<Text className="font-medium text-ink">Cancel</Text>
						</Pressable>
						<Pressable
							onPress={handleDelete}
							disabled={confirmation !== DELETE_KEYWORD || isDeleting}
							accessibilityRole="button"
							className={`flex-row items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 active:opacity-80 ${confirmation !== DELETE_KEYWORD ? "opacity-50" : ""}`}
						>
							{isDeleting ? (
								<ActivityIndicator size="small" color="#fff" />
							) : null}
							<Text className="font-semibold text-white">Delete Account</Text>
						</Pressable>
					</View>
				</View>
			</View>
		</Modal>
	);
}
