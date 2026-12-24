import { getSound } from "@english.now/api/services/english-sounds";
import {
	checkDrill,
	type DrillResult,
} from "@english.now/api/services/speech-report";
import { useTranslation } from "@english.now/i18n";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { PracticeRecording } from "@/components/conversation/review/practice-recording";
import {
	Listen,
	useReportAudio,
} from "@/components/conversation/review/report-audio";
import { MarkedWord, SoundTile } from "@/components/conversation/review/sounds";
import { Button } from "@/components/ui/button";
import { CheckCircleIcon, RotateCcwIcon } from "@/components/ui/icons";
import { useSoundCheck } from "@/hooks/use-sound-check";
import { cn } from "@/lib/utils";
import { exerciseTitle, primary, Rating } from "./exercise-ui";
import type { Sound } from "./lesson";

/** Few enough words to say in one breath. */
const WORDS = 3;

const listen = "min-h-10 bg-white px-3";

export function SoundName({ item }: { item: Sound }) {
	const { t } = useTranslation("app");
	const sound = getSound(item.phoneme);
	return (
		sound && (
			<span className="flex items-center gap-3 font-semibold text-base tracking-tight sm:text-lg">
				<SoundTile ipa={sound.ipa} />
				{t("report.asIn", { word: sound.word })}
			</span>
		)
	);
}

function Verdict({ result }: { result: DrillResult }) {
	const { t } = useTranslation("app");
	const heard = getSound(result.heardAs);
	return (
		<span
			className={cn(
				"flex items-center gap-1.5 text-sm",
				result.clear ? "font-medium text-emerald-700" : "text-slate-ink",
			)}
		>
			{result.clear ? (
				<CheckCircleIcon variant="filled" className="size-[18px]" />
			) : (
				<RotateCcwIcon className="size-4 text-[#B45309]" />
			)}
			{result.clear
				? t("bank.sayClear")
				: !result.said
					? t("bank.sayMissing")
					: heard
						? t("bank.sayHeard", { ipa: heard.ipa })
						: t("bank.sayUnclear")}
		</span>
	);
}

/**
 * A sound to say in a few of the learner's own words. Azure checks each try,
 * and only the last one counts, so there is no cost to trying again.
 */
export function SaySound({
	item,
	pending,
	disabled,
	error,
	answer,
}: {
	item: Sound;
	pending?: boolean;
	disabled?: boolean;
	error?: ReactNode;
	answer: (clear: boolean) => void;
}) {
	const { t } = useTranslation("app");
	const { recording } = useReportAudio();
	const check = useSoundCheck();
	const [results, setResults] = useState<DrillResult[]>();
	const [tried, setTried] = useState(false);
	const heading = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		window.scrollTo(0, 0);
		heading.current?.focus({ preventScroll: true });
	}, []);
	const sound = getSound(item.phoneme);
	const heardAs = getSound(item.heardAs);
	const words = item.words.slice(0, WORDS);
	const texts = words.map(({ text }) => text);
	const clear = Boolean(results?.every((result) => result.clear));

	async function listenTo(audio: Blob) {
		setTried(true);
		setResults(undefined);
		// A failed check leaves no results, and the learner judges the try.
		const spoken = await check
			.mutateAsync({ audio, text: texts.join(", ") })
			.catch(() => undefined);
		if (spoken) setResults(checkDrill(item.phoneme, texts, spoken));
	}

	let outcome: ReactNode = null;
	if (tried && check.isError)
		outcome = (
			<>
				<p className="mb-4 text-slate-ink leading-relaxed">
					{t("bank.sayCompare")}
				</p>
				<Rating
					question={t("bank.sayRate")}
					disabled={disabled || recording}
					pending={pending}
					rate={answer}
				/>
			</>
		);
	else if (results)
		outcome = (
			<div className="flex flex-wrap items-center justify-between gap-4">
				<p className={clear ? "font-medium" : "text-slate-ink"}>
					{t(clear ? "bank.sayAllClear" : "bank.sayRetry")}
				</p>
				<Button
					variant={clear ? "cobalt" : "outline"}
					size="lg"
					className={cn(primary, "ms-auto")}
					loading={pending}
					disabled={disabled || recording}
					onClick={() => answer(clear)}
				>
					{t(clear ? "bank.continue" : "bank.again")}
				</Button>
			</div>
		);

	return (
		<>
			<SoundName item={item} />
			<h1
				id="exercise-prompt"
				ref={heading}
				tabIndex={-1}
				className={exerciseTitle}
			>
				{t("bank.say")}
			</h1>
			<div className="space-y-2 text-slate-ink leading-relaxed">
				<p lang="en" dir="ltr">
					{sound?.tip}
				</p>
				{heardAs && (
					<p>{t("bank.closerTo", { ipa: heardAs.ipa, word: heardAs.word })}</p>
				)}
			</div>
			<ul className="mt-6 divide-y divide-rule rounded-2xl bg-mist">
				{words.map((word, index) => {
					const result = results?.[index];
					return (
						<li
							key={word.text}
							className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 ps-4 pe-3"
						>
							<span className="flex flex-wrap items-center gap-x-4 gap-y-1">
								<span
									lang="en"
									dir="ltr"
									className="font-medium text-[22px] tracking-[-0.015em] sm:text-[26px]"
								>
									{result?.clear ? word.text : <MarkedWord {...word} />}
								</span>
								{result && <Verdict result={result} />}
							</span>
							<span className="flex gap-2">
								{word.audioUrl && (
									<Listen
										id={`me-${word.text}`}
										text=""
										url={word.audioUrl}
										part={word.audio}
										label={t("tutor.yourRecording")}
										className={cn(listen, "text-ink hover:bg-track")}
									>
										{t("report.me")}
									</Listen>
								)}
								<Listen
									id={`model-${word.text}`}
									text={word.text}
									label={t("report.listenWord", { text: word.text })}
									className={listen}
								>
									{t("report.model")}
								</Listen>
							</span>
						</li>
					);
				})}
			</ul>
			<div className="mt-5 flex flex-wrap items-center gap-3">
				<PracticeRecording scored disabled={disabled} onPractice={listenTo} />
			</div>
			{outcome && (
				<div className="mt-6 border-rule border-t pt-6" aria-live="polite">
					{outcome}
					{error}
				</div>
			)}
		</>
	);
}
