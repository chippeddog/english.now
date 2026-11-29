import { Ionicons } from "@expo/vector-icons";
import type React from "react";
import { Pressable, Text, View } from "react-native";
import { LogoMark } from "@/components/brand/logo-mark";
import { Bar, CefrBadge } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import type { CourseData, CourseLesson, CourseUnit } from "@/lib/api-types";
import { openOnWeb } from "@/lib/open-on-web";
import { COLORS } from "@/lib/theme";

function findCurrent(course: CourseData) {
	const unitIndex = Math.max(
		0,
		course.units.findIndex((unit) => unit.status === "active"),
	);
	const unit = course.units[unitIndex];
	if (!unit) return null;

	const pick = (status: CourseLesson["status"]) =>
		unit.lessons.findIndex((lesson) => lesson.status === status);
	const candidates = [pick("current"), pick("available"), pick("locked")];
	const lessonIndex =
		candidates.find((index) => index >= 0) ?? unit.lessons.length - 1;
	const lesson = unit.lessons[lessonIndex] ?? null;
	const nextLesson =
		unit.lessons[lessonIndex + 1] ??
		course.units[unitIndex + 1]?.lessons[0] ??
		null;

	return { unit, unitIndex, lesson, lessonIndex, nextLesson };
}

function NavySurface({ children }: { children: React.ReactNode }) {
	return (
		<View className="overflow-hidden rounded-2xl bg-[#181633]">
			<View
				className="absolute rounded-full bg-[#3479D7]"
				style={{
					pointerEvents: "none",
					width: 40,
					height: 40,
					top: -46,
					right: -46,
					boxShadow: "0 0 110px 90px rgba(52,121,215,0.5)",
				}}
			/>
			<View
				className="absolute inset-0 rounded-2xl border border-[rgba(65,147,255,0.25)]"
				style={{ pointerEvents: "none" }}
			/>
			<LogoMark
				size={150}
				style={{ position: "absolute", right: -28, bottom: -34, opacity: 0.95 }}
			/>
			<View className="p-5">{children}</View>
		</View>
	);
}

export function ContinueLearningCard({
	course,
	isLoading,
}: {
	course: CourseData | null;
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<NavySurface>
				<View className="min-h-[200px] gap-3">
					<Skeleton className="h-6 w-28 bg-white/10" />
					<Skeleton className="h-8 w-3/4 bg-white/10" />
					<Skeleton className="h-4 w-1/2 bg-white/10" />
				</View>
			</NavySurface>
		);
	}

	const current = course ? findCurrent(course) : null;

	if (!course || !current?.lesson) {
		return (
			<NavySurface>
				<View className="min-h-[180px] max-w-[78%] justify-center">
					<Text className="font-semibold text-[22px] text-white tracking-tight">
						Choose your course
					</Text>
					<Text className="mt-2 text-[15px] text-white/70 leading-[22px]">
						Pick a level and get a learning path of short daily lessons.
					</Text>
					<View className="mt-5 flex-row">
						<CardButton
							label="Browse courses"
							onPress={() => openOnWeb("/courses")}
						/>
					</View>
				</View>
			</NavySurface>
		);
	}

	return (
		<NavySurface>
			<CurrentLesson
				level={course.level}
				unit={current.unit}
				unitIndex={current.unitIndex}
				lesson={current.lesson}
				lessonIndex={current.lessonIndex}
				nextLesson={current.nextLesson}
			/>
		</NavySurface>
	);
}

function CardButton({
	label,
	onPress,
	icon,
}: {
	label: string;
	onPress: () => void;
	icon?: React.ComponentProps<typeof Ionicons>["name"];
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			className="h-11 flex-row items-center gap-2 rounded-[10px] bg-white px-5 active:opacity-85"
		>
			{icon ? <Ionicons name={icon} size={16} color={COLORS.ink} /> : null}
			<Text className="font-semibold text-[#172033] text-[15px]">{label}</Text>
		</Pressable>
	);
}

function CurrentLesson({
	level,
	unit,
	unitIndex,
	lesson,
	lessonIndex,
	nextLesson,
}: {
	level: string;
	unit: CourseUnit;
	unitIndex: number;
	lesson: CourseLesson;
	lessonIndex: number;
	nextLesson: CourseLesson | null;
}) {
	const isLocked = lesson.status === "locked";
	const ctaLabel =
		lesson.status === "completed"
			? "Review lesson"
			: lesson.activeAttemptId
				? "Resume lesson"
				: "Start lesson";

	return (
		<View className="pr-16">
			<View className="flex-row items-center gap-2">
				<CefrBadge level={level} onDark />
				<Text className="flex-1 text-[13px] text-white/70" numberOfLines={1}>
					Unit {unitIndex + 1} <Text className="text-white/40">/</Text>{" "}
					{unit.title}
				</Text>
			</View>

			<Text className="mt-4 font-semibold text-[24px] text-white leading-[30px] tracking-tight">
				{lesson.title}
			</Text>
			{lesson.subtitle ? (
				<Text
					className="mt-1 text-[15px] text-white/70 leading-[22px]"
					numberOfLines={2}
				>
					{lesson.subtitle}
				</Text>
			) : null}

			<View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-1">
				<Text className="text-[13px] text-white/70">
					Lesson {lessonIndex + 1} of {unit.lessons.length}
				</Text>
				{lesson.estimatedMinutes ? (
					<View className="flex-row items-center gap-1">
						<Ionicons
							name="time-outline"
							size={13}
							color="rgba(255,255,255,0.7)"
						/>
						<Text className="text-[13px] text-white/70">
							{lesson.estimatedMinutes} min
						</Text>
					</View>
				) : null}
			</View>

			<View className="mt-4 max-w-[220px]">
				<Bar
					value={unit.progress}
					trackClassName="bg-white/15"
					fillClassName="bg-[#4193FF]"
				/>
				<Text className="mt-1.5 text-white/60 text-xs">
					{unit.progress}% of this unit done
				</Text>
			</View>

			<View className="mt-5 flex-row flex-wrap items-center gap-2">
				{isLocked ? (
					lesson.lockReason === "free_unit_locked" ? (
						<Pressable
							onPress={() => openOnWeb("/pricing")}
							accessibilityRole="button"
							className="h-11 flex-row items-center gap-2 rounded-[10px] bg-[#007AFF] px-5 active:opacity-85"
						>
							<Ionicons name="lock-closed" size={15} color="#fff" />
							<Text className="font-semibold text-[15px] text-white">
								Unlock with Pro
							</Text>
						</Pressable>
					) : (
						<View className="h-11 flex-row items-center gap-2 rounded-[10px] bg-white/10 px-4">
							<Ionicons
								name="lock-closed"
								size={15}
								color="rgba(255,255,255,0.8)"
							/>
							<Text className="text-sm text-white/80">
								Next lesson unlocks tomorrow
							</Text>
						</View>
					)
				) : (
					<CardButton
						label={ctaLabel}
						onPress={() => openOnWeb(`/lesson/${lesson.id}`)}
					/>
				)}
				<Pressable
					onPress={() => openOnWeb("/lessons")}
					accessibilityRole="button"
					className="h-11 justify-center rounded-[10px] px-3 active:bg-white/10"
				>
					<Text className="font-medium text-sm text-white/80">All lessons</Text>
				</Pressable>
			</View>

			{nextLesson && !isLocked ? (
				<Text className="mt-3 text-white/50 text-xs" numberOfLines={1}>
					Up next: {nextLesson.title}
				</Text>
			) : null}
		</View>
	);
}
