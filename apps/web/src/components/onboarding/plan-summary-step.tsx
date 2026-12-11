import { useTranslation } from "@english.now/i18n";
import { ArrowRight, Loader2, Pencil, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LanguageFlag } from "./language-flag";
import {
	ELEVATED_CARD_SHADOW,
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LANGUAGES,
	LEVELS,
	type OnboardingData,
	type OnboardingStepId,
	TIME_OPTIONS,
} from "./onboarding-data";

export default function PlanSummaryStep({
	data,
	onNext,
	onEditStep,
	hasPaywall,
	isSubmitting = false,
	error = null,
}: {
	data: OnboardingData;
	onNext: () => void;
	onEditStep: (stepId: OnboardingStepId) => void;
	hasPaywall: boolean;
	isSubmitting?: boolean;
	error?: string | null;
}) {
	const { t } = useTranslation("onboarding");

	const lang = LANGUAGES.find((l) => l.id === data.nativeLanguage);
	const level = LEVELS.find((l) => l.id === data.level) ?? LEVELS[0];
	const goal = GOALS.find((g) => g.id === data.goal) ?? GOALS[4];
	const time =
		TIME_OPTIONS.find((tm) => tm.id === data.time) ?? TIME_OPTIONS[1];
	const activeFocusAreas = FOCUS_AREAS.filter((f) => data.focus.includes(f.id));
	const interestNames = data.interests
		.map((id) =>
			INTERESTS.some((item) => item.id === id)
				? t(`interests.options.${id}`)
				: null,
		)
		.filter((name): name is string => Boolean(name));

	const profileRows: Array<{
		stepId: OnboardingStepId;
		label: string;
		value: ReactNode;
	}> = [
		{
			stepId: "native-language",
			label: t("planSummary.nativeLanguage"),
			value: (
				<span className="inline-flex items-center gap-2">
					<LanguageFlag code={lang?.id ?? "en"} className="size-4" />
					<span>{lang ? lang.name : "English"}</span>
				</span>
			),
		},
		{
			stepId: "level",
			label: t("planSummary.currentLevel"),
			value: `${level.cefr} · ${t(`level.options.${level.id}.name`)}`,
		},
		{
			stepId: "goal",
			label: t("planSummary.mainGoal"),
			value: t(`goal.options.${goal.id}.name`),
		},
		{
			stepId: "time",
			label: t("planSummary.dailyPractice"),
			value: t("planSummary.minutesPerDay", { time: time.id }),
		},
		{
			stepId: "focus",
			label: t("planSummary.focusAreas"),
			value:
				activeFocusAreas.length > 0
					? activeFocusAreas.map((a) => t(`focus.options.${a.id}`)).join(", ")
					: t("planSummary.all"),
		},
		{
			stepId: "interests",
			label: t("planSummary.interests"),
			value: interestNames.length > 0 ? interestNames.join(", ") : "—",
		},
	];

	return (
		<div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
			<div className="mb-8 text-center">
				<h1 className="font-geist-serif font-normal text-[#16152a] text-[2.25rem] leading-[1.1] tracking-[-0.035em] sm:text-[2.75rem]">
					{t("planSummary.title")}
				</h1>
			</div>

			<div
				className={cn(
					"flex flex-col rounded-[28px] bg-white p-6",
					ELEVATED_CARD_SHADOW,
				)}
			>
				<div className="mb-4 flex items-center justify-between">
					<h3 className="font-semibold text-[#172033] text-base">
						{t("planSummary.profileTitle")}
					</h3>
					<span className="flex items-center gap-1 text-[#5B6478] text-xs">
						<Sparkles className="size-3.5 text-[#1D92FB]" />
						Click any row to edit
					</span>
				</div>

				<div className="divide-y divide-[rgba(23,32,51,0.08)]">
					{profileRows.map((row) => (
						<button
							key={row.stepId}
							type="button"
							disabled={isSubmitting}
							onClick={() => onEditStep(row.stepId)}
							className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-4 rounded-xl px-2 py-3 text-left transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/50 disabled:pointer-events-none disabled:opacity-60"
						>
							<span className="shrink-0 text-[#5B6478] text-sm">
								{row.label}
							</span>
							<span className="flex min-w-0 items-center gap-2">
								<span className="truncate text-right font-medium text-[#172033] text-sm">
									{row.value}
								</span>
								<Pencil className="size-3.5 shrink-0 text-[#8892A4] opacity-60 transition-opacity group-hover:text-[#1D92FB] group-hover:opacity-100" />
							</span>
						</button>
					))}
				</div>

				{error ? (
					<p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-center text-rose-700 text-sm">
						{error}
					</p>
				) : null}

				<div className="mt-6">
					<Button
						size="lg"
						variant="gradientBlue"
						className="h-12 w-full cursor-pointer rounded-xl font-medium text-[15px]"
						disabled={isSubmitting}
						onClick={onNext}
					>
						{isSubmitting ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<>
								{hasPaywall
									? t("planSummary.startLearning")
									: t("planSummary.startNow")}
								<ArrowRight className="size-4" />
							</>
						)}
					</Button>
				</div>
			</div>
		</div>
	);
}
