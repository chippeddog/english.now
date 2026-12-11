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

export type OnboardingStepId =
	| "welcome"
	| "native-language"
	| "level"
	| "goal"
	| "time"
	| "focus"
	| "interests"
	| "plan"
	| "paywall";

export type OnboardingData = {
	nativeLanguage: string;
	level: string;
	goal: string;
	time: string;
	focus: string[];
	interests: string[];
};

export const defaultOnboardingData: OnboardingData = {
	nativeLanguage: "",
	level: "",
	goal: "",
	time: "",
	focus: [],
	interests: [],
};

export const ALL_STEPS: readonly {
	id: OnboardingStepId;
	isQuestion: boolean;
}[] = [
	{ id: "welcome", isQuestion: false },
	{ id: "native-language", isQuestion: true },
	{ id: "level", isQuestion: true },
	{ id: "goal", isQuestion: true },
	{ id: "time", isQuestion: true },
	{ id: "focus", isQuestion: true },
	{ id: "interests", isQuestion: true },
	{ id: "plan", isQuestion: false },
	{ id: "paywall", isQuestion: false },
] as const;

export const QUESTION_STEP_IDS: readonly OnboardingStepId[] = [
	"native-language",
	"level",
	"goal",
	"time",
	"focus",
	"interests",
] as const;

export type NativeLanguageOption = {
	id: string;
	name: string;
	nativeName: string;
	flag: string;
	/** Sample translation of "pick up" for the live learning preview. */
	sampleTranslation: string;
};

export const LANGUAGES: readonly NativeLanguageOption[] = [
	{
		id: "uk",
		name: "Ukrainian",
		nativeName: "Українська",
		flag: "🇺🇦",
		sampleTranslation: "підхопити / забрати",
	},
	{
		id: "es",
		name: "Spanish",
		nativeName: "Español",
		flag: "🇪🇸",
		sampleTranslation: "recoger / aprender",
	},
	{
		id: "fr",
		name: "French",
		nativeName: "Français",
		flag: "🇫🇷",
		sampleTranslation: "ramasser / apprendre",
	},
	{
		id: "de",
		name: "German",
		nativeName: "Deutsch",
		flag: "🇩🇪",
		sampleTranslation: "abholen / aufschnappen",
	},
	{
		id: "pt",
		name: "Portuguese",
		nativeName: "Português",
		flag: "🇵🇹",
		sampleTranslation: "pegar / aprender",
	},
	{
		id: "it",
		name: "Italian",
		nativeName: "Italiano",
		flag: "🇮🇹",
		sampleTranslation: "prendere / imparare",
	},
	{
		id: "pl",
		name: "Polish",
		nativeName: "Polski",
		flag: "🇵🇱",
		sampleTranslation: "odebrać / podchwycić",
	},
	{
		id: "ja",
		name: "Japanese",
		nativeName: "日本語",
		flag: "🇯🇵",
		sampleTranslation: "拾う・身につける",
	},
	{
		id: "ko",
		name: "Korean",
		nativeName: "한국어",
		flag: "🇰🇷",
		sampleTranslation: "집다 · 익히다",
	},
	{
		id: "zh",
		name: "Chinese",
		nativeName: "中文",
		flag: "🇨🇳",
		sampleTranslation: "学会・顺便去拿",
	},
	{
		id: "ar",
		name: "Arabic",
		nativeName: "العربية",
		flag: "🇸🇦",
		sampleTranslation: "يلتقط / يتعلم بسرعة",
	},
	{
		id: "hi",
		name: "Hindi",
		nativeName: "हिन्दी",
		flag: "🇮🇳",
		sampleTranslation: "सीखना / उठाना",
	},
	{
		id: "tr",
		name: "Turkish",
		nativeName: "Türkçe",
		flag: "🇹🇷",
		sampleTranslation: "almak / kapmak",
	},
	{
		id: "en",
		name: "English",
		nativeName: "English",
		flag: "🇬🇧",
		sampleTranslation: "learn naturally or collect",
	},
] as const;

export type LevelOption = {
	id: string;
	cefr: "A1" | "A2" | "B1" | "B2" | "C1";
	bars: number;
	badgeClass: string;
	unitPreview: string;
};

export const LEVELS: readonly LevelOption[] = [
	{
		id: "beginner",
		cefr: "A1",
		bars: 1,
		badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
		unitPreview: "Everyday Introductions & Essentials",
	},
	{
		id: "elementary",
		cefr: "A2",
		bars: 2,
		badgeClass: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/70",
		unitPreview: "Daily Routines & Ordering Naturally",
	},
	{
		id: "intermediate",
		cefr: "B1",
		bars: 3,
		badgeClass: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
		unitPreview: "Confident Conversations & Opinions",
	},
	{
		id: "upper-intermediate",
		cefr: "B2",
		bars: 4,
		badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70",
		unitPreview: "Nuanced Expression & Fluency Flow",
	},
	{
		id: "advanced",
		cefr: "C1",
		bars: 5,
		badgeClass: "bg-purple-50 text-purple-700 ring-1 ring-purple-200/70",
		unitPreview: "Executive Clarity & Native Idioms",
	},
] as const;

export type GoalOption = {
	id: string;
	icon: LucideIcon;
	tintClass: string;
	iconClass: string;
	tutor: {
		name: string;
		image: string;
		scenario: string;
		prompt: string;
	};
};

export const GOALS: readonly GoalOption[] = [
	{
		id: "career",
		icon: Briefcase,
		tintClass: "bg-[#E8F2FF]",
		iconClass: "text-[#0062CC]",
		tutor: {
			name: "Emma",
			image: "/images/home/tutor-emma.jpg",
			scenario: "Small talk before a client call",
			prompt: "Tell me a bit about the project you're leading this quarter.",
		},
	},
	{
		id: "travel",
		icon: Plane,
		tintClass: "bg-[#E2F7EE]",
		iconClass: "text-emerald-700",
		tutor: {
			name: "Jack",
			image: "/images/home/tutor-jack.jpg",
			scenario: "Ordering & chatting at a café",
			prompt: "Morning! What can I get started for you today?",
		},
	},
	{
		id: "education",
		icon: GraduationCap,
		tintClass: "bg-[#EFE8FF]",
		iconClass: "text-indigo-700",
		tutor: {
			name: "Priya",
			image: "/images/home/tutor-priya.jpg",
			scenario: "Discussing ideas in a seminar",
			prompt: "How would you summarize the main argument in your own words?",
		},
	},
	{
		id: "social",
		icon: Users,
		tintClass: "bg-[#FFEBD9]",
		iconClass: "text-orange-700",
		tutor: {
			name: "Leo",
			image: "/images/home/tutor-leo.jpg",
			scenario: "Catching up with a new friend",
			prompt: "So how long have you been living in this neighborhood?",
		},
	},
	{
		id: "personal",
		icon: Target,
		tintClass: "bg-[#FFF3D1]",
		iconClass: "text-amber-700",
		tutor: {
			name: "Emma",
			image: "/images/home/tutor-emma.jpg",
			scenario: "Everyday fluency check-in",
			prompt: "What's something interesting that happened to you this week?",
		},
	},
	{
		id: "content",
		icon: Sparkles,
		tintClass: "bg-[#FCE7F3]",
		iconClass: "text-rose-700",
		tutor: {
			name: "Jack",
			image: "/images/home/tutor-jack.jpg",
			scenario: "Talking about a film you loved",
			prompt: "What's the last show or movie that really hooked you?",
		},
	},
] as const;

export type TimeOption = {
	id: string;
	minutes: number;
	shortLabel: string;
	pace: string;
	weeklyMinutes: number;
	recommended?: boolean;
};

export const TIME_OPTIONS: readonly TimeOption[] = [
	{
		id: "5",
		minutes: 5,
		shortLabel: "5m",
		pace: "Light",
		weeklyMinutes: 35,
	},
	{
		id: "10",
		minutes: 10,
		shortLabel: "10m",
		pace: "Steady",
		weeklyMinutes: 70,
		recommended: true,
	},
	{
		id: "15",
		minutes: 15,
		shortLabel: "15m",
		pace: "Focused",
		weeklyMinutes: 105,
	},
	{
		id: "20",
		minutes: 20,
		shortLabel: "20m+",
		pace: "Intensive",
		weeklyMinutes: 140,
	},
] as const;

export type FocusAreaOption = {
	id: string;
	icon: LucideIcon;
	/** Matches SKILL_TINT from dashboard/home/shared.tsx */
	tintClass: string;
	iconClass: string;
	pillClass: string;
};

export const FOCUS_AREAS: readonly FocusAreaOption[] = [
	{
		id: "speaking",
		icon: MessageCircle,
		tintClass: "bg-[#C5E0FF]",
		iconClass: "text-[#0F3D75]",
		pillClass: "bg-[#C5E0FF]/20 text-[#9AD0FF] ring-1 ring-[#C5E0FF]/30",
	},
	{
		id: "vocabulary",
		icon: BookOpen,
		tintClass: "bg-[#FFE3A3]",
		iconClass: "text-[#6E4905]",
		pillClass: "bg-[#FFE3A3]/20 text-[#FFE3A3] ring-1 ring-[#FFE3A3]/30",
	},
	{
		id: "grammar",
		icon: GraduationCap,
		tintClass: "bg-[#E3D4FF]",
		iconClass: "text-[#462683]",
		pillClass: "bg-[#E3D4FF]/20 text-[#E3D4FF] ring-1 ring-[#E3D4FF]/30",
	},
	{
		id: "pronunciation",
		icon: AudioWaveform,
		tintClass: "bg-[#FFD0B5]",
		iconClass: "text-[#7A3010]",
		pillClass: "bg-[#FFD0B5]/20 text-[#FFD0B5] ring-1 ring-[#FFD0B5]/30",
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

export function loadSavedProgress(maxStepIndex: number): {
	data: OnboardingData;
	step: number;
} | null {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (!saved) return null;
		const parsed = JSON.parse(saved) as {
			data?: Partial<OnboardingData>;
			step?: number;
		};
		const data: OnboardingData = {
			nativeLanguage:
				typeof parsed.data?.nativeLanguage === "string"
					? parsed.data.nativeLanguage
					: "",
			level: typeof parsed.data?.level === "string" ? parsed.data.level : "",
			goal: typeof parsed.data?.goal === "string" ? parsed.data.goal : "",
			time: typeof parsed.data?.time === "string" ? parsed.data.time : "",
			focus: Array.isArray(parsed.data?.focus)
				? parsed.data.focus.filter((v): v is string => typeof v === "string")
				: [],
			interests: Array.isArray(parsed.data?.interests)
				? parsed.data.interests.filter(
						(v): v is string => typeof v === "string",
					)
				: [],
		};
		const rawStep = typeof parsed.step === "number" ? parsed.step : 0;
		const step = Math.min(Math.max(0, rawStep), maxStepIndex);
		return { data, step };
	} catch {
		return null;
	}
}

export function saveProgress(data: OnboardingData, step: number) {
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

export const NAVY_SURFACE =
	"bg-[radial-gradient(120%_150%_at_100%_0%,#3479D7_0%,#20264F_34%,#181633_64%)]";
