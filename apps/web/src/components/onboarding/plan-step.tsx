import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { CefrBadge, SKILL_TINT } from "@/components/dashboard/home/shared";
import { TUTOR_CARD_PALETTES } from "@/components/dashboard/home/tutor-practice";
import {
	type AppIcon,
	BookOpenIcon,
	BookTextIcon,
	GraduationCapIcon,
	MessagesIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { formatUnit } from "@/lib/format-unit";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { LanguageFlag } from "./language-flag";
import {
	ELEVATED_CARD_SHADOW,
	FOCUS_AREAS,
	getGoal,
	getMinutes,
	getTutorId,
	INTERESTS,
	LANGUAGES,
	LEVELS,
	type OnboardingData,
	type OnboardingStepId,
	OPTION_CARD_SHADOW,
} from "./onboarding-data";
import { StepHeading } from "./step-heading";

const LESSON_LOOK: Record<string, { icon: AppIcon; tint: string }> = {
	first: { icon: BookOpenIcon, tint: SKILL_TINT.grammar },
	second: { icon: BookTextIcon, tint: SKILL_TINT.vocabulary },
	workshop: { icon: MessagesIcon, tint: SKILL_TINT.conversation },
	checkpoint: { icon: GraduationCapIcon, tint: SKILL_TINT.review },
};

/** The first unit the learner will really get, and the answers behind it. */
export default function PlanStep({
	data,
	onEditStep,
	disabled,
}: {
	data: OnboardingData;
	onEditStep: (stepId: OnboardingStepId) => void;
	disabled: boolean;
}) {
	const { t, i18n } = useTranslation("onboarding");
	const locale = i18n.resolvedLanguage ?? "en";
	const trpc = useTRPC();
	const unit = useQuery(
		trpc.journey.preview.queryOptions(
			{ level: data.level, goal: data.goal, interests: data.interests },
			{ staleTime: Number.POSITIVE_INFINITY },
		),
	);

	const language = LANGUAGES.find(({ id }) => id === data.nativeLanguage);
	const level = LEVELS.find(({ id }) => id === data.level) ?? LEVELS[0];
	const goal = getGoal(data.goal);
	const tutor = getCallTutor(getTutorId(data));
	const palette = TUTOR_CARD_PALETTES[tutor.id];
	const time = formatUnit(locale, getMinutes(data.time), "minute");
	const list = new Intl.ListFormat(locale, { type: "unit" });

	const answers: { step: OnboardingStepId; value: ReactNode }[] = [
		{
			step: "native-language",
			value: (
				<>
					<LanguageFlag code={data.nativeLanguage} className="size-4" />
					<bdi>{language?.nativeName}</bdi>
				</>
			),
		},
		{ step: "goal", value: t(`goal.options.${goal.id}.name`) },
		{ step: "level", value: t(`level.options.${level.id}.name`) },
		{
			step: "interests",
			value: list.format(
				INTERESTS.filter(({ id }) => data.interests.includes(id)).map(
					({ id }) => t(`interests.options.${id}`),
				),
			),
		},
		{ step: "time", value: time },
		{
			step: "focus",
			value: list.format(
				FOCUS_AREAS.filter(({ id }) => data.focus.includes(id)).map(({ id }) =>
					t(`focus.options.${id}`),
				),
			),
		},
		{ step: "tutor", value: tutor.name },
	];

	return (
		<>
			<StepHeading title={t("plan.title")} />
			<div
				className={cn(
					"overflow-hidden rounded-[28px] bg-white",
					ELEVATED_CARD_SHADOW,
				)}
			>
				<div
					className="relative flex min-h-36 flex-col items-start justify-center gap-2 overflow-hidden p-5 pe-[38%] sm:p-6 sm:pe-[36%]"
					style={{
						backgroundImage: `linear-gradient(100deg, ${palette.surface}, ${palette.surfaceMid} 45%, ${palette.backdropGlow})`,
					}}
				>
					<CefrBadge level={level.cefr} className="bg-white" />
					<h2 className="text-balance font-semibold text-[22px] text-ink leading-tight tracking-[-0.024em] sm:text-2xl">
						{t(`goal.options.${goal.id}.name`)}
					</h2>
					<p className="text-ink/75 text-sm sm:text-[15px]">
						{t("plan.pace", { time, name: tutor.name })}
					</p>
					<img
						src={`/images/home/tutor-${tutor.id}-pose-transparent.png`}
						alt=""
						className="absolute end-0 top-2 w-[38%] max-w-48 sm:end-3"
					/>
				</div>

				{unit.isError ? null : (
					<div className="p-5 sm:p-6">
						<h3 className="flex flex-wrap items-baseline gap-x-2 font-semibold text-[15px] text-ink">
							<span className="text-slate-ink">{t("plan.unit")}</span>
							{unit.data ? (
								<bdi lang="en">{unit.data.title}</bdi>
							) : unit.isPending ? (
								<Skeleton className="h-4 w-40 bg-mist" />
							) : null}
						</h3>
						<ol className="mt-3.5 grid gap-x-4 gap-y-3 sm:grid-cols-2">
							{unit.data?.lessons.map((lesson) => {
								const look = LESSON_LOOK[lesson.kind];
								return (
									<li key={lesson.key} className="flex items-center gap-3">
										{look ? (
											<span
												className={cn(
													"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-ink",
													look.tint,
												)}
											>
												<look.icon className="size-[18px]" />
											</span>
										) : null}
										<bdi
											lang="en"
											className="min-w-0 font-medium text-ink text-sm leading-snug"
										>
											{lesson.title}
										</bdi>
									</li>
								);
							})}
							{unit.isPending
								? [0, 1, 2, 3].map((row) => (
										<li key={row} className="flex items-center gap-3">
											<Skeleton className="size-9 rounded-[10px] bg-mist" />
											<Skeleton className="h-4 w-32 bg-mist" />
										</li>
									))
								: null}
						</ol>
					</div>
				)}
			</div>

			<div className="mt-7 text-center">
				<p className="text-slate-ink text-sm">{t("plan.answers")}</p>
				<div className="mt-3 flex flex-wrap justify-center gap-2">
					{answers.map(({ step, value }) => (
						<button
							key={step}
							type="button"
							disabled={disabled}
							onClick={() => onEditStep(step)}
							className={cn(
								"inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 py-1.5 font-medium text-ink text-sm transition-colors hover:bg-mist focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-sky-top/40 disabled:pointer-events-none disabled:opacity-60",
								OPTION_CARD_SHADOW,
							)}
						>
							{value}
						</button>
					))}
				</div>
			</div>
		</>
	);
}
