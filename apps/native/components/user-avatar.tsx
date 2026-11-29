import { Image, Text, View } from "react-native";

export function UserAvatar({
	name,
	image,
	size = 64,
}: {
	name?: string | null;
	image?: string | null;
	size?: number;
}) {
	const initial = name?.trim().charAt(0).toUpperCase() || "?";

	return (
		<View
			className="items-center justify-center overflow-hidden bg-accent-soft"
			style={{ width: size, height: size, borderRadius: size * 0.32 }}
		>
			{image ? (
				<Image source={{ uri: image }} style={{ width: size, height: size }} />
			) : (
				<Text
					className="font-bold text-accent"
					style={{ fontSize: size * 0.42 }}
				>
					{initial}
				</Text>
			)}
		</View>
	);
}
