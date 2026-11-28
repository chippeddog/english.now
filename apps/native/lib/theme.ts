import { useColorScheme } from "nativewind";
import { Platform, type ViewStyle } from "react-native";

export type ColorSchemeName = "light" | "dark";

// Must match the channel values in global.css.
export const PALETTE = {
	light: {
		canvas: "#F5F7FA",
		surface: "#FFFFFF",
		subtle: "#F5F7FA",
		ink: "#172033",
		inkMuted: "#5B6478",
		inkFaint: "#8A93A6",
		line: "rgba(23,32,51,0.08)",
		lineStrong: "rgba(23,32,51,0.14)",
		accent: "#2458D3",
		destructive: "#DC2626",
		success: "#16A34A",
		lime: "#4D7C0F",
	},
	dark: {
		canvas: "#0F1522",
		surface: "#1A2130",
		subtle: "#242C3D",
		ink: "#F1F4F9",
		inkMuted: "#9CA5B8",
		inkFaint: "#6B7488",
		line: "rgba(241,244,249,0.08)",
		lineStrong: "rgba(241,244,249,0.14)",
		accent: "#7AA2FF",
		destructive: "#F87171",
		success: "#4ADE80",
		lime: "#A3E635",
	},
} as const;

export type ThemeColors = { [K in keyof typeof PALETTE.light]: string };

export function useThemeColors(): ThemeColors {
	const { colorScheme } = useColorScheme();
	return PALETTE[colorScheme === "dark" ? "dark" : "light"];
}

// Fixed brand colors that stay the same in light and dark mode.
export const COLORS = {
	ink: "#172033",
	blue: "#3479D7",
	blueBright: "#007AFF",
	flame: "#F97316",
} as const;

export const SKILL_TINT = {
	conversation: "#C5E0FF",
	pronunciation: "#FFD0B5",
	vocabulary: "#FFE3A3",
	grammar: "#E3D4FF",
	review: "#C8F5C4",
} as const;

type BadgeColors = { bg: string; text: string };

export const CEFR_BADGE: Record<
	ColorSchemeName,
	Record<string, BadgeColors>
> = {
	light: {
		A1: { bg: "#ECFDF5", text: "#047857" },
		A2: { bg: "#F0FDFA", text: "#0F766E" },
		B1: { bg: "#EFF6FF", text: "#1D4ED8" },
		B2: { bg: "#EEF2FF", text: "#4338CA" },
		C1: { bg: "#FAF5FF", text: "#7E22CE" },
		C2: { bg: "#FFF1F2", text: "#BE123C" },
	},
	dark: {
		A1: { bg: "rgba(52,211,153,0.15)", text: "#6EE7B7" },
		A2: { bg: "rgba(45,212,191,0.15)", text: "#5EEAD4" },
		B1: { bg: "rgba(96,165,250,0.15)", text: "#93C5FD" },
		B2: { bg: "rgba(129,140,248,0.15)", text: "#A5B4FC" },
		C1: { bg: "rgba(192,132,252,0.15)", text: "#D8B4FE" },
		C2: { bg: "rgba(251,113,133,0.15)", text: "#FDA4AF" },
	},
};

export const SERIF_FONT = Platform.select({
	ios: "Georgia",
	android: "serif",
	default: "Georgia, 'Times New Roman', serif",
});

export const panelShadow: ViewStyle = {
	shadowColor: "#172033",
	shadowOffset: { width: 0, height: 1 },
	shadowOpacity: 0.05,
	shadowRadius: 3,
	elevation: 1,
};

export const liftedShadow: ViewStyle = {
	shadowColor: "#172033",
	shadowOffset: { width: 0, height: 12 },
	shadowOpacity: 0.08,
	shadowRadius: 20,
	elevation: 4,
};
