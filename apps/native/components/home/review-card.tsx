import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS, SKILL_TINT, useThemeColors } from "@/lib/theme";
import { trpc } from "@/utils/trpc";

function QueueRow({
	icon,
	title,
	detail,
	count,
	isLoading,
	isLast,
	onPress,
}: {
	icon: ReactNode;
	title: string;
	detail: string;
	count?: number;
	isLoading?: boolean;
	isLast?: boolean;
	onPress: () => void;
}) {
	const colors = useThemeColors();

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={`${title}. ${detail}`}
			className={`flex-row items-center gap-3 px-4 py-3 active:bg-subtle ${isLast ? "" : "border-line border-b"}`}
		>
			{icon}
			<View className="min-w-0 flex-1">
				<Text className="font-medium text-[15px] text-ink">{title}</Text>
				{isLoading ? (
					<Skeleton className="mt-1 h-3 w-28" />
				) : (
					<Text className="text-ink-muted text-xs" numberOfLines={1}>
						{detail}
					</Text>
				)}
			</View>
			{count ? (
				<View className="h-6 min-w-6 items-center justify-center rounded-full bg-accent-soft px-2">
					<Text className="font-semibold text-accent text-xs">{count}</Text>
				</View>
			) : null}
			<Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
		</Pressable>
	);
}

function IconChip({
	tint,
	name,
}: {
	tint: string;
	name: ComponentProps<typeof Ionicons>["name"];
}) {
	return (
		<View
			className="size-10 items-center justify-center rounded-[10px]"
			style={{ backgroundColor: tint }}
		>
			<Ionicons name={name} size={18} color={COLORS.ink} />
		</View>
	);
}

export function ReviewCard() {
	const router = useRouter();
	const wordsQuery = useQuery(
		trpc.vocabulary.getWords.queryOptions({ limit: 200 }),
	);
	const mistakesQuery = useQuery(
		trpc.grammar.getMistakeBank.queryOptions({ dueOnly: true, limit: 50 }),
	);

	const dueWords = wordsQuery.data?.filter((word) => word.isDue).length ?? 0;
	const savedWords = wordsQuery.data?.length ?? 0;
	const dueMistakes = mistakesQuery.data?.length ?? 0;

	return (
		<Panel>
			<PanelHeader title="Review" />
			<View className="border-line border-t">
				<QueueRow
					icon={<IconChip tint={SKILL_TINT.vocabulary} name="book-outline" />}
					title="Words"
					detail={
						dueWords > 0
							? `${dueWords} ${dueWords === 1 ? "word" : "words"} due for review`
							: savedWords > 0
								? `All caught up. ${savedWords} saved`
								: "Saved words show up here"
					}
					count={dueWords}
					isLoading={wordsQuery.isLoading}
					onPress={() => router.navigate("/vocabulary")}
				/>
				<QueueRow
					icon={<IconChip tint={SKILL_TINT.grammar} name="create-outline" />}
					title="Grammar mistakes"
					detail={
						dueMistakes > 0
							? `${dueMistakes} to practice again`
							: "No mistakes to review right now"
					}
					count={dueMistakes}
					isLoading={mistakesQuery.isLoading}
					onPress={() => openOnWeb("/grammar/review")}
				/>
				<QueueRow
					icon={
						<View className="size-10 items-center justify-center rounded-full bg-[#C5E0FF]">
							<Ionicons name="call" size={16} color={COLORS.ink} />
						</View>
					}
					title="Call a tutor"
					detail="Talk out loud with an AI tutor"
					isLast
					onPress={() => openOnWeb("/practice/call")}
				/>
			</View>
		</Panel>
	);
}
