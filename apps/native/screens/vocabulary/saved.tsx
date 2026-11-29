import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useThemeColors } from "@/lib/theme";
import { EmptyVocabulary } from "@/screens/vocabulary/components/empty-vocabulary";
import { VocabularyRow } from "@/screens/vocabulary/components/vocabulary-row";
import {
	useVocabulary,
	type VocabularyEntry,
	type VocabularyKind,
} from "@/screens/vocabulary/use-vocabulary";

const KINDS = [
	{ value: "word", label: "Words" },
	{ value: "phrase", label: "Phrases" },
] as const;

const FILTERS = [
	{ value: "all", label: "All" },
	{ value: "due", label: "Due" },
	{ value: "new", label: "New" },
	{ value: "learning", label: "Learning" },
	{ value: "reviewing", label: "Reviewing" },
	{ value: "mastered", label: "Mastered" },
] as const;

const SKELETON_KEYS = ["s1", "s2", "s3", "s4", "s5"] as const;

type Filter = (typeof FILTERS)[number]["value"];

function matchesFilter(entry: VocabularyEntry, filter: Filter) {
	if (filter === "all") return true;
	if (filter === "due") return entry.isDue;
	return entry.mastery === filter;
}

function matchesSearch(entry: VocabularyEntry, query: string) {
	if (!query) return true;
	return [entry.title, entry.translation, entry.definition].some((value) =>
		value?.toLowerCase().includes(query),
	);
}

export function SavedVocabulary() {
	const router = useRouter();
	const colors = useThemeColors();
	const insets = useSafeAreaInsets();
	const params = useLocalSearchParams<{ kind?: string }>();
	const [kind, setKind] = useState<VocabularyKind>(
		params.kind === "phrase" ? "phrase" : "word",
	);
	const [filter, setFilter] = useState<Filter>("all");
	const [search, setSearch] = useState("");

	const vocabulary = useVocabulary();
	const entries = kind === "word" ? vocabulary.words : vocabulary.phrases;
	const query = search.trim().toLowerCase();

	const searched = useMemo(
		() => entries.filter((entry) => matchesSearch(entry, query)),
		[entries, query],
	);

	const visible = useMemo(
		() =>
			searched
				.filter((entry) => matchesFilter(entry, filter))
				.sort((a, b) => {
					if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
					return a.title.localeCompare(b.title);
				}),
		[searched, filter],
	);

	const counts = useMemo(() => {
		const result: Record<Filter, number> = {
			all: 0,
			due: 0,
			new: 0,
			learning: 0,
			reviewing: 0,
			mastered: 0,
		};
		for (const entry of searched) {
			for (const item of FILTERS) {
				if (matchesFilter(entry, item.value)) result[item.value] += 1;
			}
		}
		return result;
	}, [searched]);

	const noun = kind === "word" ? "word" : "phrase";

	return (
		<>
			<Stack.Screen
				options={{
					title: kind === "word" ? "Words" : "Phrases",
					headerSearchBarOptions: {
						placeholder: `Search ${noun}s`,
						autoCapitalize: "none",
						hideWhenScrolling: false,
						onChangeText: (event) => setSearch(event.nativeEvent.text),
						onCancelButtonPress: () => setSearch(""),
					},
					headerRight: () => (
						<Pressable
							onPress={() => router.push("/vocabulary/add")}
							hitSlop={10}
							accessibilityRole="button"
							accessibilityLabel={`Add ${noun}`}
							className="size-9 items-center justify-center active:opacity-60"
						>
							<Ionicons name="add" size={26} color={colors.ink} />
						</Pressable>
					),
				}}
			/>
			<ScrollView
				className="flex-1 bg-canvas"
				contentInsetAdjustmentBehavior="automatic"
				keyboardDismissMode="on-drag"
				contentContainerStyle={{
					paddingHorizontal: 16,
					paddingTop: 8,
					paddingBottom: insets.bottom + 32,
				}}
			>
				<View
					className="mb-3 flex-row gap-1 rounded-full bg-track p-1"
					accessibilityRole="tablist"
				>
					{KINDS.map((item) => {
						const isActive = item.value === kind;
						return (
							<Pressable
								key={item.value}
								onPress={() => {
									setKind(item.value);
									setFilter("all");
								}}
								accessibilityRole="tab"
								accessibilityState={{ selected: isActive }}
								className={`h-9 flex-1 items-center justify-center rounded-full ${isActive ? "bg-surface" : ""}`}
							>
								<Text
									className={`font-semibold text-[14px] ${isActive ? "text-ink" : "text-ink-muted"}`}
								>
									{item.label}
								</Text>
							</Pressable>
						);
					})}
				</View>

				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					className="-mx-4 mb-4"
					style={{ flexGrow: 0 }}
					contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
				>
					{FILTERS.map((item) => {
						const isActive = item.value === filter;
						const count = counts[item.value];
						if (item.value !== "all" && count === 0 && !isActive) return null;
						return (
							<Pressable
								key={item.value}
								onPress={() => setFilter(item.value)}
								accessibilityRole="button"
								accessibilityState={{ selected: isActive }}
								accessibilityLabel={`${item.label}, ${count}`}
								className={`h-8 flex-row items-center gap-1.5 rounded-full px-3.5 ${isActive ? "bg-ink" : "border border-line bg-surface"}`}
							>
								<Text
									className={`font-semibold text-[13px] ${isActive ? "text-surface" : "text-ink"}`}
								>
									{item.label}
								</Text>
								<Text
									className={`text-[13px] ${isActive ? "text-surface/70" : "text-ink-faint"}`}
									style={{ fontVariant: ["tabular-nums"] }}
								>
									{count}
								</Text>
							</Pressable>
						);
					})}
				</ScrollView>

				<Panel>
					{vocabulary.isLoading ? (
						SKELETON_KEYS.map((key, index) => (
							<View
								key={key}
								className={`gap-1.5 px-4 py-3.5 ${index < SKELETON_KEYS.length - 1 ? "border-line border-b" : ""}`}
							>
								<Skeleton className="h-4 w-32" />
								<Skeleton className="h-3 w-20" />
							</View>
						))
					) : visible.length === 0 ? (
						<EmptyVocabulary
							hasSavedItems={entries.length > 0}
							noun={noun}
							onAdd={() => router.push("/vocabulary/add")}
						/>
					) : (
						visible.map((entry, index) => (
							<VocabularyRow
								key={entry.id}
								entry={entry}
								isLast={index === visible.length - 1}
								onPress={() =>
									router.push({
										pathname: "/vocabulary/entry",
										params: { kind: entry.kind, id: entry.id },
									})
								}
							/>
						))
					)}
				</Panel>
			</ScrollView>
		</>
	);
}
