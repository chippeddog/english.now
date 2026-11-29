import { Text, View } from "react-native";

const MASTERY_STYLE: Record<
	string,
	{ label: string; bg: string; text: string }
> = {
	new: { label: "New", bg: "bg-subtle", text: "text-ink-muted" },
	learning: {
		label: "Learning",
		bg: "bg-[#FFF4D6] dark:bg-amber-500/15",
		text: "text-[#92400E] dark:text-amber-300",
	},
	reviewing: { label: "Reviewing", bg: "bg-accent-soft", text: "text-accent" },
	mastered: {
		label: "Mastered",
		bg: "bg-[#ECFDF5] dark:bg-emerald-500/15",
		text: "text-[#047857] dark:text-emerald-300",
	},
};

export function MasteryPill({ mastery }: { mastery: string }) {
	const style = MASTERY_STYLE[mastery] ?? {
		label: mastery,
		bg: "bg-subtle",
		text: "text-ink-muted",
	};

	return (
		<View className={`rounded-md px-2 py-0.5 ${style.bg}`}>
			<Text className={`font-medium text-xs ${style.text}`}>{style.label}</Text>
		</View>
	);
}
