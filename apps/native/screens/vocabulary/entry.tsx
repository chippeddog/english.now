import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CefrBadge } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useThemeColors } from "@/lib/theme";
import { confirmAction, showMessage } from "@/lib/toast";
import { trpc } from "@/lib/trpc";
import { MasteryPill } from "@/screens/vocabulary/components/mastery-pill";
import {
	invalidateVocabulary,
	reviewStatus,
	useVocabulary,
} from "@/screens/vocabulary/use-vocabulary";

function DetailSection({
	label,
	children,
	isLast,
}: {
	label: string;
	children: ReactNode;
	isLast?: boolean;
}) {
	return (
		<View className={`px-4 py-3.5 ${isLast ? "" : "border-line border-b"}`}>
			<Text className="mb-1 font-semibold text-[11px] text-ink-faint uppercase tracking-wider">
				{label}
			</Text>
			{children}
		</View>
	);
}

export function VocabularyEntrySheet() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const params = useLocalSearchParams<{ kind?: string; id?: string }>();
	const vocabulary = useVocabulary();
	const kind = params.kind === "phrase" ? "phrase" : "word";
	const source = kind === "word" ? vocabulary.words : vocabulary.phrases;
	const entry = source.find((item) => item.id === params.id);

	const onRemoved = () => {
		void invalidateVocabulary();
		router.back();
	};
	const removeWord = useMutation(
		trpc.vocabulary.removeWord.mutationOptions({
			onSuccess: onRemoved,
			onError: () => showMessage("Couldn't remove that word"),
		}),
	);
	const removePhrase = useMutation(
		trpc.vocabulary.removePhrase.mutationOptions({
			onSuccess: onRemoved,
			onError: () => showMessage("Couldn't remove that phrase"),
		}),
	);
	const isRemoving = removeWord.isPending || removePhrase.isPending;

	const handleRemove = async () => {
		if (!entry) return;
		const confirmed = await confirmAction({
			title: `Remove ${kind}?`,
			message: `“${entry.title}” and its review progress will be deleted.`,
			confirmLabel: "Remove",
			destructive: true,
		});
		if (!confirmed) return;

		if (kind === "word") {
			removeWord.mutate({ userWordId: entry.id });
			return;
		}
		removePhrase.mutate({ userPhraseId: entry.id });
	};

	const bottomPadding = Math.max(insets.bottom, 16) + 8;

	if (!entry) {
		return (
			<View className="px-5 pt-8" style={{ paddingBottom: bottomPadding }}>
				{vocabulary.isLoading ? (
					<>
						<Skeleton className="h-9 w-40" />
						<Skeleton className="mt-3 h-4 w-24" />
						<Skeleton className="mt-6 h-32 rounded-2xl" />
					</>
				) : (
					<Text className="text-center text-base text-ink-muted">
						This {kind} is no longer in your vocabulary.
					</Text>
				)}
			</View>
		);
	}

	const status = reviewStatus(entry);
	const meta = [entry.ipa, entry.partOfSpeech].filter(Boolean).join("  ·  ");
	const sections: { label: string; body: ReactNode }[] = [];
	if (entry.translation) {
		sections.push({
			label: "Translation",
			body: (
				<Text className="font-semibold text-[17px] text-ink">
					{entry.translation}
				</Text>
			),
		});
	}
	if (entry.literalTranslation) {
		sections.push({
			label: "Literally",
			body: (
				<Text className="text-[15px] text-ink leading-[21px]">
					{entry.literalTranslation}
				</Text>
			),
		});
	}
	if (entry.definition) {
		sections.push({
			label: kind === "word" ? "Definition" : "Meaning",
			body: (
				<Text className="text-[15px] text-ink leading-[21px]">
					{entry.definition}
				</Text>
			),
		});
	}
	if (entry.example) {
		sections.push({
			label: "Example",
			body: (
				<Text className="text-[15px] text-ink-muted italic leading-[21px]">
					“{entry.example}”
				</Text>
			),
		});
	}

	return (
		<View className="px-5 pt-8" style={{ paddingBottom: bottomPadding }}>
			<View className="mb-1 flex-row items-center gap-2">
				<Text className="font-semibold text-[12px] text-ink-faint uppercase tracking-wider">
					{kind}
				</Text>
				{entry.level ? <CefrBadge level={entry.level} /> : null}
			</View>
			<Text
				className="font-bold text-[32px] text-ink tracking-tight"
				accessibilityRole="header"
			>
				{entry.title}
			</Text>
			{meta ? (
				<Text className="mt-0.5 text-[15px] text-ink-muted">{meta}</Text>
			) : null}

			<View className="mt-3 flex-row items-center gap-2">
				<MasteryPill mastery={entry.mastery} />
				{status ? (
					<View className="flex-row items-center gap-1">
						<Ionicons
							name="time-outline"
							size={13}
							color={status.due ? colors.accent : colors.inkMuted}
						/>
						<Text
							className={`text-xs ${status.due ? "font-semibold text-accent" : "text-ink-muted"}`}
						>
							{status.due
								? "Due for review"
								: `Next review ${status.text.toLowerCase()}`}
						</Text>
					</View>
				) : null}
			</View>

			{sections.length > 0 ? (
				<View className="mt-5 overflow-hidden rounded-2xl bg-subtle">
					{sections.map((section, index) => (
						<DetailSection
							key={section.label}
							label={section.label}
							isLast={index === sections.length - 1}
						>
							{section.body}
						</DetailSection>
					))}
				</View>
			) : null}

			<Pressable
				onPress={handleRemove}
				disabled={isRemoving}
				accessibilityRole="button"
				accessibilityLabel={`Remove ${entry.title}`}
				className="mt-4 h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-subtle active:opacity-70"
			>
				{isRemoving ? (
					<ActivityIndicator size="small" color={colors.destructive} />
				) : (
					<>
						<Ionicons
							name="trash-outline"
							size={17}
							color={colors.destructive}
						/>
						<Text className="font-semibold text-[15px] text-destructive">
							Remove from vocabulary
						</Text>
					</>
				)}
			</Pressable>
		</View>
	);
}
