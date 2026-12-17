import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CefrBadge } from "@/components/dashboard/home/shared";
import { GOALS, LEVELS } from "@/components/onboarding/onboarding-data";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import {
	OptionPickerSheet,
	type PickerOption,
	SettingsRow,
} from "./settings-primitives";
import { useUpdateProfile } from "./use-update-profile";

const DAILY_GOALS = [
	{
		minutes: 5,
		labelKey: "settings.personalizationSection.dailyGoals.casual",
	},
	{
		minutes: 10,
		labelKey: "settings.personalizationSection.dailyGoals.steady",
	},
	{
		minutes: 15,
		labelKey: "settings.personalizationSection.dailyGoals.serious",
	},
	{
		minutes: 20,
		labelKey: "settings.personalizationSection.dailyGoals.intensive",
	},
] as const;

export function StudyPlanRows() {
	const { t } = useTranslation(["app", "onboarding"]);
	const trpc = useTRPC();
	const { data: profile, isLoading } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	const [activeSheet, setActiveSheet] = useState<
		"level" | "goal" | "dailyGoal" | null
	>(null);
	const update = useUpdateProfile();
	const dailyGoalMinutes = profile?.dailyGoal ?? 5;

	const levelOptions: PickerOption[] = useMemo(
		() =>
			LEVELS.map((level) => ({
				id: level.id,
				label: t(`onboarding:level.options.${level.id}.name` as never),
				description: t(
					`onboarding:level.options.${level.id}.description` as never,
				),
				leading: (
					<CefrBadge
						level={level.cefr}
						className="shrink-0 whitespace-nowrap"
					/>
				),
			})),
		[t],
	);

	const dailyGoalOptions: PickerOption[] = useMemo(
		() =>
			DAILY_GOALS.map((goal) => ({
				id: String(goal.minutes),
				label: t("app:settings.personalizationSection.dailyGoals.short", {
					minutes: goal.minutes,
				}),
				description: t(`app:${goal.labelKey}` as never),
			})),
		[t],
	);

	const goalOptions: PickerOption[] = useMemo(
		() =>
			GOALS.map((goal) => {
				const Icon = goal.icon;
				return {
					id: goal.id,
					label: t(
						`app:settings.personalizationSection.goals.${goal.id}` as never,
					),
					leading: (
						<span
							className={cn(
								"flex size-8 items-center justify-center rounded-lg",
								goal.tintClass,
							)}
						>
							<Icon className={cn("size-4", goal.iconClass)} />
						</span>
					),
				};
			}),
		[t],
	);

	const level = levelOptions.find((option) => option.id === profile?.level);
	const goal = goalOptions.find((option) => option.id === profile?.goal);
	const notSet = t("app:settings.common.notSet");
	const pending = <Skeleton className="h-4 w-24 max-w-full" />;
	function save(change: Parameters<typeof update.mutate>[0]) {
		update.mutate(change, {
			onSuccess: () =>
				setActiveSheet((current) => (current === activeSheet ? null : current)),
		});
	}

	return (
		<>
			<SettingsRow
				label={t("app:settings.rows.englishLevel")}
				value={
					isLoading ? (
						pending
					) : level ? (
						<span className="flex items-center gap-2">
							{level.leading}
							{level.label}
						</span>
					) : (
						notSet
					)
				}
				onClick={() => setActiveSheet("level")}
				disabled={isLoading || update.isPending}
			/>
			<SettingsRow
				label={t("app:settings.rows.learningGoal")}
				value={isLoading ? pending : (goal?.label ?? notSet)}
				onClick={() => setActiveSheet("goal")}
				disabled={isLoading || update.isPending}
			/>
			<SettingsRow
				label={t("app:settings.rows.dailyStudyTime")}
				value={
					isLoading
						? pending
						: t("app:settings.personalizationSection.dailyGoals.short", {
								minutes: dailyGoalMinutes,
							})
				}
				onClick={() => setActiveSheet("dailyGoal")}
				disabled={isLoading || update.isPending}
			/>
			<OptionPickerSheet
				open={activeSheet === "level"}
				onOpenChange={(open) => setActiveSheet(open ? "level" : null)}
				title={t("app:settings.rows.englishLevel")}
				options={levelOptions}
				selected={profile?.level ? [profile.level] : []}
				isSaving={update.isPending}
				onSelectSingle={(level) => save({ level })}
			/>

			<OptionPickerSheet
				open={activeSheet === "dailyGoal"}
				onOpenChange={(open) => setActiveSheet(open ? "dailyGoal" : null)}
				title={t("app:settings.personalizationSection.dailyLearningGoal")}
				options={dailyGoalOptions}
				selected={[String(dailyGoalMinutes)]}
				isSaving={update.isPending}
				onSelectSingle={(value) => save({ dailyGoal: Number(value) })}
			/>

			<OptionPickerSheet
				open={activeSheet === "goal"}
				onOpenChange={(open) => setActiveSheet(open ? "goal" : null)}
				title={t("app:settings.personalizationSection.learningGoal")}
				options={goalOptions}
				selected={profile?.goal ? [profile.goal] : []}
				isSaving={update.isPending}
				onSelectSingle={(goal) => save({ goal })}
			/>
		</>
	);
}
