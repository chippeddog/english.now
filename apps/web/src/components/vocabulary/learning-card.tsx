import { matchesVocabularyAnswer } from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import type { ElementType, ReactNode } from "react";
import { CefrBadge } from "@/components/dashboard/home/shared";
import { CheckCircleIcon, RotateCcwIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { CardExample, type ClipControls, ListenButton } from "./card-example";
import { VocabularyStatusIcon } from "./mastery-indicator";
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
						? t("vocabulary.detail.wordTag")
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

function CardPronunciation({
	card,
	audio,
	showTerm,
}: CardProps & { showTerm: boolean }) {
	const { t } = useTranslation("app");
	return (
		<div
			className="flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-1"
			dir="ltr"
		>
			{showTerm && (
				<span className="text-slate-ink text-sm [overflow-wrap:anywhere]">
					{t("vocabulary.session.savedAs")}{" "}
					<bdi lang="en" className="font-medium text-ink">
						{card.headword}
					</bdi>
				</span>
			)}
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
	feedback,
	title: Title = "h2",
}: CardProps & {
	feedback?: {
		answer: string | null;
		correct: boolean;
		expected: string;
		usedHint: boolean;
	};
	title?: ElementType;
}) {
	const { t } = useTranslation("app");
	const meaning = card.translation?.trim() || card.definition;
	const inflected =
		!!feedback && !matchesVocabularyAnswer(feedback.expected, card.headword);
	const title = inflected ? feedback.expected : card.headword;

	return (
		<div
			className="flex flex-1 flex-col items-center justify-center gap-4"
			aria-live="polite"
		>
			{feedback && (
				<div className="max-w-full space-y-1.5 text-sm [overflow-wrap:anywhere]">
					{feedback.correct ? (
						<p className="flex items-center justify-center gap-1.5 font-medium text-emerald-700">
							<CheckCircleIcon className="size-4" />
							{t(
								feedback.usedHint
									? "vocabulary.session.withHint"
									: "vocabulary.session.matched",
							)}
						</p>
					) : (
						<>
							<p className="font-medium text-[#9A4506]">
								<RotateCcwIcon className="me-1.5 inline size-4" />
								{feedback.answer
									? t("vocabulary.session.notQuite")
									: t("vocabulary.session.answer")}
							</p>
							{feedback.answer && (
								<p className="text-slate-ink">
									{t("vocabulary.session.yourAnswer")}{" "}
									<bdi
										lang="en"
										className="text-ink underline decoration-rose-500 decoration-wavy underline-offset-4"
									>
										{feedback.answer}
									</bdi>
								</p>
							)}
						</>
					)}
				</div>
			)}
			<div className="flex w-full flex-col items-center gap-2">
				<Title dir="ltr" lang="en" className={cn(focusText, titleSize(title))}>
					{title}
				</Title>
				<CardPronunciation card={card} audio={audio} showTerm={inflected} />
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
	hasNext,
	children,
}: {
	card: FlashcardItem;
	hasNext: boolean;
	children: ReactNode;
}) {
	const { t } = useTranslation("app");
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
						<VocabularyStatusIcon
							status={card.currentMastery}
							isDue={!isNew && card.isDue}
						/>
						{status}
					</span>
				</div>
				{children}
			</div>
		</div>
	);
}
