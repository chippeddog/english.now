import { useTranslation } from "@english.now/i18n";
import type { ReviewData } from "@/types/conversation-review";
import { Listen } from "./report-audio";

export function SpeechSummary({
	speech,
}: {
	speech: NonNullable<ReviewData["speech"]>;
}) {
	const { t } = useTranslation("app");
	return (
		<div className="pt-5 pb-4 last:pb-0">
			<dl className="space-y-3">
				{(["fluency", "completeness", "prosody"] as const).map((metric) => (
					<div key={metric} className="flex items-center gap-3 text-sm">
						<dt className="w-28 text-[#5B6478]">{t(`report.${metric}`)}</dt>
						<dd className="flex flex-1 items-center gap-2 font-semibold tabular-nums">
							<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]">
								<div
									className="h-full rounded-full bg-emerald-500"
									style={{ width: `${speech[metric]}%` }}
								/>
							</div>
							<span className="w-7 text-end">{speech[metric]}</span>
						</dd>
					</div>
				))}
			</dl>
			{speech.clearWords.length > 0 && (
				<>
					<h3 className="mt-5 font-semibold text-[16px]">
						{t("report.clear")}
					</h3>
					<div className="mt-2 flex flex-wrap gap-2">
						{speech.clearWords.map(({ text, score }) => (
							<Listen
								key={text}
								id={`clear-${text}`}
								text={text}
								label={t("report.listenWord", { text, score })}
								className="max-w-full bg-emerald-50 px-3 text-emerald-900 hover:bg-emerald-100"
							>
								{text}{" "}
								<span className="font-semibold tabular-nums">{score}</span>
							</Listen>
						))}
					</div>
				</>
			)}
		</div>
	);
}
