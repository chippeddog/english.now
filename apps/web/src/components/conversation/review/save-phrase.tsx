import { useTranslation } from "@english.now/i18n";
import { useState } from "react";
import {
	BookmarkCheckIcon,
	BookmarkIcon,
	LoaderIcon,
} from "@/components/ui/icons";
import { useConversationVocabulary } from "@/hooks/use-conversation-vocabulary";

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
			className="inline-flex min-h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-2 font-medium text-[#0062CC] text-sm outline-none hover:bg-[#EEF7FF] focus-visible:ring-[3px] focus-visible:ring-signal/40 disabled:cursor-default"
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
