import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import {
	BookmarkCheckIcon,
	BookmarkIcon,
	LoaderIcon,
} from "@/components/ui/icons";
import { useConversationVocabulary } from "@/hooks/use-conversation-vocabulary";
import type { ReviewProblem } from "@/types/conversation-review";
import { Listen } from "../report-audio";

export function SavePhrase({
	sessionId,
	text,
}: {
	sessionId: string;
	text: string;
}) {
	const { t } = useTranslation("app");
	const { addVocabulary, isPending } = useConversationVocabulary(sessionId);
	const [saved, setSaved] = useState<string>();
	if (!text.trim() || text.length > 300) return null;
	return (
		<button
			type="button"
			disabled={isPending || saved === text}
			title={text}
			className="inline-flex min-h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-2 font-medium text-[#0062CC] text-sm hover:bg-[#EEF7FF] disabled:cursor-default"
			onClick={() =>
				addVocabulary(
					{ text, mode: /\s/.test(text.trim()) ? "phrase" : "word" },
					{ onSuccess: () => setSaved(text) },
				)
			}
		>
			{isPending ? (
				<LoaderIcon className="size-4 shrink-0 motion-safe:animate-spin" />
			) : saved === text ? (
				<BookmarkCheckIcon className="size-4 shrink-0" />
			) : (
				<BookmarkIcon className="size-4 shrink-0" />
			)}
			{saved === text ? t("report.queued") : t("report.save")}
		</button>
	);
}

export function VocabularyIssueCard({
	problem,
	phrase,
	onChange,
}: {
	problem: ReviewProblem;
	phrase: string;
	onChange: (phrase: string) => void;
}) {
	const { t } = useTranslation("app");
	const options = [
		...new Set([problem.suggestedText, ...(problem.alternatives ?? [])]),
	].filter(Boolean);
	return (
		<div lang="en" dir="ltr" className="space-y-3 leading-relaxed">
			{problem.sourceText !== problem.suggestedText && (
				<div>
					<p className="mb-0.5 font-medium text-[#5B6478] text-xs">
						{t("report.youSaid")}
					</p>
					<p className="text-[16px] sm:text-[17px]">{problem.sourceText}</p>
				</div>
			)}
			<div className="flex items-center gap-3">
				<Listen
					id={problem.id + phrase}
					text={phrase}
					label={t("report.listenRephrase")}
				/>
				<div>
					{problem.sourceText !== problem.suggestedText && (
						<p className="mb-0.5 font-medium text-[#0062CC] text-xs">
							{t("report.native")}
						</p>
					)}
					<p className="font-semibold text-[#0062CC] text-[17px] sm:text-lg">
						{phrase}
					</p>
				</div>
			</div>
			{options.length > 1 && (
				<div className="flex flex-wrap gap-2">
					{options.map((option) => (
						<button
							type="button"
							key={option}
							aria-pressed={option === phrase}
							onClick={() => onChange(option)}
							className="min-h-10 cursor-pointer rounded-xl bg-[#F5F7FA] px-3 py-2 text-start text-sm aria-pressed:bg-[#EEF7FF] aria-pressed:text-[#0062CC]"
						>
							{option}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
