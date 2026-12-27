import { CALL_TUTORS } from "@english.now/api/services/call-tutors";
import {
	LEARNER_AGES,
	LEARNER_GENDERS,
	type LearnerAge,
	type LearnerGender,
} from "@english.now/api/services/learner";
import {
	AudioWaveform,
	BookOpen,
	Briefcase,
	Clapperboard,
	Cpu,
	Dumbbell,
	Gamepad2,
	GraduationCap,
	type LucideIcon,
	MessageCircle,
	Music,
	Palette,
	Plane,
	Sparkles,
	Target,
	Users,
	UtensilsCrossed,
} from "lucide-react";
import type { TutorId } from "@/components/tutor/tutor-picker";

/** Stands for "prefer not to say". It is never sent to the server. */
export const SKIPPED = "skip";

export type OnboardingData = {
	gender: LearnerGender | typeof SKIPPED | "";
	age: LearnerAge | typeof SKIPPED | "";
	nativeLanguage: string;
	level: string;
	goal: string;
	time: string;
	focus: string[];
	interests: string[];
	/** Empty until the learner changes the suggested tutor. */
	tutor: TutorId | "";
};

export const defaultOnboardingData: OnboardingData = {
	gender: "",
	age: "",
	nativeLanguage: "",
	level: "",
	goal: "",
	time: "",
	focus: [],
	interests: [],
	tutor: "",
};

/**
 * The order of the flow. An "instant" question moves on as soon as an option
 * is picked, a "confirm" question waits for Continue, and a "story" is a value
 * screen (an interstitial) that builds on the answers before it.
 */
export const STEPS = [
	{ id: "welcome", kind: "stage" },
	{ id: "gender", kind: "instant" },
	{ id: "age", kind: "instant" },
	{ id: "native-language", kind: "instant" },
	{ id: "goal", kind: "instant" },
	{ id: "talk", kind: "story" },
	{ id: "level", kind: "instant" },
	{ id: "interests", kind: "confirm" },
	{ id: "time", kind: "instant" },
	{ id: "day", kind: "story" },
	{ id: "focus", kind: "confirm" },
	{ id: "growth", kind: "story" },
	{ id: "tutor", kind: "confirm" },
	{ id: "plan", kind: "stage" },
	{ id: "paywall", kind: "stage" },
] as const;

export type OnboardingStepId = (typeof STEPS)[number]["id"];

/** Whether the learner has answered a step. Steps without a question always pass. */
export function isAnswered(stepId: OnboardingStepId, data: OnboardingData) {
	switch (stepId) {
		case "native-language":
			return Boolean(data.nativeLanguage);
		case "gender":
		case "age":
		case "level":
		case "goal":
		case "time":
			return Boolean(data[stepId]);
		case "focus":
		case "interests":
			return data[stepId].length > 0;
		default:
			return true;
	}
}

/**
 * Faces for the two questions about the learner. They share the tutors' style
 * but not their looks, so nobody picks a face that turns up later as a tutor.
 */
const PORTRAIT_AGES = {
	"18-24": "18",
	"25-34": "25",
	"35-44": "35",
	"45-plus": "45",
} as const;

export const AGE_LABELS: Record<Exclude<LearnerAge, "under-18">, string> = {
	"18-24": "18–24",
	"25-34": "25–34",
	"35-44": "35–44",
	"45-plus": "45+",
};

export function getGenderPortrait(gender: LearnerGender) {
	if (gender === "other") return undefined;
	return gender === "female" ? "woman-25" : "man-25";
}

/** Matches the gender picked before. Without one, the ages take turns. */
export function getAgePortrait(
	age: LearnerAge,
	gender: OnboardingData["gender"],
) {
	if (age === "under-18") return undefined;
	const mixed = age === "18-24" || age === "45-plus" ? "man" : "woman";
	const person =
		gender === "female" ? "woman" : gender === "male" ? "man" : mixed;
	return `${person}-${PORTRAIT_AGES[age]}`;
}

export type NativeLanguageOption = {
	id: string;
	name: string;
	nativeName: string;
	flag: string;
};

export const LANGUAGES: readonly NativeLanguageOption[] = [
	{
		id: "uk",
		name: "Ukrainian",
		nativeName: "Українська",
		flag: "🇺🇦",
	},
	{
		id: "es",
		name: "Spanish",
		nativeName: "Español",
		flag: "🇪🇸",
	},
	{
		id: "fr",
		name: "French",
		nativeName: "Français",
		flag: "🇫🇷",
	},
	{
		id: "de",
		name: "German",
		nativeName: "Deutsch",
		flag: "🇩🇪",
	},
	{
		id: "pt",
		name: "Portuguese",
		nativeName: "Português",
		flag: "🇵🇹",
	},
	{
		id: "it",
		name: "Italian",
		nativeName: "Italiano",
		flag: "🇮🇹",
	},
	{
		id: "pl",
		name: "Polish",
		nativeName: "Polski",
		flag: "🇵🇱",
	},
	{
		id: "ja",
		name: "Japanese",
		nativeName: "日本語",
		flag: "🇯🇵",
	},
	{
		id: "ko",
		name: "Korean",
		nativeName: "한국어",
		flag: "🇰🇷",
	},
	{
		id: "zh",
		name: "Chinese",
		nativeName: "中文",
		flag: "🇨🇳",
	},
	{
		id: "ar",
		name: "Arabic",
		nativeName: "العربية",
		flag: "🇸🇦",
	},
	{
		id: "hi",
		name: "Hindi",
		nativeName: "हिन्दी",
		flag: "🇮🇳",
	},
	{
		id: "tr",
		name: "Turkish",
		nativeName: "Türkçe",
		flag: "🇹🇷",
	},
	{
		id: "en",
		name: "English",
		nativeName: "English",
		flag: "🇬🇧",
	},
] as const;

export type LevelOption = {
	id: string;
	cefr: "A1" | "A2" | "B1" | "B2" | "C1";
	bars: number;
};

export const LEVELS: readonly LevelOption[] = [
	{
		id: "beginner",
		cefr: "A1",
		bars: 1,
	},
	{
		id: "elementary",
		cefr: "A2",
		bars: 2,
	},
	{
		id: "intermediate",
		cefr: "B1",
		bars: 3,
	},
	{
		id: "upper-intermediate",
		cefr: "B2",
		bars: 4,
	},
	{
		id: "advanced",
		cefr: "C1",
		bars: 5,
	},
] as const;

export type GoalOption = {
	id: string;
	icon: LucideIcon;
	tintClass: string;
	iconClass: string;
	/** The tutor suggested for this goal. */
	tutorId: TutorId;
	/** One exchange with that tutor, with a slip the learner might make. */
	exchange: {
		opening: string;
		before: string;
		slip: string;
		fix: string;
		after: string;
	};
};

export const GOALS: readonly GoalOption[] = [
	{
		id: "career",
		icon: Briefcase,
		tintClass: "bg-[#E8F2FF]",
		iconClass: "text-[#0062CC]",
		tutorId: "leo",
		exchange: {
			opening: "How long have you been on this project?",
			before: "I ",
			slip: "work",
			fix: "have been working",
			after: " on it since March.",
		},
	},
	{
		id: "travel",
		icon: Plane,
		tintClass: "bg-[#E2F7EE]",
		iconClass: "text-emerald-700",
		tutorId: "maya",
		exchange: {
			opening: "You look a little lost. Can I help?",
			before: "Could you tell me where ",
			slip: "is the station",
			fix: "the station is",
			after: "?",
		},
	},
	{
		id: "education",
		icon: GraduationCap,
		tintClass: "bg-[#EFE8FF]",
		iconClass: "text-indigo-700",
		tutorId: "priya",
		exchange: {
			opening: "What did you think of the lecture?",
			before: "I ",
			slip: "am agree",
			fix: "agree",
			after: " with the main idea.",
		},
	},
	{
		id: "social",
		icon: Users,
		tintClass: "bg-[#FFEBD9]",
		iconClass: "text-orange-700",
		tutorId: "jack",
		exchange: {
			opening: "What did you get up to at the weekend?",
			before: "I ",
			slip: "have been hiking",
			fix: "went hiking",
			after: " with friends on Saturday.",
		},
	},
	{
		id: "personal",
		icon: Target,
		tintClass: "bg-[#FFF3D1]",
		iconClass: "text-amber-700",
		tutorId: "emma",
		exchange: {
			opening: "Tell me something new about you!",
			before: "Three weeks ago I ",
			slip: "start",
			fix: "started",
			after: " learning guitar.",
		},
	},
	{
		id: "content",
		icon: Sparkles,
		tintClass: "bg-[#FCE7F3]",
		iconClass: "text-rose-700",
		tutorId: "chloe",
		exchange: {
			opening: "Seen anything good lately?",
			before: "A film, but the ending was so ",
			slip: "bored",
			fix: "boring",
			after: ".",
		},
	},
] as const;

export function getGoal(id: string) {
	return GOALS.find((goal) => goal.id === id) ?? GOALS[4];
}

/** The chosen tutor, or the one suggested for the goal. */
export function getTutorId(data: Pick<OnboardingData, "tutor" | "goal">) {
	return data.tutor || getGoal(data.goal).tutorId;
}

export const TIME_OPTIONS = [
	{ id: "5", minutes: 5 },
	{ id: "10", minutes: 10, recommended: true },
	{ id: "15", minutes: 15 },
	{ id: "20", minutes: 20 },
] as const satisfies readonly {
	id: string;
	minutes: number;
	recommended?: boolean;
}[];

export function getMinutes(time: string) {
	return TIME_OPTIONS.find((option) => option.id === time)?.minutes ?? 10;
}

export type FocusAreaOption = {
	id: string;
	icon: LucideIcon;
	/** Matches SKILL_TINT from dashboard/home/shared.tsx */
	tintClass: string;
	iconClass: string;
	/** Line color in the practice forecast. Tested for color blindness in this order. */
	lineColor: string;
};

export const FOCUS_AREAS: readonly FocusAreaOption[] = [
	{
		id: "speaking",
		icon: MessageCircle,
		tintClass: "bg-[#C5E0FF]",
		iconClass: "text-[#0F3D75]",
		lineColor: "#1D92FB",
	},
	{
		id: "vocabulary",
		icon: BookOpen,
		tintClass: "bg-[#FFE3A3]",
		iconClass: "text-[#6E4905]",
		lineColor: "#D99A00",
	},
	{
		id: "grammar",
		icon: GraduationCap,
		tintClass: "bg-[#E3D4FF]",
		iconClass: "text-[#462683]",
		lineColor: "#8B5CF6",
	},
	{
		id: "pronunciation",
		icon: AudioWaveform,
		tintClass: "bg-[#FFD0B5]",
		iconClass: "text-[#7A3010]",
		lineColor: "#E8743B",
	},
] as const;

export type InterestOption = {
	id: string;
	icon: LucideIcon;
};

export const INTERESTS: readonly InterestOption[] = [
	{ id: "technology", icon: Cpu },
	{ id: "travel", icon: Plane },
	{ id: "music", icon: Music },
	{ id: "movies", icon: Clapperboard },
	{ id: "food", icon: UtensilsCrossed },
	{ id: "fitness", icon: Dumbbell },
	{ id: "business", icon: Briefcase },
	{ id: "art", icon: Palette },
	{ id: "gaming", icon: Gamepad2 },
	{ id: "books", icon: BookOpen },
] as const;

const STORAGE_KEY = "onboarding-progress";

export function loadSavedProgress(): {
	data: OnboardingData;
	step: OnboardingStepId;
} | null {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (!saved) return null;
		const parsed = JSON.parse(saved) as {
			data?: Partial<Record<keyof OnboardingData, unknown>>;
			step?: unknown;
		};
		const text = (key: keyof OnboardingData) => {
			const value = parsed.data?.[key];
			return typeof value === "string" ? value : "";
		};
		const list = (key: keyof OnboardingData) => {
			const value = parsed.data?.[key];
			return Array.isArray(value)
				? value.filter((item): item is string => typeof item === "string")
				: [];
		};
		const pick = <T extends string>(
			key: keyof OnboardingData,
			allowed: readonly T[],
		) => allowed.find((item) => item === text(key)) ?? "";
		const data: OnboardingData = {
			gender: pick("gender", [...LEARNER_GENDERS, SKIPPED]),
			age: pick("age", [...LEARNER_AGES, SKIPPED]),
			nativeLanguage: text("nativeLanguage"),
			level: text("level"),
			goal: text("goal"),
			time: text("time"),
			focus: list("focus"),
			interests: list("interests"),
			tutor: CALL_TUTORS.find(({ id }) => id === text("tutor"))?.id ?? "",
		};
		// Older progress holds an index into a different set of steps. Keep the
		// answers, and never resume past a question that has none.
		const reached = STEPS.findIndex((step) => step.id === parsed.step);
		const last = reached === -1 && data.nativeLanguage ? "plan" : "welcome";
		const step = STEPS[reached]?.id ?? last;
		const missing = STEPS.slice(
			0,
			STEPS.findIndex(({ id }) => id === step),
		).find(({ id }) => !isAnswered(id, data));
		return { data, step: missing?.id ?? step };
	} catch {
		return null;
	}
}

export function saveProgress(data: OnboardingData, step: OnboardingStepId) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, step }));
	} catch {
		// Ignore storage quota or private-mode errors
	}
}

export function clearSavedProgress() {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		// Ignore storage errors
	}
}

export const ELEVATED_CARD_SHADOW =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05)]";

export const OPTION_CARD_SHADOW =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.07),0_1px_2px_rgba(23,32,51,0.04)]";
