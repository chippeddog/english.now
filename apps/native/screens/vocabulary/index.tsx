import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui/icon-button";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { SKILL_TINT, useThemeColors } from "@/lib/theme";
import { LibraryRow } from "@/screens/vocabulary/components/library-row";
import { StudyHero } from "@/screens/vocabulary/components/study-hero";
import { VocabularyRow } from "@/screens/vocabulary/components/vocabulary-row";
import {
	nextReviewAt,
	summarize,
	useVocabulary,
	type VocabularyEntry,
	type VocabularyKind,
} from "@/screens/vocabulary/use-vocabulary";

const RECENT_LIMIT = 5;
const SKELETON_KEYS = ["r1", "r2", "r3"] as const;

function SectionTitle({
	title,
	actionLabel,
	onAction,
}: {
	title: string;
	actionLabel?: string;
	onAction?: () => void;
}) {
	const colors = useThemeColors();

	return (
		<View className="mt-8 mb-3 flex-row items-end justify-between px-1">
			<Text
				className="font-bold text-[22px] text-ink tracking-tight"
				accessibilityRole="header"
			>
				{title}
			</Text>
			{actionLabel && onAction ? (
				<Pressable
					onPress={onAction}
					hitSlop={10}
					accessibilityRole="button"
					className="flex-row items-center active:opacity-60"
				>
					<Text className="text-[15px] text-ink-muted">{actionLabel}</Text>
					<Ionicons name="chevron-forward" size={16} color={colors.inkMuted} />
				</Pressable>
			) : null}
		</View>
	);
}

export function Vocabulary() {
	const router = useRouter();
	const vocabulary = useVocabulary();
	const stats = summarize(vocabulary.all);
	const wordStats = summarize(vocabulary.words);
	const phraseStats = summarize(vocabulary.phrases);
	const recent = vocabulary.recent.slice(0, RECENT_LIMIT);

	const openAdd = () => router.push("/vocabulary/add");
	const openSaved = (kind: VocabularyKind) =>
		router.push({ pathname: "/vocabulary/saved", params: { kind } });
	const openEntry = (entry: VocabularyEntry) =>
		router.push({
			pathname: "/vocabulary/entry",
			params: { kind: entry.kind, id: entry.id },
		});

	return (
		<TabScreen
			showHeader={false}
			refreshing={vocabulary.isRefreshing}
			onRefresh={vocabulary.refetch}
		>
			<View className="mb-1 flex-row items-center justify-between">
				<Text
					className="font-bold text-[34px] text-ink tracking-tight"
					accessibilityRole="header"
				>
					Vocabulary
				</Text>
				<IconButton icon="add" label="Add word or phrase" onPress={openAdd} />
			</View>

			{vocabulary.isError && !vocabulary.isLoading ? (
				<Panel className="mt-6 items-center px-6 py-8">
					<Text className="text-center font-semibold text-base text-ink">
						Couldn't load your vocabulary
					</Text>
					<Pressable
						onPress={vocabulary.refetch}
						accessibilityRole="button"
						className="mt-4 rounded-full bg-ink px-4 py-2.5 active:opacity-80"
					>
						<Text className="font-semibold text-sm text-surface">
							Try again
						</Text>
					</Pressable>
				</Panel>
			) : (
				<>
					<StudyHero
						stats={stats}
						nextReview={nextReviewAt(vocabulary.all)}
						isLoading={vocabulary.isLoading}
						onStudy={() => router.push("/vocabulary/study")}
						onAdd={openAdd}
					/>

					<SectionTitle title="Library" />
					<Panel>
						<LibraryRow
							icon="text"
							tint={SKILL_TINT.vocabulary}
							title="Words"
							count={wordStats.total}
							due={wordStats.due}
							isLoading={vocabulary.isLoading}
							isLast={false}
							onPress={() => openSaved("word")}
						/>
						<LibraryRow
							icon="chatbubble-ellipses"
							tint={SKILL_TINT.conversation}
							title="Phrases"
							count={phraseStats.total}
							due={phraseStats.due}
							isLoading={vocabulary.isLoading}
							isLast
							onPress={() => openSaved("phrase")}
						/>
					</Panel>

					{vocabulary.isLoading || recent.length > 0 ? (
						<>
							<SectionTitle
								title="Recently added"
								actionLabel={stats.total > RECENT_LIMIT ? "See all" : undefined}
								onAction={() =>
									openSaved(
										wordStats.total >= phraseStats.total ? "word" : "phrase",
									)
								}
							/>
							<Panel>
								{vocabulary.isLoading
									? SKELETON_KEYS.map((key, index) => (
											<View
												key={key}
												className={`gap-1.5 px-4 py-3.5 ${index < SKELETON_KEYS.length - 1 ? "border-line border-b" : ""}`}
											>
												<Skeleton className="h-4 w-32" />
												<Skeleton className="h-3 w-20" />
											</View>
										))
									: recent.map((entry, index) => (
											<VocabularyRow
												key={`${entry.kind}-${entry.id}`}
												entry={entry}
												isLast={index === recent.length - 1}
												onPress={() => openEntry(entry)}
											/>
										))}
							</Panel>
						</>
					) : null}
				</>
			)}
		</TabScreen>
	);
}
