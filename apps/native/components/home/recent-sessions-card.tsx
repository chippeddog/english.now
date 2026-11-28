import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Pressable, Text, View } from "react-native";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS, SKILL_TINT } from "@/lib/theme";
import { trpc } from "@/utils/trpc";

const SESSION_STYLE = {
	conversation: {
		icon: "chatbubbles-outline",
		tint: SKILL_TINT.conversation,
		label: "Conversation",
		path: "conversation",
	},
	pronunciation: {
		icon: "mic-outline",
		tint: SKILL_TINT.pronunciation,
		label: "Pronunciation",
		path: "pronunciation",
	},
	grammar: {
		icon: "create-outline",
		tint: SKILL_TINT.grammar,
		label: "Grammar",
		path: "grammar",
	},
} as const;

const SKELETON_KEYS = ["r1", "r2", "r3"] as const;

function formatTitle(title: string) {
	if (/\s/.test(title) || !/[-_]/.test(title)) return title;
	const words = title.replace(/[-_]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

function formatRelative(date: Date) {
	const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
	if (minutes < 1) return "Just now";
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days === 1) return "Yesterday";
	if (days < 7) return `${days}d ago`;
	return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function scoreStyle(score: number) {
	if (score >= 80) return { bg: "bg-accent-soft", text: "text-accent" };
	if (score >= 60)
		return {
			bg: "bg-amber-50 dark:bg-amber-500/15",
			text: "text-amber-700 dark:text-amber-400",
		};
	return { bg: "bg-subtle", text: "text-ink-muted" };
}

export function RecentSessionsCard() {
	const { data, isLoading } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({ limit: 5, type: "all" }),
	);
	const items = data?.items ?? [];

	return (
		<Panel>
			<PanelHeader
				title="Recent sessions"
				actionLabel="View all"
				onAction={() => openOnWeb("/practice")}
			/>
			<View className="border-line border-t">
				{isLoading ? (
					SKELETON_KEYS.map((key) => (
						<View key={key} className="flex-row items-center gap-3 px-4 py-3">
							<Skeleton className="size-10 rounded-[10px]" />
							<View className="flex-1 gap-1.5">
								<Skeleton className="h-3.5 w-2/3" />
								<Skeleton className="h-3 w-1/3" />
							</View>
						</View>
					))
				) : items.length === 0 ? (
					<Text className="px-4 py-6 text-ink-muted text-sm leading-5">
						Finished conversations, pronunciation, and grammar sessions show up
						here with their scores.
					</Text>
				) : (
					items.map((session, index) => {
						const style = SESSION_STYLE[session.type];
						const isDone = session.status === "completed";
						const score =
							session.score !== null && isDone
								? Math.round(session.score)
								: null;
						const scoreColors = score !== null ? scoreStyle(score) : null;

						return (
							<Pressable
								key={`${session.type}-${session.id}`}
								onPress={() => openOnWeb(`/${style.path}/${session.id}`)}
								accessibilityRole="button"
								className={`flex-row items-center gap-3 px-4 py-3 active:bg-subtle ${index === items.length - 1 ? "" : "border-line border-b"}`}
							>
								<View
									className="size-10 items-center justify-center rounded-[10px]"
									style={{ backgroundColor: style.tint }}
								>
									<Ionicons name={style.icon} size={18} color={COLORS.ink} />
								</View>
								<View className="min-w-0 flex-1">
									<Text
										className="font-medium text-[15px] text-ink"
										numberOfLines={1}
									>
										{formatTitle(session.title)}
									</Text>
									<View className="mt-0.5 flex-row gap-3">
										<Text className="text-ink-muted text-xs">
											{style.label}
										</Text>
										<Text className="text-ink-muted text-xs">
											{formatRelative(new Date(session.createdAt))}
										</Text>
									</View>
								</View>
								{scoreColors && score !== null ? (
									<View className={`rounded-md px-2 py-0.5 ${scoreColors.bg}`}>
										<Text
											className={`font-semibold text-xs ${scoreColors.text}`}
										>
											{score}
										</Text>
									</View>
								) : session.status === "active" ? (
									<Text className="text-ink-muted text-xs">In progress</Text>
								) : null}
							</Pressable>
						);
					})
				)}
			</View>
		</Panel>
	);
}
