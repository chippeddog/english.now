import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useQuery } from "@tanstack/react-query";
import { Image, Pressable, Text, View } from "react-native";
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from "react-native-svg";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { panelShadow } from "@/lib/theme";
import { trpc } from "@/lib/trpc";
import { TUTOR_PORTRAITS } from "@/lib/tutors";

function AudioLinesIcon({
	size = 16,
	color = "#FFFFFF",
}: {
	size?: number;
	color?: string;
}) {
	return (
		<Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
			<Line
				x1="2"
				y1="10"
				x2="2"
				y2="13"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<Line
				x1="6"
				y1="6"
				x2="6"
				y2="17"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<Line
				x1="10"
				y1="3"
				x2="10"
				y2="21"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<Line
				x1="14"
				y1="8"
				x2="14"
				y2="15"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<Line
				x1="18"
				y1="5"
				x2="18"
				y2="18"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<Line
				x1="22"
				y1="10"
				x2="22"
				y2="13"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
			/>
		</Svg>
	);
}

export function TutorPracticeCard({
	onOpenWeb,
}: {
	onOpenWeb: (path: string) => void;
}) {
	const { isDarkColorScheme } = useColorScheme();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const { data } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			type: "conversation",
			limit: 3,
		}),
	);

	const active = data?.items.find((item) => item.status === "active");
	const tutor = getCallTutor(profile?.preferredTutorId);
	const activeTutor =
		active?.type === "conversation" ? getCallTutor(active.tutorId) : tutor;

	const bgStart = isDarkColorScheme ? "#111E32" : "#F5FAFF";
	const bgMid = isDarkColorScheme ? "#132238" : "#EEF7FF";

	return (
		<View
			className="min-h-[208px] overflow-hidden rounded-3xl border border-line"
			style={[panelShadow, { backgroundColor: bgMid }]}
		>
			<Image
				source={TUTOR_PORTRAITS[tutor.id]}
				accessibilityElementsHidden
				style={{
					position: "absolute",
					top: 0,
					bottom: 0,
					right: 0,
					width: "44%",
					height: "100%",
				}}
				resizeMode="cover"
			/>

			<View
				pointerEvents="none"
				style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
			>
				<Svg
					width="100%"
					height="100%"
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
				>
					<Defs>
						<LinearGradient
							id="tutor-card-fade"
							x1="0%"
							y1="0%"
							x2="100%"
							y2="0%"
						>
							<Stop offset="0%" stopColor={bgStart} stopOpacity="1" />
							<Stop offset="56%" stopColor={bgMid} stopOpacity="1" />
							<Stop offset="68%" stopColor={bgMid} stopOpacity="0.82" />
							<Stop offset="80%" stopColor={bgMid} stopOpacity="0" />
						</LinearGradient>
					</Defs>
					<Rect
						x="0"
						y="0"
						width="100"
						height="100"
						fill="url(#tutor-card-fade)"
					/>
				</Svg>
			</View>

			<View className="w-[70%] flex-1 justify-between gap-2 p-5 pr-2">
				<View className="gap-2">
					<Text
						accessibilityRole="header"
						className="font-semibold text-[22px] text-ink leading-[27px] tracking-tight"
					>
						Practice with an AI tutor
					</Text>
					<Text
						className="text-ink-muted text-sm leading-[20px]"
						numberOfLines={3}
					>
						{active
							? `Continue “${active.title}” with ${activeTutor.name}.`
							: "Choose a topic, speak or type, then review your English together."}
					</Text>
				</View>

				<View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-1">
					<Pressable
						onPress={() =>
							onOpenWeb(
								active ? `/conversation/${active.id}` : "/practice/tutor",
							)
						}
						accessibilityRole="button"
						className="min-h-11 flex-row items-center gap-2 rounded-full bg-[#0062CC] px-5 py-2.5 active:opacity-85"
					>
						<AudioLinesIcon size={16} color="#FFFFFF" />
						<Text className="font-semibold text-sm text-white">
							{active ? "Resume" : `Practice with ${tutor.name}`}
						</Text>
					</Pressable>

					{active ? (
						<Pressable
							onPress={() => onOpenWeb("/practice/tutor")}
							accessibilityRole="button"
							hitSlop={6}
							className="py-2 active:opacity-70"
						>
							<Text className="font-medium text-[#0062CC] text-sm dark:text-accent">
								New session
							</Text>
						</Pressable>
					) : null}
				</View>
			</View>
		</View>
	);
}
