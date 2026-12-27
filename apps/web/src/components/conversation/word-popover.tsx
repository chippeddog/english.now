import { useTranslation } from "@english.now/i18n";
import {
	BookPlusIcon,
	LoaderIcon,
	MessagePlusIcon,
} from "@/components/ui/icons";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { useConversationVocabulary } from "@/hooks/use-conversation-vocabulary";

// Keep the menu aligned with the word, but clear of the whole reply. For a
// very tall reply, leave enough room to use the menu beside the chosen line.
function wordAnchor(anchor: HTMLButtonElement) {
	const message = anchor.closest("[data-vocabulary-message]");
	return {
		contextElement: anchor,
		getBoundingClientRect() {
			const word = anchor.getBoundingClientRect();
			const bounds = message?.getBoundingClientRect();
			if (!bounds || bounds.height > window.innerHeight / 2) return word;
			return new DOMRect(word.x, bounds.y, word.width, bounds.height);
		},
	};
}

export function WordPopover({
	sessionId,
	anchor,
	word,
	sentence,
	onClose,
}: {
	sessionId: string;
	anchor: HTMLButtonElement;
	word: string;
	sentence: string;
	onClose: () => void;
}) {
	const { t } = useTranslation("app");
	const { addVocabulary, isPending, pendingText } =
		useConversationVocabulary(sessionId);
	function returnToWord() {
		onClose();
		anchor.focus({ preventScroll: true });
	}
	const options = [
		{ label: t("tutor.saveWord"), text: word, icon: BookPlusIcon },
	];
	if (sentence !== word) {
		options.push({
			label: t("tutor.saveSentence"),
			text: sentence,
			icon: MessagePlusIcon,
		});
	}
	return (
		<Popover open onOpenChange={(open) => !open && onClose()}>
			<PopoverAnchor virtualRef={{ current: wordAnchor(anchor) }} />
			<PopoverContent
				onEscapeKeyDown={returnToWord}
				onInteractOutside={(event) => {
					if (event.target === anchor) event.preventDefault();
				}}
				aria-label={t("vocabulary.add.title")}
				side="top"
				sideOffset={8}
				hideWhenDetached
				collisionPadding={12}
				className="max-h-(--radix-popover-content-available-height) w-76 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl border-rule bg-white p-1.5 text-ink shadow-[0_6px_24px_rgb(23_32_51/0.12)] motion-reduce:animate-none!"
			>
				{options.map(({ label, text, icon: Icon }) => {
					const tooLong = text.length > 300;
					return (
						<button
							key={text}
							type="button"
							aria-busy={pendingText === text}
							className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-2.5 text-start outline-none hover:bg-ice focus-visible:bg-ice focus-visible:ring-2 focus-visible:ring-cobalt disabled:cursor-default disabled:hover:bg-transparent"
							disabled={isPending || tooLong}
							onClick={() =>
								addVocabulary({ text }, { onSuccess: returnToWord })
							}
						>
							{pendingText === text ? (
								<LoaderIcon className="mt-0.5 size-4 text-cobalt motion-safe:animate-spin" />
							) : (
								<Icon
									className={
										tooLong
											? "mt-0.5 size-4 text-slate-ink"
											: "mt-0.5 size-4 text-cobalt"
									}
								/>
							)}
							<span className="min-w-0">
								<span className="block font-semibold text-sm">{label}</span>
								{tooLong ? (
									<span className="mt-0.5 block text-slate-ink text-xs">
										{t("tutor.vocabularyLimit")}
									</span>
								) : (
									<span
										lang="en"
										dir="ltr"
										className="wrap-anywhere mt-0.5 block text-[13px] text-slate-ink leading-5"
									>
										{text}
									</span>
								)}
							</span>
						</button>
					);
				})}
			</PopoverContent>
		</Popover>
	);
}
