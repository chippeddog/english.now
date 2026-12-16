import { useTranslation } from "@english.now/i18n";
import { changedWords } from "@/lib/conversation-review-ui";
import { cn } from "@/lib/utils";
import type { ReviewProblem } from "@/types/conversation-review";
import { Listen } from "../report-audio";

function Comparison({
	text,
	other,
	correction,
}: {
	text: string;
	other: string;
	correction?: boolean;
}) {
	const { start, end } = changedWords(text, other);
	return (
		<>
			{text.slice(0, start)}
			<span
				className={cn(
					correction
						? "font-semibold text-[#0062CC]"
						: "underline decoration-2 decoration-rose-500 decoration-wavy underline-offset-4",
				)}
			>
				{text.slice(start, end)}
			</span>
			{text.slice(end)}
		</>
	);
}

export function GrammarIssueCard({ problem }: { problem: ReviewProblem }) {
	const { t } = useTranslation("app");
	return (
		<div
			lang="en"
			dir="ltr"
			className="space-y-3 text-[16px] leading-relaxed sm:text-[17px]"
		>
			<div>
				<p className="mb-0.5 font-medium text-[#5B6478] text-xs">
					{t("report.youSaid")}
				</p>
				<p>
					<Comparison text={problem.sourceText} other={problem.suggestedText} />
				</p>
			</div>
			<div className="flex items-center gap-2 rounded-2xl bg-[#EEF7FF] py-2.5 ps-3.5 pe-2">
				<div className="min-w-0 flex-1">
					<p className="mb-0.5 font-medium text-[#0062CC] text-xs">
						{t("report.correction")}
					</p>
					<p>
						<Comparison
							text={problem.suggestedText}
							other={problem.sourceText}
							correction
						/>
					</p>
				</div>
				<Listen
					id={problem.id}
					text={problem.suggestedText}
					label={t("report.listenCorrection")}
					className="bg-white"
				/>
			</div>
		</div>
	);
}
