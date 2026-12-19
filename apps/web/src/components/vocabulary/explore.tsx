import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AddVocabKind } from "./add-vocabulary-dialog";
import type { VocabItem } from "./types";

const topics = [
	{
		id: "everyday",
		word: [
			"curious",
			"reliable",
			"hesitate",
			"though",
			"grateful",
			"eventually",
		],
		phrase: [
			"figure out",
			"get the hang of",
			"make up your mind",
			"run out of",
			"catch up",
			"take your time",
		],
	},
	{
		id: "work",
		word: [
			"deadline",
			"feedback",
			"prioritize",
			"schedule",
			"colleague",
			"clarify",
		],
		phrase: [
			"follow up",
			"on the same page",
			"bring up",
			"keep me posted",
			"get back to",
			"look into",
		],
	},
	{
		id: "travel",
		word: [
			"luggage",
			"departure",
			"nearby",
			"reservation",
			"itinerary",
			"delayed",
		],
		phrase: [
			"check in",
			"get around",
			"on the way",
			"pick up",
			"get off",
			"round trip",
		],
	},
] as const;

export default function Explore({
	kind,
	items,
	onPick,
}: {
	kind: AddVocabKind;
	items: VocabItem[];
	onPick: (value: string) => void;
}) {
	const { t } = useTranslation("app");
	const [topic, setTopic] = useState<(typeof topics)[number]>(topics[0]);
	const saved = new Set(
		items
			.filter((item) => item.kind === kind)
			.map((item) => item.primaryText.toLowerCase()),
	);
	const suggestions = topic[kind].filter((text) => !saved.has(text));
	return (
		<div className="space-y-2">
			<p className="text-[#5B6478] text-sm">
				{t("vocabulary.add.suggestions")}
			</p>
			<div className="flex flex-wrap gap-1">
				{topics.map((option) => (
					<button
						type="button"
						key={option.id}
						onClick={() => setTopic(option)}
						aria-pressed={option === topic}
						className={cn(
							"min-h-10 cursor-pointer rounded-lg px-2.5 font-medium text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#0062CC]",
							option === topic
								? "bg-[#EEF7FF] text-[#0062CC]"
								: "text-[#5B6478] hover:bg-[#F5F7FA]",
						)}
					>
						{t(`vocabulary.add.${option.id}`)}
					</button>
				))}
			</div>
			<div className="flex flex-wrap gap-1.5" lang="en" dir="ltr">
				{suggestions.map((text) => (
					<button
						key={text}
						type="button"
						onClick={() => onPick(text)}
						className="min-h-10 cursor-pointer rounded-xl border border-[rgba(23,32,51,0.14)] bg-white px-3 text-[#172033] text-sm outline-none hover:bg-[#F5F7FA] focus-visible:ring-2 focus-visible:ring-[#0062CC]"
					>
						{text}
					</button>
				))}
			</div>
			{!suggestions.length ? (
				<p className="text-[#5B6478] text-sm">{t("vocabulary.add.allSaved")}</p>
			) : null}
		</div>
	);
}
