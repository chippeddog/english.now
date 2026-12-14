import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Clock, Globe, Target } from "lucide-react";
import { useMemo } from "react";
import {
	CefrBadge,
	Panel,
	PanelHeader,
	RULE,
} from "@/components/dashboard/home/shared";
import {
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LANGUAGES,
	LEVELS,
} from "@/components/onboarding/onboarding-data";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const PACE_KEYS: Record<number, string> = {
	5: "settings.personalizationSection.dailyGoals.casual",
	10: "settings.personalizationSection.dailyGoals.steady",
	15: "settings.personalizationSection.dailyGoals.serious",
	20: "settings.personalizationSection.dailyGoals.intensive",
};

export default function StudyPlanCard({
	level,
	goal,
	dailyGoal,
	nativeLanguage,
	focusAreas,
	interests,
	isLoading = false,
	className,
}: {
	level?: string | null;
	goal?: string | null;
	dailyGoal?: number | null;
	nativeLanguage?: string | null;
	focusAreas?: string[] | null;
	interests?: string[] | null;
	isLoading?: boolean;
	className?: string;
}) {
	const { t, i18n } = useTranslation(["app", "onboarding"]);
	const language = i18n.resolvedLanguage || i18n.language || "en";

	const languageFormatter = useMemo(
		() =>
			typeof Intl.DisplayNames === "function"
				? new Intl.DisplayNames([language], { type: "language" })
				: null,
		[language],
	);

	const levelInfo = LEVELS.find((item) => item.id === level);
	const goalInfo = GOALS.find((item) => item.id === goal);
	const nativeLangInfo = LANGUAGES.find((item) => item.id === nativeLanguage);
	const resolvedDailyGoal = dailyGoal ?? 5;
	const paceKey = PACE_KEYS[resolvedDailyGoal];

	const GoalIcon = goalInfo?.icon ?? Target;

	const selectedFocusAreas = useMemo(
		() =>
			(focusAreas ?? [])
				.map((id) => FOCUS_AREAS.find((item) => item.id === id))
				.filter((item): item is (typeof FOCUS_AREAS)[number] => Boolean(item)),
		[focusAreas],
	);

	const selectedInterests = useMemo(
		() =>
			(interests ?? [])
				.map((id) => INTERESTS.find((item) => item.id === id))
				.filter((item): item is (typeof INTERESTS)[number] => Boolean(item)),
		[interests],
	);

	const nativeLanguageName = nativeLanguage
		? (languageFormatter?.of(nativeLanguage) ??
			nativeLangInfo?.name ??
			nativeLanguage.toUpperCase())
		: t("app:profile.studyPlan.notSet");

	return (
		<Panel className={cn("overflow-hidden", className)}>
			<PanelHeader
				title={t("app:profile.studyPlan.title")}
				action={
					<Link
						to="/settings"
						search={{ tab: "learning" }}
						className="rounded-md font-medium text-[#2458D3] text-xs outline-none hover:underline focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
					>
						{t("app:profile.studyPlan.edit")}
					</Link>
				}
			/>

			{isLoading ? (
				<div className={cn("space-y-3 border-t p-4", RULE)}>
					<Skeleton className="h-10 w-full rounded-xl" />
					<Skeleton className="h-10 w-full rounded-xl" />
					<Skeleton className="h-10 w-full rounded-xl" />
				</div>
			) : (
				<>
					<dl
						className={cn(
							"divide-y border-t",
							RULE,
							"divide-[rgba(23,32,51,0.06)]",
						)}
					>
						<div className="flex items-center justify-between gap-3 px-4 py-3">
							<dt className="text-[#5B6478] text-xs">
								{t("app:profile.studyPlan.level")}
							</dt>
							<dd className="flex items-center gap-2">
								{levelInfo ? (
									<>
										<CefrBadge level={levelInfo.cefr} />
										<span className="font-medium text-[#172033] text-sm">
											{t(`onboarding:level.options.${levelInfo.id}.name`)}
										</span>
									</>
								) : (
									<span className="text-[#5B6478] text-sm">
										{t("app:profile.studyPlan.notSet")}
									</span>
								)}
							</dd>
						</div>

						<div className="flex items-center justify-between gap-3 px-4 py-3">
							<dt className="text-[#5B6478] text-xs">
								{t("app:profile.studyPlan.goal")}
							</dt>
							<dd className="flex items-center gap-2">
								<span
									className={cn(
										"flex size-6 shrink-0 items-center justify-center rounded-md",
										goalInfo?.tintClass ?? "bg-[#F5F7FA]",
									)}
								>
									<GoalIcon
										className={cn(
											"size-3.5",
											goalInfo?.iconClass ?? "text-[#5B6478]",
										)}
									/>
								</span>
								<span className="font-medium text-[#172033] text-sm">
									{goalInfo
										? t(
												`app:settings.personalizationSection.goals.${goalInfo.id}`,
											)
										: t("app:profile.studyPlan.notSet")}
								</span>
							</dd>
						</div>

						<div className="flex items-center justify-between gap-3 px-4 py-3">
							<dt className="text-[#5B6478] text-xs">
								{t("app:profile.studyPlan.dailyTarget")}
							</dt>
							<dd className="flex items-center gap-1.5 text-right">
								<Clock className="size-3.5 text-[#5B6478]" />
								<span className="font-medium text-[#172033] text-sm tabular-nums">
									{t("app:profile.studyPlan.dailyTargetValue", {
										minutes: resolvedDailyGoal,
									})}
								</span>
								{paceKey ? (
									<span className="rounded-md bg-[#F5F7FA] px-1.5 py-0.5 text-[#5B6478] text-[11px]">
										{t(`app:${paceKey}`)}
									</span>
								) : null}
							</dd>
						</div>

						<div className="flex items-center justify-between gap-3 px-4 py-3">
							<dt className="text-[#5B6478] text-xs">
								{t("app:profile.studyPlan.nativeLanguage")}
							</dt>
							<dd className="flex items-center gap-1.5 font-medium text-[#172033] text-sm">
								{nativeLangInfo ? (
									<span aria-hidden="true" className="text-base leading-none">
										{nativeLangInfo.flag}
									</span>
								) : (
									<Globe className="size-3.5 text-[#5B6478]" />
								)}
								<span className="capitalize">{nativeLanguageName}</span>
							</dd>
						</div>
					</dl>

					{selectedFocusAreas.length > 0 || selectedInterests.length > 0 ? (
						<div className={cn("space-y-3 border-t px-4 py-3.5", RULE)}>
							{selectedFocusAreas.length > 0 ? (
								<div>
									<p className="mb-2 text-[#5B6478] text-xs">
										{t("app:profile.studyPlan.focusAreas")}
									</p>
									<div className="flex flex-wrap gap-1.5">
										{selectedFocusAreas.map((area) => {
											const Icon = area.icon;
											return (
												<span
													key={area.id}
													className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F7FA] px-2.5 py-1 font-medium text-[#172033] text-xs"
												>
													<Icon className="size-3.5 text-[#5B6478]" />
													{t(
														`app:settings.personalizationSection.focusAreas.${area.id}`,
													)}
												</span>
											);
										})}
									</div>
								</div>
							) : null}

							{selectedInterests.length > 0 ? (
								<div>
									<p className="mb-2 text-[#5B6478] text-xs">
										{t("app:profile.studyPlan.interests")}
									</p>
									<div className="flex flex-wrap gap-1.5">
										{selectedInterests.map((interest) => {
											const Icon = interest.icon;
											return (
												<span
													key={interest.id}
													className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(23,32,51,0.08)] bg-white px-2.5 py-1 text-[#5B6478] text-xs"
												>
													<Icon className="size-3 text-[#8892A4]" />
													{t(
														`app:settings.personalizationSection.interests.${interest.id}`,
													)}
												</span>
											);
										})}
									</div>
								</div>
							) : null}
						</div>
					) : null}
				</>
			)}
		</Panel>
	);
}
