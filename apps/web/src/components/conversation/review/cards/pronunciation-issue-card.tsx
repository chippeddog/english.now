import { useTranslation } from "@english.now/i18n";
import { toast } from "sonner";
import { CheckCircleIcon, MessagesIcon } from "@/components/ui/icons";
import { usePronunciationAssess } from "@/hooks/use-pronunciation-assess";
import { cn } from "@/lib/utils";
import { PracticeRecording } from "../practice-recording";
import { Listen } from "../report-audio";
import type { TaskProps } from "../review-task-card";

export function PronunciationIssueCard({
	problem,
	task,
	attempt,
	saving,
	onSave,
	audioUrl,
	onTranscript,
}: TaskProps) {
	const { t } = useTranslation("app");
	const { assess, isAssessing } = usePronunciationAssess();
	const targets = problem.pronunciationTargets?.length
		? problem.pronunciationTargets
		: (task?.payload.phonemeGroups?.flatMap((group) =>
				group.words.map((w) => ({
					text: w.word,
					score: w.score,
					soundLabel: group.displayLabel,
					messageId: problem.messageId,
				})),
			) ?? []);
	const previous = (attempt?.result?.wordDrills ?? {}) as Record<
		string,
		{ score?: number; audioUrl?: string }
	>;
	const goal = task?.payload.targetScore ?? 75;
	async function score(audio: Blob, word: string) {
		if (!task) return;
		try {
			const {
				pronunciationScore,
				transcript,
				accuracyScore,
				fluencyScore,
				completenessScore,
				prosodyScore,
				audioUrl,
			} = await assess(audio, word);
			const result = {
				score: pronunciationScore,
				transcript,
				accuracyScore,
				fluencyScore,
				completenessScore,
				prosodyScore,
				audioUrl,
			};
			const wordDrills = { ...previous, [word]: result };
			const completed = targets.every(
				(target) => (wordDrills[target.text]?.score ?? 0) >= goal,
			);
			onSave({
				taskId: task.id,
				problemId: problem.id,
				type: "pronunciation",
				status: completed ? "completed" : "practiced",
				result: { ...result, wordDrills, lastPracticedWord: word },
			});
		} catch {
			toast.error(t("report.assessError"));
		}
	}
	if (!targets.length) return <p>{problem.explanation}</p>;
	return (
		<div className="space-y-5">
			{targets.map((target) => {
				const word = target.text;
				const messageId = target.messageId ?? problem.messageId;
				const practiced = previous[word]?.score;
				const recording = messageId === problem.messageId ? audioUrl : null;
				return (
					<div key={word}>
						<div className="flex items-center gap-2">
							<h3 lang="en" dir="ltr" className="font-semibold text-lg">
								{word}
							</h3>
							{target.soundLabel && (
								<span className="text-[#5B6478] text-sm">
									{target.soundLabel}
								</span>
							)}
							{messageId && Number.isFinite(target.score) && (
								<span className="ms-auto rounded-lg bg-amber-50 px-2 py-1 font-semibold text-amber-900 text-sm tabular-nums">
									{Math.round(target.score)}/100
								</span>
							)}
						</div>
						<p className="mt-1 text-[#5B6478] text-sm">
							{t("report.target", { goal })}
						</p>
						<div className="mt-3 flex flex-wrap items-center gap-2">
							<Listen
								text={word}
								id={problem.id + word}
								label={t("report.listenModel")}
								className="px-3"
							>
								{t("report.model")}
							</Listen>
							{recording && (
								<Listen
									text=""
									url={recording}
									id={`original-${problem.id}-${word}`}
									label={t("report.original")}
									className="px-3"
								>
									{t("report.original")}
								</Listen>
							)}
							{task && (
								<PracticeRecording
									scored
									disabled={saving || isAssessing}
									onPractice={(audio) => score(audio, word)}
								/>
							)}
							{messageId && (
								<button
									type="button"
									onClick={() => onTranscript(messageId)}
									aria-label={t("report.transcript")}
									className="ms-auto grid size-10 cursor-pointer place-items-center rounded-full text-[#5B6478] hover:bg-[#F5F7FA]"
								>
									<MessagesIcon className="size-4" />
								</button>
							)}
						</div>
						{practiced != null && (
							<p
								aria-live="polite"
								className={cn(
									"mt-2 flex items-center gap-1.5 font-medium text-sm",
									practiced >= goal ? "text-emerald-800" : "text-[#5B6478]",
								)}
							>
								{practiced >= goal && <CheckCircleIcon className="size-4" />}
								{t("report.lastScore", { score: practiced })}
							</p>
						)}
					</div>
				);
			})}
		</div>
	);
}
