import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { TabScreen } from "@/components/tab-screen";
import { CefrBadge, Panel, PanelHeader } from "@/components/ui/panel";
import { ScreenTitle } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS, SKILL_TINT, useThemeColors } from "@/lib/theme";
import { confirmAction, showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/utils/trpc";

const TABS = [
	{ value: "words", label: "Words" },
	{ value: "phrases", label: "Phrases" },
] as const;

const FILTERS = [
	{ value: "all", label: "All" },
	{ value: "due", label: "Due" },
	{ value: "new", label: "New" },
	{ value: "learning", label: "Learning" },
	{ value: "reviewing", label: "Reviewing" },
	{ value: "mastered", label: "Mastered" },
] as const;

const MASTERY_STYLE: Record<
	string,
	{ label: string; bg: string; text: string }
> = {
	new: { label: "New", bg: "bg-subtle", text: "text-ink-muted" },
	learning: {
		label: "Learning",
		bg: "bg-[#FFF4D6] dark:bg-amber-500/15",
		text: "text-[#92400E] dark:text-amber-300",
	},
	reviewing: { label: "Reviewing", bg: "bg-accent-soft", text: "text-accent" },
	mastered: {
		label: "Mastered",
		bg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
		text: "text-[#047857] dark:text-emerald-300",
	},
};

const SKELETON_KEYS = ["v1", "v2", "v3", "v4"] as const;

type VocabularyTab = (typeof TABS)[number]["value"];
type MasteryFilter = (typeof FILTERS)[number]["value"];

type VocabularyEntry = {
	id: string;
	title: string;
	detail: string | null;
	ipa: string | null;
	partOfSpeech: string | null;
	level: string | null;
	mastery: string;
	nextReviewAt: Date | string | null;
	isDue: boolean;
};

function reviewLabel(
	nextReviewAt: Date | string | null,
	isDue: boolean,
): { text: string; due: boolean } | null {
	if (isDue) return { text: "Due now", due: true };
	if (!nextReviewAt) return null;

	const dueAt = new Date(nextReviewAt);
	if (Number.isNaN(dueAt.getTime())) return null;

	const diffMs = dueAt.getTime() - Date.now();
	if (diffMs <= 0) return { text: "Due now", due: true };

	const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
	if (diffHours < 24) {
		return {
			text: `In ${diffHours} ${diffHours === 1 ? "hour" : "hours"}`,
			due: false,
		};
	}

	const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
	if (diffDays === 1) return { text: "Tomorrow", due: false };
	return { text: `In ${diffDays} days`, due: false };
}

function matchesFilter(entry: VocabularyEntry, filter: MasteryFilter) {
	if (filter === "all") return true;
	if (filter === "due") return entry.isDue;
	return entry.mastery === filter;
}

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

export default function VocabularyScreen() {
	const colors = useThemeColors();
	const [activeTab, setActiveTab] = useState<VocabularyTab>("words");
	const [filter, setFilter] = useState<MasteryFilter>("all");
	const [search, setSearch] = useState("");
	const [draft, setDraft] = useState("");

	const wordsQuery = useQuery(
		trpc.vocabulary.getWords.queryOptions({ limit: 200 }),
	);
	const phrasesQuery = useQuery(
		trpc.vocabulary.getPhrases.queryOptions({ limit: 100 }),
	);
	const accessQuery = useQuery(trpc.vocabulary.getAccess.queryOptions());

	const invalidateVocabulary = () => {
		void queryClient.invalidateQueries({
			queryKey: trpc.vocabulary.pathKey(),
		});
	};

	const addWord = useMutation(
		trpc.vocabulary.addWord.mutationOptions({
			onSuccess: (_data, variables) => {
				setDraft((current) =>
					current.trim() === variables.word ? "" : current,
				);
				invalidateVocabulary();
			},
			onError: handleSaveError,
		}),
	);
	const addPhrase = useMutation(
		trpc.vocabulary.addPhrase.mutationOptions({
			onSuccess: (_data, variables) => {
				setDraft((current) =>
					current.trim() === variables.phrase ? "" : current,
				);
				invalidateVocabulary();
			},
			onError: handleSaveError,
		}),
	);
	const removeWord = useMutation(
		trpc.vocabulary.removeWord.mutationOptions({
			onSuccess: invalidateVocabulary,
			onError: () => showMessage("Couldn't remove that word"),
		}),
	);
	const removePhrase = useMutation(
		trpc.vocabulary.removePhrase.mutationOptions({
			onSuccess: invalidateVocabulary,
			onError: () => showMessage("Couldn't remove that phrase"),
		}),
	);

	const words = useMemo<VocabularyEntry[]>(
		() =>
			(wordsQuery.data ?? []).map((word) => ({
				id: word.userWordId,
				title: word.lemma,
				detail: word.translation || word.definition || null,
				ipa: word.ipa,
				partOfSpeech: word.partOfSpeech,
				level: word.level,
				mastery: word.mastery,
				nextReviewAt: word.nextReviewAt,
				isDue: word.isDue,
			})),
		[wordsQuery.data],
	);
	const phrases = useMemo<VocabularyEntry[]>(
		() =>
			(phrasesQuery.data ?? []).map((phrase) => ({
				id: phrase.userPhraseId,
				title: phrase.text,
				detail: phrase.translation || phrase.meaning || null,
				ipa: phrase.ipa,
				partOfSpeech: null,
				level: phrase.level,
				mastery: phrase.mastery,
				nextReviewAt: phrase.nextReviewAt,
				isDue: phrase.isDue,
			})),
		[phrasesQuery.data],
	);

	const entries = activeTab === "words" ? words : phrases;
	const activeQuery = activeTab === "words" ? wordsQuery : phrasesQuery;
	const isSaving =
		activeTab === "words" ? addWord.isPending : addPhrase.isPending;
	const noun = activeTab === "words" ? "word" : "phrase";

	const visibleEntries = useMemo(() => {
		const query = search.trim().toLowerCase();
		return entries
			.filter((entry) => {
				if (!matchesFilter(entry, filter)) return false;
				if (!query) return true;
				return [entry.title, entry.detail, entry.ipa, entry.partOfSpeech].some(
					(value) => value?.toLowerCase().includes(query),
				);
			})
			.sort((a, b) => {
				if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
				return a.title.localeCompare(b.title);
			});
	}, [entries, filter, search]);

	const dueCount = entries.filter((entry) => entry.isDue).length;
	const remainingAdds = accessQuery.data?.adds.remaining;
	const addHint =
		accessQuery.data && !accessQuery.data.isPro && remainingAdds != null
			? `${remainingAdds} add${remainingAdds === 1 ? "" : "s"} left today`
			: undefined;

	const handleAdd = () => {
		const value = draft.trim();
		if (!value || isSaving) return;

		const alreadySaved = entries.some(
			(entry) => entry.title.toLowerCase() === value.toLowerCase(),
		);
		if (alreadySaved) {
			showMessage(
				"Already saved",
				`That ${noun} is already in your vocabulary.`,
			);
			return;
		}

		if (activeTab === "words") {
			addWord.mutate({ word: value, source: "manual" });
			return;
		}
		addPhrase.mutate({ phrase: value, source: "manual" });
	};

	const handleDelete = async (entry: VocabularyEntry, tab: VocabularyTab) => {
		const confirmed = await confirmAction({
			title: tab === "words" ? "Remove word?" : "Remove phrase?",
			message: entry.title,
			confirmLabel: "Remove",
			destructive: true,
		});
		if (!confirmed) return;

		if (tab === "words") {
			removeWord.mutate({ userWordId: entry.id });
			return;
		}
		removePhrase.mutate({ userPhraseId: entry.id });
	};

	const isRefreshing =
		(wordsQuery.isRefetching && !wordsQuery.isPending) ||
		(phrasesQuery.isRefetching && !phrasesQuery.isPending);

	return (
		<TabScreen
			avoidKeyboard
			refreshing={isRefreshing}
			onRefresh={invalidateVocabulary}
		>
			<ScreenTitle
				title="Vocabulary"
				subtitle="Words and phrases you've saved, with the ones due for review first."
			/>

			<View className="mb-4 flex-row gap-1 rounded-2xl bg-track p-1">
				{TABS.map((tab) => {
					const isActive = tab.value === activeTab;
					return (
						<Pressable
							key={tab.value}
							onPress={() => setActiveTab(tab.value)}
							accessibilityRole="tab"
							accessibilityState={{ selected: isActive }}
							className={`flex-1 items-center rounded-xl py-2 ${isActive ? "bg-surface" : ""}`}
						>
							<Text
								className={`font-medium text-sm ${isActive ? "text-ink" : "text-ink-muted"}`}
							>
								{tab.label}
							</Text>
						</Pressable>
					);
				})}
			</View>

			<View className="mb-3 h-12 flex-row items-center gap-2 rounded-2xl border border-line bg-surface px-3">
				<Ionicons name="search" size={18} color={colors.inkMuted} />
				<TextInput
					value={search}
					onChangeText={setSearch}
					placeholder={`Search ${activeTab}`}
					placeholderTextColor={colors.inkFaint}
					autoCapitalize="none"
					autoCorrect={false}
					className="flex-1 text-base text-ink"
					accessibilityLabel={`Search ${activeTab}`}
				/>
				{search ? (
					<Pressable
						onPress={() => setSearch("")}
						hitSlop={8}
						accessibilityRole="button"
						accessibilityLabel="Clear search"
					>
						<Ionicons name="close-circle" size={18} color={colors.inkFaint} />
					</Pressable>
				) : null}
			</View>

			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				nestedScrollEnabled
				className="mb-4"
				style={{ flexGrow: 0 }}
				contentContainerStyle={{ gap: 8 }}
			>
				{FILTERS.map((item) => {
					const isActive = item.value === filter;
					const label =
						item.value === "due" && dueCount > 0
							? `Due ${dueCount}`
							: item.label;
					return (
						<Pressable
							key={item.value}
							onPress={() => setFilter(item.value)}
							accessibilityRole="button"
							accessibilityState={{ selected: isActive }}
							className={`rounded-full px-3 py-1.5 ${isActive ? "bg-ink" : "border border-line bg-surface"}`}
						>
							<Text
								className={`font-medium text-sm ${isActive ? "text-surface" : "text-ink-muted"}`}
							>
								{label}
							</Text>
						</Pressable>
					);
				})}
			</ScrollView>

			<View className="mb-4 flex-row items-center gap-2">
				<TextInput
					value={draft}
					onChangeText={setDraft}
					onSubmitEditing={handleAdd}
					placeholder={
						activeTab === "words"
							? "Add an English word"
							: "Add an English phrase"
					}
					placeholderTextColor={colors.inkFaint}
					autoCapitalize={activeTab === "words" ? "none" : "sentences"}
					autoCorrect={activeTab === "phrases"}
					returnKeyType="done"
					editable={!isSaving}
					className="h-12 flex-1 rounded-2xl border border-line bg-surface px-4 text-base text-ink"
					accessibilityLabel={`New ${noun}`}
				/>
				<Pressable
					onPress={handleAdd}
					disabled={!draft.trim() || isSaving}
					accessibilityRole="button"
					accessibilityLabel={`Add ${noun}`}
					className={`size-12 items-center justify-center rounded-2xl bg-ink ${!draft.trim() || isSaving ? "opacity-40" : "active:opacity-80"}`}
				>
					{isSaving ? (
						<ActivityIndicator color={colors.surface} />
					) : (
						<Ionicons name="add" size={22} color={colors.surface} />
					)}
				</Pressable>
			</View>
			{addHint ? (
				<Text className="-mt-2 mb-4 text-ink-muted text-xs">{addHint}</Text>
			) : null}

			<Panel>
				<PanelHeader
					title={activeTab === "words" ? "Words" : "Phrases"}
					right={
						!activeQuery.isLoading && entries.length > 0 ? (
							<Text
								className={`font-medium text-xs ${dueCount > 0 ? "text-accent" : "text-ink-muted"}`}
							>
								{dueCount > 0 ? `${dueCount} due` : `${entries.length} saved`}
							</Text>
						) : undefined
					}
				/>
				<View className="border-line border-t">
					{activeQuery.isLoading ? (
						<View className="gap-3 p-4">
							{SKELETON_KEYS.map((key) => (
								<Skeleton key={key} className="h-14 rounded-2xl" />
							))}
						</View>
					) : activeQuery.isError ? (
						<View className="items-center px-6 py-10">
							<Text className="text-center font-semibold text-base text-ink">
								Couldn't load your {activeTab}
							</Text>
							<Pressable
								onPress={() => activeQuery.refetch()}
								accessibilityRole="button"
								className="mt-4 rounded-full bg-ink px-4 py-2.5 active:opacity-80"
							>
								<Text className="font-semibold text-sm text-surface">
									Try again
								</Text>
							</Pressable>
						</View>
					) : visibleEntries.length === 0 ? (
						<EmptyVocabulary hasSavedItems={entries.length > 0} noun={noun} />
					) : (
						visibleEntries.map((entry, index) => (
							<VocabularyRow
								key={entry.id}
								entry={entry}
								isLast={index === visibleEntries.length - 1}
								isDeleting={
									(removeWord.isPending &&
										removeWord.variables?.userWordId === entry.id) ||
									(removePhrase.isPending &&
										removePhrase.variables?.userPhraseId === entry.id)
								}
								onDelete={() => handleDelete(entry, activeTab)}
							/>
						))
					)}
				</View>
			</Panel>
		</TabScreen>
	);
}

function EmptyVocabulary({
	hasSavedItems,
	noun,
}: {
	hasSavedItems: boolean;
	noun: string;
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
					: `Add a ${noun} above to start your list.`}
			</Text>
		</View>
	);
}

function MasteryPill({ mastery }: { mastery: string }) {
	const style = MASTERY_STYLE[mastery] ?? {
		label: mastery,
		bg: "bg-subtle",
		text: "text-ink-muted",
	};

	return (
		<View className={`rounded-md px-2 py-0.5 ${style.bg}`}>
			<Text className={`font-medium text-xs ${style.text}`}>{style.label}</Text>
		</View>
	);
}

function VocabularyRow({
	entry,
	isLast,
	isDeleting,
	onDelete,
}: {
	entry: VocabularyEntry;
	isLast: boolean;
	isDeleting: boolean;
	onDelete: () => void;
}) {
	const colors = useThemeColors();
	const review = reviewLabel(entry.nextReviewAt, entry.isDue);
	const meta = [entry.ipa, entry.partOfSpeech].filter(Boolean).join(" · ");

	return (
		<View
			className={`flex-row items-center gap-3 px-4 py-3 ${isLast ? "" : "border-line border-b"}`}
		>
			<View className="min-w-0 flex-1">
				<View className="flex-row items-center gap-2">
					<Text
						className="shrink font-semibold text-[15px] text-ink"
						numberOfLines={1}
					>
						{entry.title}
					</Text>
					{entry.level ? <CefrBadge level={entry.level} /> : null}
				</View>
				{entry.detail ? (
					<Text className="mt-0.5 text-ink-muted text-sm" numberOfLines={2}>
						{entry.detail}
					</Text>
				) : null}
				<View className="mt-1.5 flex-row flex-wrap items-center gap-2">
					<MasteryPill mastery={entry.mastery} />
					{review ? (
						<Text
							className={`text-xs ${review.due ? "font-medium text-accent" : "text-ink-muted"}`}
						>
							{review.text}
						</Text>
					) : null}
					{meta ? (
						<Text className="text-ink-muted text-xs" numberOfLines={1}>
							{meta}
						</Text>
					) : null}
				</View>
			</View>
			<Pressable
				onPress={onDelete}
				disabled={isDeleting}
				hitSlop={8}
				accessibilityRole="button"
				accessibilityLabel={`Remove ${entry.title}`}
				className={`size-9 items-center justify-center rounded-full active:bg-subtle ${isDeleting ? "opacity-40" : ""}`}
			>
				{isDeleting ? (
					<ActivityIndicator size="small" color={colors.inkMuted} />
				) : (
					<Ionicons name="trash-outline" size={18} color={colors.inkMuted} />
				)}
			</Pressable>
		</View>
	);
}
