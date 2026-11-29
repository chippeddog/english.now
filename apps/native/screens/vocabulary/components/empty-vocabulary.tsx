import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { COLORS, SKILL_TINT } from "@/lib/theme";

export function EmptyVocabulary({
	hasSavedItems,
	noun,
	onAdd,
}: {
	hasSavedItems: boolean;
	noun: string;
	onAdd: () => void;
}) {
	return (
		<View className="items-center px-6 py-10">
			<View
				className="mb-3 size-12 items-center justify-center rounded-2xl"
				style={{ backgroundColor: SKILL_TINT.vocabulary }}
			>
				<Ionicons
					name={hasSavedItems ? "search-outline" : "book-outline"}
					size={22}
					color={COLORS.ink}
				/>
			</View>
			<Text className="text-center font-semibold text-base text-ink">
				{hasSavedItems ? "Nothing matches" : `No ${noun}s yet`}
			</Text>
			<Text className="mt-1 text-center text-ink-muted text-sm">
				{hasSavedItems
					? "Try another search or filter."
					: `Save a ${noun} to start reviewing it.`}
			</Text>
			{hasSavedItems ? null : (
				<View className="mt-5">
					<Button
						label={`Add a ${noun}`}
						icon="add"
						size="sm"
						variant="soft"
						onPress={onAdd}
					/>
				</View>
			)}
		</View>
	);
}
