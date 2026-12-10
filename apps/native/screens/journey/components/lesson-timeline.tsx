import { Ionicons } from "@expo/vector-icons";
import { type ComponentProps, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import type { CourseLesson, CourseUnit } from "@/lib/api-types";
import { getCurrentLesson, getLessonAction } from "@/lib/course";
import { useThemeColors } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];
const SKILLS: Record<string, { label: string; icon: IconName }> = {
	grammar: { label: "Grammar", icon: "shapes-outline" },
	vocabulary: { label: "Vocabulary", icon: "albums-outline" },
	reading: { label: "Reading", icon: "book-outline" },
	listening: { label: "Listening", icon: "headset-outline" },
	speaking: { label: "Speaking", icon: "mic-outline" },
	writing: { label: "Writing", icon: "pencil-outline" },
};
const ACTION_LABELS = {
	start: "Start lesson",
	resume: "Resume lesson",
	review: "Review lesson",
	upgrade: "Unlock with Pro",
};

function lockMessage(lesson: CourseLesson) {
	switch (lesson.lockReason) {
		case "daily_new_lesson_limit":
			return "Your next free lesson unlocks tomorrow.";
		case "free_unit_locked":
			return "This unit is included with Pro.";
		case "curriculum_locked":
			return "Complete the previous unit to unlock this lesson.";
		default:
			return null;
	}
}

function Waypoint({
	lesson,
	featured,
	first,
	last,
}: {
	lesson: CourseLesson;
	featured: boolean;
	first: boolean;
	last: boolean;
}) {
	const colors = useThemeColors();
	const done = lesson.status === "completed";
	const locked = lesson.status === "locked";
	return (
		<View className="w-7 items-center" aria-hidden>
			{first && last ? null : (
				<View
					style={{
						position: "absolute",
						width: 3,
						top: first ? 24 : 0,
						...(last ? { height: 24 } : { bottom: 0 }),
					}}
				>
					<Svg width="3" height="100%">
						<Line
							x1="1.5"
							x2="1.5"
							y1="0"
							y2="100%"
							stroke={colors.lineStrong}
							strokeWidth={2.5}
							strokeDasharray="1 6"
							strokeLinecap="round"
						/>
					</Svg>
				</View>
			)}
			<View
				className="mt-2.5 size-7 items-center justify-center rounded-full border-2"
				style={{
					borderColor: done
						? colors.success
						: featured
							? colors.accent
							: colors.lineStrong,
					backgroundColor: featured ? colors.accent : colors.canvas,
				}}
			>
				{done ? (
					<Ionicons name="checkmark" size={16} color={colors.success} />
				) : locked || featured ? (
					<Ionicons
						name={locked ? "lock-closed" : "navigate"}
						size={13}
						color={featured ? colors.canvas : colors.inkMuted}
					/>
				) : null}
			</View>
		</View>
	);
}

type LessonStepProps = {
	lesson: CourseLesson;
	number: number;
	canUpgrade: boolean;
	onOpen: (lesson: CourseLesson) => void;
};

function FeaturedLesson({
	lesson,
	number,
	canUpgrade,
	onOpen,
}: LessonStepProps) {
	const skill = SKILLS[lesson.lessonType];
	const action = getLessonAction(lesson);
	const canOpen = action && (action !== "upgrade" || canUpgrade);
	const message = lockMessage(lesson);
	return (
		<View
			className="overflow-hidden rounded-[24px] border border-[#465485] bg-[#222646] px-5 pb-5"
			style={{
				backgroundImage:
					"linear-gradient(145deg, #353461 0%, #26375D 54%, #192640 100%)",
			}}
		>
			<View className="min-h-[98px] flex-row items-center justify-between gap-2">
				<View className="flex-1 items-start gap-1.5 py-3">
					<Text className="font-semibold text-[#C7CCFF] text-[13px]">
						Lesson {number}
					</Text>
					<View className="flex-row flex-wrap items-center gap-1.5">
						<Ionicons
							name={skill?.icon ?? "book-outline"}
							size={16}
							color="#DCE6FF"
						/>
						<Text className="font-medium text-[#E2E9FF] text-[14px]">
							{skill?.label ?? "Lesson"}
						</Text>
					</View>
				</View>
				<Image
					source={require("../../../assets/images/journey-map.png")}
					resizeMode="contain"
					accessible={false}
					className="h-[100px] w-[120px]"
				/>
			</View>
			<Text
				accessibilityRole="header"
				className="font-bold text-[25px] text-white leading-[30px] tracking-tight"
			>
				{lesson.title}
			</Text>
			{lesson.subtitle ? (
				<Text className="mt-1.5 text-[#D1D9ED] text-[15px] leading-[21px]">
					{lesson.subtitle}
				</Text>
			) : null}
			{message ? (
				<Text className="mt-3 font-medium text-[#DCE6FF] text-sm">
					{message}
				</Text>
			) : null}
			<View className="mt-4 flex-row flex-wrap items-center gap-x-4 gap-y-2">
				{canOpen ? (
					<Pressable
						onPress={() => onOpen(lesson)}
						accessibilityRole="button"
						accessibilityLabel={`${ACTION_LABELS[action]}, ${lesson.title}`}
						className="min-h-11 flex-row items-center justify-center gap-2 rounded-full bg-[#DFE7FF] px-5 py-2 active:opacity-80"
					>
						<Ionicons
							name={action === "upgrade" ? "lock-open-outline" : "play"}
							size={15}
							color="#223361"
						/>
						<Text className="font-bold text-[#223361] text-[15px]">
							{ACTION_LABELS[action]}
						</Text>
					</Pressable>
				) : null}
				{lesson.estimatedMinutes ? (
					<View className="flex-row items-center gap-1.5">
						<Ionicons name="time-outline" size={15} color="#C6D1EA" />
						<Text className="text-[#D1D9ED] text-[13px]">
							{lesson.estimatedMinutes} min
						</Text>
					</View>
				) : null}
			</View>
		</View>
	);
}

function LessonRow({ lesson, number, canUpgrade, onOpen }: LessonStepProps) {
	const colors = useThemeColors();
	const action = getLessonAction(lesson);
	const canOpen = !!action && (action !== "upgrade" || canUpgrade);
	const skill = SKILLS[lesson.lessonType]?.label ?? "Lesson";
	const state =
		lesson.status === "completed"
			? "Completed"
			: lesson.status === "locked"
				? "Locked"
				: null;
	const meta = [
		skill,
		lesson.estimatedMinutes ? `${lesson.estimatedMinutes} min` : null,
	]
		.filter(Boolean)
		.join(" · ");
	return (
		<Pressable
			onPress={() => onOpen(lesson)}
			disabled={!canOpen}
			accessible
			accessibilityRole={canOpen ? "button" : "text"}
			accessibilityState={{ disabled: !canOpen }}
			accessibilityLabel={[
				`Lesson ${number}`,
				lesson.title,
				meta,
				state,
				action ? ACTION_LABELS[action] : lockMessage(lesson),
			]
				.filter(Boolean)
				.join(", ")}
			className="min-h-[76px] flex-row items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:opacity-80"
		>
			<View className="flex-1 gap-1">
				<Text className="font-medium text-[12px] text-ink-muted">
					Lesson {number} · {meta}
				</Text>
				<Text
					className={`font-semibold text-[16px] leading-[21px] ${lesson.status === "locked" ? "text-ink-muted" : "text-ink"}`}
				>
					{lesson.title}
				</Text>
			</View>
			{action === "upgrade" ? (
				<Text className="font-semibold text-ink-muted text-xs">Pro</Text>
			) : canOpen ? (
				<Ionicons
					name={action === "resume" ? "play" : "chevron-forward"}
					size={16}
					color={colors.inkMuted}
				/>
			) : null}
		</Pressable>
	);
}

export function LessonTimeline({
	unit,
	canUpgrade,
	onOpen,
}: {
	unit: CourseUnit;
	canUpgrade: boolean;
	onOpen: (lesson: CourseLesson) => void;
}) {
	const colors = useThemeColors();
	const [showEarlier, setShowEarlier] = useState(false);
	const next = getCurrentLesson(unit);
	const firstUnfinished = unit.lessons.findIndex(
		(lesson) => lesson.status !== "completed",
	);
	const start = firstUnfinished > 1 && !showEarlier ? firstUnfinished : 0;
	const lessons = unit.lessons.slice(start);
	return (
		<View>
			{firstUnfinished > 1 ? (
				<Pressable
					onPress={() => setShowEarlier(!showEarlier)}
					accessibilityRole="button"
					accessibilityState={{ expanded: showEarlier }}
					className="mb-2 min-h-11 flex-row items-center gap-2 active:opacity-70"
				>
					<Ionicons name="checkmark-done" size={21} color={colors.success} />
					<Text className="font-medium text-ink-muted text-sm">
						{firstUnfinished} completed lessons
					</Text>
					<Ionicons
						name={showEarlier ? "chevron-up" : "chevron-down"}
						size={14}
						color={colors.inkMuted}
					/>
				</Pressable>
			) : null}
			{lessons.map((lesson, index) => {
				const featured =
					lesson === next &&
					lesson.status !== "completed" &&
					lesson.lockReason !== "curriculum_locked";
				const Step = featured ? FeaturedLesson : LessonRow;
				return (
					<View key={lesson.id} className="flex-row gap-2.5">
						<Waypoint
							lesson={lesson}
							featured={featured}
							first={index === 0}
							last={index === lessons.length - 1}
						/>
						<View className="flex-1 pb-3">
							<Step
								lesson={lesson}
								number={start + index + 1}
								onOpen={onOpen}
								canUpgrade={canUpgrade}
							/>
						</View>
					</View>
				);
			})}
		</View>
	);
}
