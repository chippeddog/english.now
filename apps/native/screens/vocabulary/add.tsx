import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { openOnWeb } from "@/lib/open-on-web";
import { useThemeColors } from "@/lib/theme";
import { confirmAction, showMessage } from "@/lib/toast";
import { trpc } from "@/lib/trpc";
import {
	invalidateVocabulary,
	useVocabulary,
} from "@/screens/vocabulary/use-vocabulary";

async function handleSaveError(error: { message: string }) {
	if (error.message.includes("FREE_VOCAB_ADD_LIMIT_REACHED")) {
		const confirmed = await confirmAction({
			title: "Daily limit reached",
			message: "Free accounts can only add a few words and phrases each day.",
			confirmLabel: "See Pro",
		});
		if (confirmed) openOnWeb("/pricing");
		return;
	}

	showMessage(
		"Couldn't save that",
		error.message || "Check the spelling and try again.",
	);
}

export function AddVocabularySheet() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const [draft, setDraft] = useState("");
	const vocabulary = useVocabulary();
	const accessQuery = useQuery(trpc.vocabulary.getAccess.queryOptions());

	const onSuccess = () => {
		void invalidateVocabulary();
		router.back();
	};
	const addWord = useMutation(
		trpc.vocabulary.addWord.mutationOptions({
			onSuccess,
			onError: handleSaveError,
		}),
	);
	const addPhrase = useMutation(
		trpc.vocabulary.addPhrase.mutationOptions({
			onSuccess,
			onError: handleSaveError,
		}),
	);

	const value = draft.trim().replace(/\s+/g, " ");
	const isPhrase = value.includes(" ");
	const noun = isPhrase ? "phrase" : "word";
	const isSaving = addWord.isPending || addPhrase.isPending;

	const remaining = accessQuery.data?.adds.remaining;
	const limitHint =
		accessQuery.data && !accessQuery.data.isPro && remaining != null
			? `${remaining} free ${remaining === 1 ? "add" : "adds"} left today`
			: null;

	const handleAdd = () => {
		if (!value || isSaving) return;

		const existing = isPhrase ? vocabulary.phrases : vocabulary.words;
		if (
			existing.some(
				(entry) => entry.title.toLowerCase() === value.toLowerCase(),
			)
		) {
			showMessage(
				"Already saved",
				`That ${noun} is already in your vocabulary.`,
			);
			return;
		}

		if (isPhrase) {
			addPhrase.mutate({ phrase: value, source: "manual" });
			return;
		}
		addWord.mutate({ word: value, source: "manual" });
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
				We'll fill in the translation and an example.
			</Text>

			<TextInput
				value={draft}
				onChangeText={setDraft}
				onSubmitEditing={handleAdd}
				placeholder="Type an English word or phrase"
				placeholderTextColor={colors.inkFaint}
				autoFocus
				autoCapitalize="none"
				autoCorrect={false}
				returnKeyType="done"
				submitBehavior="submit"
				editable={!isSaving}
				className="h-14 rounded-2xl border border-line bg-subtle px-4 text-[17px] text-ink"
				accessibilityLabel="Word or phrase"
			/>

			<View className="mt-2.5 mb-6 min-h-5 flex-row items-center justify-between px-1">
				{value ? (
					<View className="flex-row items-center gap-1.5">
						<Ionicons
							name={isPhrase ? "chatbubble-ellipses-outline" : "text-outline"}
							size={14}
							color={colors.inkMuted}
						/>
						<Text className="text-ink-muted text-xs">Saves as a {noun}</Text>
					</View>
				) : (
					<View />
				)}
				{limitHint ? (
					<Text className="text-ink-faint text-xs">{limitHint}</Text>
				) : null}
			</View>

			<Button
				label={value ? `Add ${noun}` : "Add"}
				icon="add"
				size="lg"
				isLoading={isSaving}
				disabled={!value}
				onPress={handleAdd}
			/>
		</View>
	);
}
