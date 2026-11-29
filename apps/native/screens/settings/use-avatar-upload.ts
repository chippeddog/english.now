import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Platform } from "react-native";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { showMessage } from "@/lib/toast";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

async function uploadAvatar(asset: ImagePicker.ImagePickerAsset) {
	const formData = new FormData();
	const type = asset.mimeType ?? "image/jpeg";
	const name = asset.fileName ?? `avatar.${type.split("/")[1] ?? "jpg"}`;

	if (Platform.OS === "web" && asset.file) {
		formData.append("file", asset.file);
	} else {
		formData.append("file", { uri: asset.uri, name, type } as unknown as Blob);
	}

	const response = await apiFetch("/api/upload/avatar", {
		method: "POST",
		body: formData,
	});
	const json = (await response.json().catch(() => ({}))) as {
		publicUrl?: string;
		error?: string;
	};
	if (!response.ok || !json.publicUrl) {
		throw new Error(json.error || "Failed to upload avatar");
	}
	return json.publicUrl;
}

export function useAvatarUpload() {
	const [preview, setPreview] = useState<string | null>(null);
	const [isUploading, setIsUploading] = useState(false);

	const pickAvatar = async () => {
		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ["images"],
			allowsEditing: true,
			aspect: [1, 1],
			quality: 0.8,
		});
		const asset = result.canceled ? null : result.assets[0];
		if (!asset) return;

		if (asset.mimeType && !asset.mimeType.startsWith("image/")) {
			showMessage("Please select an image file");
			return;
		}
		if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
			showMessage("Image must be smaller than 5MB");
			return;
		}

		setPreview(asset.uri);
		setIsUploading(true);
		try {
			const publicUrl = await uploadAvatar(asset);
			const { error } = await authClient.updateUser({ image: publicUrl });
			if (error) throw new Error(error.message);
		} catch (error) {
			setPreview(null);
			showMessage(
				"Failed to upload avatar",
				error instanceof Error ? error.message : undefined,
			);
		} finally {
			setIsUploading(false);
		}
	};

	return { preview, isUploading, pickAvatar };
}
