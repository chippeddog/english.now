import {
	ArrowLeftRight,
	AudioLines,
	Blocks,
	BookOpen,
	Briefcase,
	ChevronRight,
	Coffee,
	Ear,
	type LucideIcon,
	MessageCircleQuestion,
	Mic,
	Shell,
	SpellCheck,
	WandSparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { GrammarPickerDialog } from "@/components/practice/grammar/grammar-picker-dialog";
import { cn } from "@/lib/utils";
import { RULE, SKILL_TINT } from "./shared";

type SkillTintKey = keyof typeof SKILL_TINT;

type HubItem = {
	id: string;
	title: string;
	hint: string;
	previewNote: string;
	icon: LucideIcon;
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
				icon: WandSparkles,
				tint: "grammar",
			},
			{
				id: "workplace",
				title: "Workplace",
				hint: "Meetings and interviews",
				previewNote:
					"Practice stand-ups, client updates, and polite pushback at work.",
				icon: Briefcase,
				tint: "conversation",
			},
			{
				id: "slang-drop",
				title: "Slang drop",
				hint: "Everyday spoken phrases",
				previewNote:
					"Pick up natural idioms and casual reactions people actually say.",
				icon: MessageCircleQuestion,
				tint: "vocabulary",
			},
			{
				id: "daily-roleplay",
				title: "Daily roleplay",
				hint: "Café, travel, and errands",
				previewNote:
					"Short 3-minute real-world scenes for ordering, check-ins, and small talk.",
				icon: Coffee,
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
				icon: BookOpen,
				tint: "grammar",
				action: "grammar-dialog",
			},
			{
				id: "fix-sentence",
				title: "Fix the sentence",
				hint: "Spot and correct slips",
				previewNote:
					"Fast 60-second sprint to catch subtle verb, article, and preposition slips.",
				icon: SpellCheck,
				tint: "conversation",
			},
			{
				id: "tense-switch",
				title: "Tense switch",
				hint: "Past, present, and future",
				previewNote:
					"Say the same idea across tenses until switching feels automatic.",
				icon: ArrowLeftRight,
				tint: "vocabulary",
			},
			{
				id: "sentence-builder",
				title: "Sentence builder",
				hint: "Word order and clauses",
				previewNote:
					"Turn prompts and connectors into smooth, natural spoken sentences.",
				icon: Blocks,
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
				icon: AudioLines,
				tint: "pronunciation",
			},
			{
				id: "speak-score",
				title: "Speak & score",
				hint: "Repeat native phrases",
				previewNote:
					"Listen to a natural phrase, shadow it aloud, and check your rhythm score.",
				icon: Mic,
				tint: "conversation",
			},
			{
				id: "tongue-twisters",
				title: "Tongue twisters",
				hint: "Tricky th, r, and l drills",
				previewNote:
					"Short speed and articulation workouts for English sounds that trip you up.",
				icon: Shell,
				tint: "grammar",
			},
			{
				id: "minimal-pairs",
				title: "Minimal pairs",
				hint: "Ship vs sheep, bit vs beat",
				previewNote:
					"Train your ear and mouth on close vowel and consonant contrasts.",
				icon: Ear,
				tint: "review",
			},
		],
	},
];

function ModeTile({
	item,
	onSelect,
}: {
	item: HubItem;
	onSelect: (item: HubItem) => void;
}) {
	const Icon = item.icon;

	return (
		<button
			type="button"
			onClick={() => onSelect(item)}
			className={cn(
				"group flex min-h-[60px] w-full cursor-pointer items-center gap-2.5 rounded-2xl border bg-white p-3 text-left shadow-[0_1px_2px_rgba(23,32,51,0.04)] outline-none transition-[border-color,background-color,transform] duration-150 hover:border-[rgba(23,32,51,0.14)] hover:bg-[#FAFBFD] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[3px] active:scale-[0.985] sm:min-h-[64px] sm:gap-3 sm:px-3.5 sm:py-3",
				RULE,
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#172033] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-[rgba(23,32,51,0.06)] ring-inset",
					SKILL_TINT[item.tint],
				)}
			>
				<Icon className="size-4" />
			</span>

			<span className="min-w-0 flex-1">
				<span className="block font-semibold text-[#172033] text-[13px] leading-snug sm:truncate sm:text-sm">
					{item.title}
				</span>
				<span className="mt-0.5 hidden truncate text-[#5B6478] text-xs leading-snug sm:block">
					{item.hint}
				</span>
			</span>

			<ChevronRight
				aria-hidden="true"
				strokeWidth={2}
				className="hidden size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:block rtl:rotate-180"
			/>
		</button>
	);
}

export default function PracticeHub() {
	const [grammarDialogOpen, setGrammarDialogOpen] = useState(false);

	const handleSelect = (item: HubItem) => {
		if (item.action === "grammar-dialog") {
			setGrammarDialogOpen(true);
			return;
		}
		toast(item.title, { description: item.previewNote });
	};

	return (
		<>
			<GrammarPickerDialog
				open={grammarDialogOpen}
				setOpen={setGrammarDialogOpen}
			/>

			<div className="flex flex-col gap-6">
				{PRACTICE_SECTIONS.map((section) => (
					<section key={section.id} aria-labelledby={`hub-${section.id}`}>
						<h2
							id={`hub-${section.id}`}
							className="mb-2.5 font-semibold text-[#172033] text-[15px] leading-[1.3] tracking-[-0.012em]"
						>
							{section.title}
						</h2>
						<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
							{section.items.map((item) => (
								<ModeTile key={item.id} item={item} onSelect={handleSelect} />
							))}
						</div>
					</section>
				))}
			</div>
		</>
	);
}
