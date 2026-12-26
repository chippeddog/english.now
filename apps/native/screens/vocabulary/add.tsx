import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { trpc } from "@/lib/trpc";
import { invalidateVocabulary } from "@/screens/vocabulary/use-vocabulary";

export function AddVocabularySheet() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const [draft, setDraft] = useState("");

	const add = useMutation(
		trpc.vocabulary.add.mutationOptions({
			onSuccess: (result) => {
				if (result.status === "rejected") return;
				if (result.status === "already_saved") {
					showMessage(
						"Already saved",
						`“${result.text}” is already in your vocabulary.`,
					);
					return;
				}
				void invalidateVocabulary();
				router.back();
			},
			onError: () => {
				showMessage("Couldn't save that", "Please try again.");
			},
		}),
	);
	const rejected = add.data?.status === "rejected" ? add.data : null;
	const suggestion = rejected?.suggestion;

	const handleAdd = (text: string) => {
		if (!text.trim() || add.isPending) return;
		add.mutate({ text, source: "manual" });
	};

	return (
		<View
			className="px-5 pt-7"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<Text
				className="text-center font-bold text-[22px] text-ink tracking-tight"
				accessibilityRole="header"
			>
				Add to vocabulary
			</Text>
			<Text className="mt-1 mb-6 text-center text-ink-muted text-sm">
				Type it in English or in your language. We'll add the meaning,
				translation, and an example.
			</Text>

			<TextInput
				value={draft}
				onChangeText={(text) => {
					if (!add.isIdle) add.reset();
					setDraft(text);
				}}
				onSubmitEditing={() => handleAdd(draft)}
				placeholder="Word or phrase"
				placeholderTextColor={colors.inkFaint}
				autoFocus
				autoCapitalize="none"
				autoCorrect={false}
				maxLength={300}
				returnKeyType="done"
				submitBehavior="submit"
				editable={!add.isPending}
				className="h-14 rounded-2xl border border-line bg-subtle px-4 text-[17px] text-ink"
				accessibilityLabel="Word or phrase"
			/>

			<View
				className="mt-1 mb-4 min-h-11 justify-center px-1"
				accessibilityLiveRegion="polite"
			>
				{suggestion ? (
					<Pressable
						onPress={() => {
							setDraft(suggestion);
							handleAdd(suggestion);
						}}
						accessibilityRole="button"
						className="min-h-11 justify-center active:opacity-60"
					>
						<Text className="text-ink-muted text-sm">
							Did you mean “{suggestion}”?{" "}
							<Text className="font-semibold text-accent">Yes, add it</Text>
						</Text>
					</Pressable>
				) : rejected ? (
					<Text className="text-ink-muted text-sm">
						We couldn't recognize this in English. Check the spelling and try
						again.
					</Text>
				) : null}
			</View>

			<Button
				label="Add"
				icon="add"
				size="lg"
				isLoading={add.isPending}
				disabled={!draft.trim()}
				onPress={() => handleAdd(draft)}
			/>
		</View>
	);
}
