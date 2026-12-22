import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { COLORS, panelShadow, SKILL_TINT } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { GrammarTopicsSheet } from "./grammar-topics-sheet";

type IconName = ComponentProps<typeof Ionicons>["name"];
type SkillTintKey = keyof typeof SKILL_TINT;

type HubItem = {
	id: string;
	title: string;
	hint: string;
	previewNote: string;
	icon: IconName;
	tint: SkillTintKey;
	action?: "grammar-dialog";
};

type HubSection = {
	id: string;
	title: string;
	items: readonly HubItem[];
};

const PRACTICE_SECTIONS: readonly HubSection[] = [
	{
		id: "practice",
		title: "Practice",
		items: [
			{
				id: "custom-prompt",
				title: "Custom prompt",
				hint: "Build any scenario",
				previewNote:
					"Describe any situation and jump straight into a roleplay with a tutor.",
				icon: "sparkles-outline",
				tint: "grammar",
			},
			{
				id: "workplace",
				title: "Workplace",
				hint: "Meetings and interviews",
				previewNote:
					"Practice stand-ups, client updates, and polite pushback at work.",
				icon: "briefcase-outline",
				tint: "conversation",
			},
			{
				id: "slang-drop",
				title: "Slang drop",
				hint: "Everyday spoken phrases",
				previewNote:
					"Pick up natural idioms and casual reactions people actually say.",
				icon: "chatbubble-ellipses-outline",
				tint: "vocabulary",
			},
			{
				id: "daily-roleplay",
				title: "Daily roleplay",
				hint: "Café, travel, and errands",
				previewNote:
					"Short 3-minute real-world scenes for ordering, check-ins, and small talk.",
				icon: "cafe-outline",
				tint: "review",
			},
		],
	},
	{
		id: "grammar",
		title: "Grammar",
		items: [
			{
				id: "grammar-topics",
				title: "Grammar topics",
				hint: "Browse A1–C2 drills",
				previewNote:
					"Structured rules and guided drills matched to your level.",
				icon: "book-outline",
				tint: "grammar",
				action: "grammar-dialog",
			},
			{
				id: "fix-sentence",
				title: "Fix the sentence",
				hint: "Spot and correct slips",
				previewNote:
					"Fast 60-second sprint to catch subtle verb, article, and preposition slips.",
				icon: "checkmark-done-outline",
				tint: "conversation",
			},
			{
				id: "tense-switch",
				title: "Tense switch",
				hint: "Past, present, and future",
				previewNote:
					"Say the same idea across tenses until switching feels automatic.",
				icon: "swap-horizontal-outline",
				tint: "vocabulary",
			},
			{
				id: "sentence-builder",
				title: "Sentence builder",
				hint: "Word order and clauses",
				previewNote:
					"Turn prompts and connectors into smooth, natural spoken sentences.",
				icon: "grid-outline",
				tint: "review",
			},
		],
	},
	{
		id: "sounds",
		title: "Sounds",
		items: [
			{
				id: "pronunciation",
				title: "Pronunciation",
				hint: "Read aloud and score",
				previewNote:
					"Read a short passage aloud and get word-by-word clarity feedback.",
				icon: "pulse-outline",
				tint: "pronunciation",
			},
			{
				id: "speak-score",
				title: "Speak & score",
				hint: "Repeat native phrases",
				previewNote:
					"Listen to a natural phrase, shadow it aloud, and check your rhythm score.",
				icon: "mic-outline",
				tint: "conversation",
			},
			{
				id: "tongue-twisters",
				title: "Tongue twisters",
				hint: "Tricky th, r, and l drills",
				previewNote:
					"Short speed and articulation workouts for English sounds that trip you up.",
				icon: "sync-outline",
				tint: "grammar",
			},
			{
				id: "minimal-pairs",
				title: "Minimal pairs",
				hint: "Ship vs sheep, bit vs beat",
				previewNote:
					"Train your ear and mouth on close vowel and consonant contrasts.",
				icon: "ear-outline",
				tint: "review",
			},
		],
	},
];

function chunkPairs<T>(items: readonly T[]): T[][] {
	const rows: T[][] = [];
	for (let index = 0; index < items.length; index += 2) {
		rows.push(items.slice(index, index + 2));
	}
	return rows;
}

function ModeTile({
	item,
	onSelect,
}: {
	item: HubItem;
	onSelect: (item: HubItem) => void;
}) {
	return (
		<Pressable
			onPress={() => onSelect(item)}
			accessibilityRole="button"
			accessibilityLabel={item.title}
			accessibilityHint={item.hint}
			className="min-h-[60px] flex-1 flex-row items-center gap-2.5 rounded-2xl border border-line bg-surface p-3 active:bg-subtle"
			style={panelShadow}
		>
			<View
				className="size-9 shrink-0 items-center justify-center rounded-[10px]"
				style={{ backgroundColor: SKILL_TINT[item.tint] }}
			>
				<Ionicons name={item.icon} size={17} color={COLORS.ink} />
			</View>

			<View className="min-w-0 flex-1">
				<Text
					className="font-semibold text-[13px] text-ink leading-[17px]"
					numberOfLines={2}
				>
					{item.title}
				</Text>
			</View>
		</Pressable>
	);
}

export function PracticeHub({
	onOpenWeb,
}: {
	onOpenWeb: (path: string) => void;
}) {
	const [grammarSheetOpen, setGrammarSheetOpen] = useState(false);

	const handleSelect = (item: HubItem) => {
		if (item.action === "grammar-dialog") {
			setGrammarSheetOpen(true);
			return;
		}
		showMessage(item.title, item.previewNote);
	};

	return (
		<>
			<GrammarTopicsSheet
				visible={grammarSheetOpen}
				onClose={() => setGrammarSheetOpen(false)}
				onOpenWeb={onOpenWeb}
			/>

			<View className="gap-6">
				{PRACTICE_SECTIONS.map((section) => (
					<View key={section.id}>
						<Text
							accessibilityRole="header"
							className="mb-2.5 font-semibold text-[15px] text-ink tracking-tight"
						>
							{section.title}
						</Text>
						<View className="gap-2.5">
							{chunkPairs(section.items).map((row) => (
								<View
									key={row.map((item) => item.id).join("-")}
									className="flex-row gap-2.5"
								>
									{row.map((item) => (
										<ModeTile
											key={item.id}
											item={item}
											onSelect={handleSelect}
										/>
									))}
								</View>
							))}
						</View>
					</View>
				))}
			</View>
		</>
	);
}
