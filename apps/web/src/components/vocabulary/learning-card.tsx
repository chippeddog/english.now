import {
	maskTargetInSentence,
	matchesVocabularyAnswer,
} from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { CheckCircle2, Keyboard, Lightbulb } from "lucide-react";
import type { ElementType } from "react";
import { CefrBadge } from "@/components/dashboard/home/shared";
import { cn } from "@/lib/utils";
import { CardExample, type ClipControls, ListenButton } from "./card-example";
import type { FlashcardItem } from "./types";

const focusText =
	"max-w-full text-balance font-geist-serif font-normal text-[#172033] leading-[1.13] tracking-[-0.03em] [overflow-wrap:anywhere]";
const titleSize = (text: string) =>
	text.length > 58
		? "text-2xl sm:text-[28px]"
		: text.length > 22
			? "text-[28px] sm:text-4xl"
			: "text-[38px] sm:text-5xl";

type CardProps = {
	card: FlashcardItem;
	audio: ClipControls;
};

export function CardLabel({ card }: { card: FlashcardItem }) {
	const { t } = useTranslation("app");
	return (
		<div className="flex min-w-0 items-center gap-2">
			{card.level ? <CefrBadge level={card.level} /> : null}
			<span className="truncate text-[#5B6478]">
				{card.partOfSpeech ||
					(card.type === "word"
						? t("vocabulary.add.typeWord")
						: t("vocabulary.detail.phraseTag"))}
			</span>
		</div>
	);
}

export function getCardClip(card: FlashcardItem) {
	return {
		id: `card-${card.type}-${card.id}`,
		text: card.headword,
		audioUrl: card.audioUrl,
	};
}

function CardPronunciation({ card, audio }: CardProps) {
	return (
		<div
			className="flex max-w-full items-center justify-center gap-2.5"
			dir="ltr"
		>
			{card.ipa ? (
				<span
					lang="en"
					className="min-w-0 text-[#5B6478] text-base [overflow-wrap:anywhere]"
				>
					{card.ipa}
				</span>
			) : null}
			<ListenButton audio={audio} clip={getCardClip(card)} />
		</div>
	);
}

export function CardAnswer({
	card,
	audio,
	answer = "",
	title: Title = "h2",
}: CardProps & {
	answer?: string;
	title?: ElementType;
}) {
	const { t } = useTranslation("app");
	const meaning = card.translation?.trim() || card.definition;
	const correct = matchesVocabularyAnswer(answer, card.headword);
	return (
		<div
			className="flex flex-1 flex-col items-center justify-center gap-4"
			aria-live="polite"
		>
			{answer.trim() ? (
				correct ? (
					<p className="inline-flex items-center gap-1.5 font-medium text-emerald-700 text-sm">
						<CheckCircle2 className="size-4" />
						{t("vocabulary.session.matched")}
					</p>
				) : (
					<p className="max-w-full text-[#5B6478] text-sm [overflow-wrap:anywhere]">
						{t("vocabulary.session.yourAnswer")}{" "}
						<bdi
							lang="en"
							className="font-medium text-[#172033] underline decoration-rose-500 decoration-wavy underline-offset-4"
						>
							{answer.trim()}
						</bdi>
					</p>
				)
			) : null}
			<div className="flex w-full flex-col items-center gap-2">
				<Title
					dir="ltr"
					lang="en"
					className={cn(focusText, titleSize(card.headword))}
				>
					{card.headword}
				</Title>
				<CardPronunciation card={card} audio={audio} />
			</div>
			<div className="max-w-full space-y-1.5 [overflow-wrap:anywhere]">
				{card.translation?.trim() ? (
					<p
						dir="auto"
						className="font-semibold text-[#172033] text-xl leading-snug tracking-tight"
					>
						{card.translation}
					</p>
				) : null}
				{!card.translation?.trim() || meaning !== card.definition ? (
					<p
						lang="en"
						dir="ltr"
						className="max-w-[46ch] text-pretty text-[#5B6478] text-base leading-relaxed"
					>
						{card.definition}
					</p>
				) : null}
				{card.literalTranslation && card.literalTranslation !== meaning ? (
					<p className="text-[#5B6478] text-sm">
						{t("vocabulary.detail.literal")}{" "}
						<bdi>{card.literalTranslation}</bdi>
					</p>
				) : null}
			</div>
			{card.example ? (
				<CardExample
					text={card.example}
					headword={card.headword}
					id={card.id}
					audio={audio}
				/>
			) : null}
		</div>
	);
}

export default function LearningCard({
	card,
	recallPrompt,
	hasNext,
	revealed,
	answer,
	onAnswerChange,
	hintOpen,
	onToggleHint,
	onReveal,
	audio,
}: CardProps & {
	recallPrompt: string | null;
	hasNext: boolean;
	revealed: boolean;
	answer: string;
	onAnswerChange: (value: string) => void;
	hintOpen: boolean;
	onToggleHint: () => void;
	onReveal: () => void;
}) {
	const { t } = useTranslation("app");
	const recall = !!recallPrompt;
	const hint =
		recall && card.example
			? maskTargetInSentence(card.example, card.headword)
			: null;
	const front = recallPrompt ?? card.headword;
	const isNew = card.currentMastery === "new";
	const status = isNew
		? t("vocabulary.mastery.new")
		: card.isDue
			? t("vocabulary.itemRow.dueShort")
			: t(`vocabulary.mastery.${card.currentMastery}`);
	return (
		<div className="relative isolate">
			{hasNext ? (
				<div
					aria-hidden="true"
					className="-bottom-2 -z-10 absolute inset-x-3 h-14 rounded-3xl border border-[rgba(23,32,51,0.08)] bg-white"
				/>
			) : null}
			<div className="flex min-h-[min(390px,54dvh)] flex-col gap-4 rounded-3xl border border-[rgba(23,32,51,0.08)] bg-white p-5 text-center shadow-[0_2px_4px_rgba(23,32,51,0.03),0_16px_32px_-16px_rgba(23,32,51,0.14)] sm:p-7">
				<div className="flex items-center justify-between gap-2 text-sm">
					<CardLabel card={card} />
					<span className="flex shrink-0 items-center gap-1.5 text-[#5B6478] text-xs">
						<span
							aria-hidden
							className={cn(
								"size-2 rounded-full",
								isNew
									? "bg-[#1D92FB]"
									: card.isDue
										? "bg-[#F59E0B]"
										: "bg-[#8892A4]",
							)}
						/>
						{status}
					</span>
				</div>
				{revealed ? (
					<CardAnswer card={card} audio={audio} answer={answer} />
				) : (
					<div className="flex flex-1 flex-col items-center justify-center gap-5 py-3">
						<button
							type="button"
							onClick={onReveal}
							className="flex w-full cursor-pointer flex-col items-center gap-3 rounded-xl py-2 outline-none focus-visible:ring-2 focus-visible:ring-[#0062CC]"
						>
							<span className="font-medium text-[#5B6478] text-sm">
								{recall
									? t("vocabulary.session.promptRecall")
									: t("vocabulary.session.promptRecognize")}
							</span>
							<span
								className={cn(focusText, titleSize(front))}
								lang={recall ? undefined : "en"}
								dir={recall ? "auto" : "ltr"}
							>
								{front}
							</span>
						</button>
						{recall ? (
							<div className="flex w-full max-w-sm flex-col items-center gap-2">
								<div className="relative w-full" dir="ltr">
									<Keyboard
										aria-hidden
										className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-[18px] text-[#5B6478]"
									/>
									<input
										lang="en"
										type="text"
										placeholder={t("vocabulary.session.typeAnswer")}
										aria-label={t("vocabulary.session.typeAnswer")}
										value={answer}
										onChange={(e) => onAnswerChange(e.target.value)}
										onKeyDown={(e) => {
											if (
												e.key === "Enter" &&
												!e.nativeEvent.isComposing &&
												!e.repeat
											) {
												e.preventDefault();
												onReveal();
											}
										}}
										autoCorrect="off"
										autoComplete="off"
										spellCheck={false}
										autoCapitalize="off"
										enterKeyHint="done"
										className="h-12 w-full rounded-xl border border-[rgba(23,32,51,0.14)] bg-[#FAFBFD] pr-3 pl-11 text-[#172033] text-base outline-none placeholder:text-[#5B6478] focus:border-[#0062CC] focus:bg-white focus:ring-2 focus:ring-[#28A4FE]/20"
									/>
								</div>
								{hint ? (
									<>
										<button
											type="button"
											aria-expanded={hintOpen}
											aria-keyshortcuts="H"
											onClick={onToggleHint}
											className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-medium text-[#0062CC] text-sm outline-none hover:bg-[#EEF7FF] focus-visible:ring-2 focus-visible:ring-[#0062CC]"
										>
											<Lightbulb className="size-4" />
											{hintOpen
												? t("vocabulary.session.hideHint")
												: t("vocabulary.session.showHint")}
										</button>
										{hintOpen ? (
											<p
												dir="ltr"
												lang="en"
												className="max-w-full text-pretty text-[#5B6478] text-[15px] leading-relaxed [overflow-wrap:anywhere]"
											>
												{hint}
											</p>
										) : null}
									</>
								) : null}
							</div>
						) : (
							<CardPronunciation card={card} audio={audio} />
						)}
					</div>
				)}
			</div>
		</div>
	);
}
