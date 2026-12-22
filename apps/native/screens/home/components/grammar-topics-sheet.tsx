import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	Modal,
	Platform,
	Pressable,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CefrBadge, Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import type { RouterOutputs } from "@/lib/api-types";
import { useThemeColors } from "@/lib/theme";
import { trpc } from "@/lib/trpc";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
type CefrLevel = (typeof LEVELS)[number];

const LEVEL_LABELS: Record<CefrLevel, string> = {
	A1: "Beginner",
	A2: "Elementary",
	B1: "Intermediate",
	B2: "Upper-Intermediate",
	C1: "Advanced",
	C2: "Proficiency",
};

type CatalogTopic = RouterOutputs["grammar"]["getCatalog"]["topics"][number];

const SKELETON_KEYS = ["g1", "g2", "g3", "g4", "g5"] as const;

export function GrammarTopicsSheet({
	visible,
	onClose,
	onOpenWeb,
}: {
	visible: boolean;
	onClose: () => void;
	onOpenWeb: (path: string) => void;
}) {
	const colors = useThemeColors();
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedLevel, setSelectedLevel] = useState<CefrLevel | "all">("all");
	const pendingWebPathRef = useRef<string | null>(null);

	const { data: catalog, isLoading } = useQuery({
		...trpc.grammar.getCatalog.queryOptions(),
		enabled: visible,
	});
	const { data: bankSummary } = useQuery({
		...trpc.mistakeBank.summary.queryOptions(),
		enabled: visible,
	});

	useEffect(() => {
		if (!visible) {
			setSearchQuery("");
			setSelectedLevel("all");
		}
	}, [visible]);

	const topics = useMemo(() => catalog?.topics ?? [], [catalog?.topics]);

	const levelCounts = useMemo(() => {
		const counts: Record<CefrLevel, number> = {
			A1: 0,
			A2: 0,
			B1: 0,
			B2: 0,
			C1: 0,
			C2: 0,
		};
		for (const topic of topics) {
			const level = topic.level as CefrLevel;
			if (counts[level] !== undefined) {
				counts[level] += 1;
			}
		}
		return counts;
	}, [topics]);

	const filteredTopics = useMemo(() => {
		const normalized = searchQuery.trim().toLowerCase();
		return topics
			.filter((topic) => {
				if (selectedLevel !== "all" && topic.level !== selectedLevel) {
					return false;
				}
				if (!normalized) return true;
				const searchable = [
					topic.title,
					topic.summary,
					topic.description,
					topic.category,
					topic.ruleTitles.join(" "),
					topic.vocabulary.join(" "),
					topic.objectives.join(" "),
				]
					.filter(Boolean)
					.join(" ")
					.toLowerCase();
				return searchable.includes(normalized);
			})
			.sort((left, right) => {
				if (left.level !== right.level) {
					return left.level.localeCompare(right.level);
				}
				return left.title.localeCompare(right.title);
			});
	}, [topics, searchQuery, selectedLevel]);

	const groupedTopics = useMemo(() => {
		const groups: Record<CefrLevel, CatalogTopic[]> = {
			A1: [],
			A2: [],
			B1: [],
			B2: [],
			C1: [],
			C2: [],
		};
		for (const topic of filteredTopics) {
			const level = topic.level as CefrLevel;
			if (groups[level]) {
				groups[level].push(topic);
			}
		}
		return LEVELS.filter((level) => groups[level].length > 0).map((level) => ({
			level,
			label: LEVEL_LABELS[level],
			topics: groups[level],
		}));
	}, [filteredTopics]);

	const dueMistakes = bankSummary?.patternsDue ?? 0;

	const openAfterClose = (path: string) => {
		if (Platform.OS === "ios") {
			pendingWebPathRef.current = path;
			onClose();
			return;
		}
		onClose();
		onOpenWeb(path);
	};

	const handleDismiss = () => {
		const path = pendingWebPathRef.current;
		if (!path) return;
		pendingWebPathRef.current = null;
		onOpenWeb(path);
	};

	const openTopic = (slug: string) => {
		openAfterClose(`/practice/grammar/${slug}`);
	};

	const openMistakeBank = () => {
		openAfterClose("/mistake-bank");
	};

	return (
		<Modal
			visible={visible}
			animationType="slide"
			presentationStyle="pageSheet"
			onRequestClose={onClose}
			onDismiss={handleDismiss}
		>
			<SafeAreaView className="flex-1 bg-canvas" edges={["bottom"]}>
				<View className="flex-row items-center justify-between border-line border-b bg-surface px-4 py-3">
					<View className="w-12" />
					<Text className="font-semibold text-base text-ink">
						Grammar topics
					</Text>
					<Pressable
						onPress={onClose}
						hitSlop={8}
						accessibilityRole="button"
						className="w-12 items-end"
					>
						<Text className="font-semibold text-accent text-base">Done</Text>
					</Pressable>
				</View>

				<View className="gap-3 border-line border-b bg-surface px-4 py-3">
					<View className="h-10 flex-row items-center gap-2 rounded-xl border border-line bg-canvas px-3">
						<Ionicons name="search" size={16} color={colors.inkFaint} />
						<TextInput
							value={searchQuery}
							onChangeText={setSearchQuery}
							placeholder="Search topics"
							placeholderTextColor={colors.inkFaint}
							returnKeyType="search"
							clearButtonMode="while-editing"
							className="flex-1 text-ink text-sm"
						/>
						{searchQuery.length > 0 ? (
							<Pressable
								onPress={() => setSearchQuery("")}
								accessibilityRole="button"
								accessibilityLabel="Clear search"
								hitSlop={8}
							>
								<Ionicons
									name="close-circle"
									size={16}
									color={colors.inkFaint}
								/>
							</Pressable>
						) : null}
					</View>

					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerClassName="gap-1.5"
					>
						<Pressable
							onPress={() => setSelectedLevel("all")}
							accessibilityRole="button"
							accessibilityState={{ selected: selectedLevel === "all" }}
							className={`h-8 items-center justify-center rounded-full px-3 ${
								selectedLevel === "all"
									? "bg-ink"
									: "border border-line bg-canvas"
							}`}
						>
							<Text
								className={`font-medium text-xs ${
									selectedLevel === "all" ? "text-surface" : "text-ink-muted"
								}`}
							>
								All
							</Text>
						</Pressable>

						{LEVELS.map((level) => {
							const disabled = levelCounts[level] === 0;
							const active = selectedLevel === level;
							return (
								<Pressable
									key={level}
									disabled={disabled}
									onPress={() => setSelectedLevel(level)}
									accessibilityRole="button"
									accessibilityState={{ selected: active, disabled }}
									className={`h-8 items-center justify-center rounded-full px-3 ${
										active ? "bg-ink" : "border border-line bg-canvas"
									} ${disabled ? "opacity-40" : ""}`}
								>
									<Text
										className={`font-medium text-xs ${
											active ? "text-surface" : "text-ink-muted"
										}`}
									>
										{level}
									</Text>
								</Pressable>
							);
						})}
					</ScrollView>
				</View>

				<ScrollView
					contentContainerClassName="gap-5 p-4 pb-8"
					keyboardShouldPersistTaps="handled"
				>
					<Pressable
						onPress={openMistakeBank}
						accessibilityRole="button"
						className="flex-row items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-subtle"
					>
						<View className="min-w-0 flex-1">
							<Text className="font-medium text-ink text-sm">Mistake bank</Text>
							<Text className="text-ink-muted text-xs">
								{dueMistakes === 0
									? "Nothing due right now"
									: dueMistakes === 1
										? "1 due mistake"
										: `${dueMistakes} due mistakes`}
							</Text>
						</View>
						<Ionicons
							name="chevron-forward"
							size={16}
							color={colors.inkFaint}
						/>
					</Pressable>

					{isLoading ? (
						<Panel>
							{SKELETON_KEYS.map((key, index) => (
								<View
									key={key}
									className={`gap-2 px-4 py-3.5 ${
										index < SKELETON_KEYS.length - 1
											? "border-line border-b"
											: ""
									}`}
								>
									<Skeleton className="h-4 w-2/3" />
									<Skeleton className="h-3 w-full" />
								</View>
							))}
						</Panel>
					) : groupedTopics.length === 0 ? (
						<View className="items-center gap-1.5 rounded-2xl border border-line bg-surface px-6 py-10">
							<Text className="font-semibold text-base text-ink">
								No matching topics
							</Text>
							<Text className="text-center text-ink-muted text-sm">
								{searchQuery.trim()
									? "Try another search term or switch levels."
									: "Grammar topics will show up here as they unlock."}
							</Text>
						</View>
					) : (
						groupedTopics.map((group) => (
							<View key={group.level} className="gap-2">
								<View className="flex-row items-center gap-2 px-1">
									<CefrBadge level={group.level} />
									<Text className="font-semibold text-ink text-sm">
										{group.label}
									</Text>
									<Text
										className="ml-auto text-ink-muted text-xs"
										style={{ fontVariant: ["tabular-nums"] }}
									>
										{group.topics.length}
									</Text>
								</View>

								<Panel>
									{group.topics.map((topic, index) => (
										<Pressable
											key={topic.id}
											onPress={() => openTopic(topic.slug)}
											accessibilityRole="button"
											className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-subtle ${
												index < group.topics.length - 1
													? "border-line border-b"
													: ""
											}`}
										>
											<View className="min-w-0 flex-1 gap-0.5">
												<Text
													className="font-semibold text-ink text-sm"
													numberOfLines={1}
												>
													{topic.title}
												</Text>
												{topic.summary ? (
													<Text
														className="text-ink-muted text-xs leading-[17px]"
														numberOfLines={2}
													>
														{topic.summary}
													</Text>
												) : null}
											</View>
											{topic.status === "completed" ? (
												<Ionicons
													name="checkmark-circle"
													size={18}
													color={colors.success}
												/>
											) : topic.progress > 0 ? (
												<Text
													className="font-medium text-accent text-xs"
													style={{ fontVariant: ["tabular-nums"] }}
												>
													{topic.progress}%
												</Text>
											) : null}
											<Ionicons
												name="chevron-forward"
												size={16}
												color={colors.inkFaint}
											/>
										</Pressable>
									))}
								</Panel>
							</View>
						))
					)}
				</ScrollView>
			</SafeAreaView>
		</Modal>
	);
}
