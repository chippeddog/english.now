import { splitHighlightTarget } from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { LoaderIcon, StopIcon, VolumeIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { PlayVocabularyClipInput } from "./use-vocabulary-audio";

export type ClipControls = {
	activeId: string | null;
	loadingId: string | null;
	play: (input: PlayVocabularyClipInput) => void;
};

export function ListenButton({
	audio,
	clip,
	label,
	className,
}: {
	audio: ClipControls;
	clip: PlayVocabularyClipInput;
	label?: string;
	className?: string;
}) {
	const { t } = useTranslation("app");
	const active = audio.activeId === clip.id;
	const loading = audio.loadingId === clip.id;
	const description = active
		? t("vocabulary.detail.stopAudio")
		: (label ?? t("vocabulary.detail.listen", { text: clip.text }));
	return (
		<button
			type="button"
			onClick={() => audio.play(clip)}
			title={description}
			aria-label={description}
			aria-pressed={active}
			className={cn(
				"inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#EEF7FF] text-[#0062CC] outline-none transition-colors hover:bg-[#DEEEFF] focus-visible:ring-2 focus-visible:ring-[#0062CC] focus-visible:ring-offset-2",
				className,
				active && "bg-[#0062CC] text-white hover:bg-[#0056B3] hover:text-white",
			)}
		>
			{loading ? (
				<LoaderIcon className="size-4 motion-safe:animate-spin" />
			) : active ? (
				<StopIcon variant="filled" className="size-3.5" />
			) : (
				<VolumeIcon className="size-[18px]" />
			)}
		</button>
	);
}

export function CardExample({
	text,
	headword,
	audio,
	id,
}: {
	text: string;
	headword: string;
	audio: ClipControls;
	id: string;
}) {
	const { t } = useTranslation("app");
	return (
		<div
			className="flex w-full items-center gap-2 rounded-2xl bg-[#F5F7FA] py-3 ps-4 pe-2 text-start"
			dir="ltr"
		>
			<p
				className="min-w-0 flex-1 text-[#172033] text-[15px] leading-relaxed [overflow-wrap:anywhere]"
				lang="en"
			>
				{splitHighlightTarget(text, headword).map((part, i) =>
					part.highlight ? (
						<strong
							className="font-semibold text-[#0062CC]"
							key={`${i}-${part.text}`}
						>
							{part.text}
						</strong>
					) : (
						part.text
					),
				)}
			</p>
			<ListenButton
				audio={audio}
				clip={{ id: `example-${id}`, text }}
				label={t("vocabulary.detail.listenExample")}
				className="bg-transparent text-[#5B6478] hover:bg-white hover:text-[#0062CC]"
			/>
		</div>
	);
}
