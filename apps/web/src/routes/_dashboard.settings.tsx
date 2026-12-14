import {
	changeLanguage,
	getCurrentLanguage,
	languageNames,
	type SupportedLanguage,
	supportedLanguages,
	useTranslation,
} from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FeedbackDialog } from "@/components/app/feedback-dialog";
import { CefrBadge } from "@/components/dashboard/home/shared";
import VoicesDialog from "@/components/dashboard/voices-dialog";
import {
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LANGUAGES,
	LEVELS,
} from "@/components/onboarding/onboarding-data";
import { PlanSheet, UsageSheet } from "@/components/settings/billing-sheet";
import {
	DeleteAccountDialog,
	ProfileSheet,
} from "@/components/settings/profile-sheet";
import {
	OptionPickerSheet,
	type PickerOption,
	SettingsGroup,
	SettingsRow,
} from "@/components/settings/settings-primitives";
import {
	BarChartIcon,
	BookmarkIcon,
	ChevronRightIcon,
	ClockIcon,
	CreditCardIcon,
	GlobeIcon,
	GraduationCapIcon,
	HeadphonesIcon,
	LanguagesIcon,
	LifeBuoyIcon,
	LogOutIcon,
	MessagePlusIcon,
	TargetIcon,
	TrashIcon,
	ZapIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";
import { VOICE_OPTIONS } from "@/utils/voice";

const VALID_TABS = ["profile", "learning", "billing"] as const;
type SettingsTab = (typeof VALID_TABS)[number];

type ActiveSheet =
	| "profile"
	| "plan"
	| "usage"
	| "level"
	| "dailyGoal"
	| "goal"
	| "focusAreas"
	| "interests"
	| "nativeLanguage"
	| "uiLanguage"
	| "timezone"
	| null;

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

const TIMEZONE_OPTIONS =
	typeof Intl.supportedValuesOf === "function"
		? Intl.supportedValuesOf("timeZone")
		: ["UTC"];

function getInitials(name?: string | null) {
	return (name ?? "?")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

function formatTimezoneShort(tz: string) {
	return tz.split("/").pop()?.replaceAll("_", " ") ?? tz;
}

export const Route = createFileRoute("/_dashboard/settings")({
	validateSearch: (search: Record<string, unknown>): { tab?: SettingsTab } => {
		const tab = search.tab;
		return {
			tab:
				typeof tab === "string" && VALID_TABS.includes(tab as SettingsTab)
					? (tab as SettingsTab)
					: undefined,
		};
	},
	component: RouteComponent,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.settings),
			},
		],
	}),
});

function RouteComponent() {
	const navigate = useNavigate();
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const { i18n, t } = useTranslation(["app", "onboarding"]);
	const { tab } = Route.useSearch();
	const capabilities = useCapabilities();

	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const { data: profile, isLoading: isProfileLoading } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	const { data: billingStatus } = useQuery({
		...trpc.profile.getBillingStatus.queryOptions(),
		enabled: capabilities.billing,
	});
	const { data: usageLimits, isLoading: isLoadingUsageLimits } = useQuery({
		...trpc.profile.getUsageLimits.queryOptions(),
		enabled: capabilities.billing,
	});

	const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
	const [voicesOpen, setVoicesOpen] = useState(false);
	const [feedbackOpen, setFeedbackOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [isSigningOut, setIsSigningOut] = useState(false);
	const [detectedTimezone, setDetectedTimezone] = useState("UTC");
	const [uiLanguage, setUiLanguage] = useState<SupportedLanguage>(
		getCurrentLanguage(),
	);

	useEffect(() => {
		setDetectedTimezone(
			Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
		);
	}, []);

	useEffect(() => {
		const handleLanguageChanged = (lng: string) => {
			setUiLanguage(lng as SupportedLanguage);
		};
		i18n.on("languageChanged", handleLanguageChanged);
		return () => i18n.off("languageChanged", handleLanguageChanged);
	}, [i18n]);

	useEffect(() => {
		if (!tab) return;
		const sectionId =
			tab === "learning"
				? "settings-learning"
				: tab === "billing"
					? "settings-billing"
					: "settings-profile";
		const el = document.getElementById(sectionId);
		if (el) {
			el.scrollIntoView({ behavior: "smooth", block: "start" });
		}
	}, [tab]);

	const languageFormatter = useMemo(
		() =>
			typeof Intl.DisplayNames === "function"
				? new Intl.DisplayNames(
						[i18n.resolvedLanguage || i18n.language || "en"],
						{ type: "language" },
					)
				: null,
		[i18n.language, i18n.resolvedLanguage],
	);

	const updateProfileMutation = useMutation(
		trpc.profile.updateProfile.mutationOptions({
			onSuccess: async (_data, variables) => {
				await queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				});
				if (variables.timezone !== undefined) {
					toast.success(t("app:settings.profile.toasts.timezoneUpdated"));
				} else {
					toast.success(
						t("app:settings.personalizationSection.toasts.updated"),
					);
				}
			},
			onError: (error, variables) => {
				if (variables.timezone !== undefined) {
					toast.error(
						error.message ||
							t("app:settings.profile.toasts.timezoneUpdateError"),
					);
				} else {
					toast.error(
						t("app:settings.personalizationSection.toasts.updateError"),
					);
				}
			},
		}),
	);

	const user = session?.user;
	const isPro = billingStatus?.isPro ?? profile?.subscription.isPro ?? false;
	const billingState = billingStatus?.status;
	const planValue = isPro
		? billingState === "trialing"
			? `${t("app:settings.billingSection.pro")} (${t("app:settings.billingSection.statuses.trial")})`
			: t("app:settings.billingSection.pro")
		: billingState === "paused"
			? `${t("app:settings.billingSection.pro")} (${t("app:settings.billingSection.statuses.paused")})`
			: billingState === "past_due"
				? `${t("app:settings.billingSection.pro")} (${t("app:settings.billingSection.statuses.pastDue")})`
				: t("app:settings.billingSection.free");

	const levelInfo = LEVELS.find((item) => item.id === profile?.level);
	const goalInfo = GOALS.find((item) => item.id === profile?.goal);
	const nativeLangInfo = LANGUAGES.find(
		(item) => item.id === profile?.nativeLanguage,
	);
	const dailyGoalMinutes = profile?.dailyGoal ?? 15;
	const focusAreas = profile?.focusAreas ?? [];
	const interests = profile?.interests ?? [];
	const currentTimezone = profile?.timezone || detectedTimezone;
	const currentVoice = VOICE_OPTIONS.find(
		(voice) => voice.id === profile?.voiceModel,
	);

	const nativeLanguageName = profile?.nativeLanguage
		? (languageFormatter?.of(profile.nativeLanguage) ??
			nativeLangInfo?.name ??
			profile.nativeLanguage.toUpperCase())
		: t("app:settings.common.notSet");

	const levelOptions: PickerOption[] = useMemo(
		() =>
			LEVELS.map((level) => ({
				id: level.id,
				label: t(`onboarding:level.options.${level.id}.name` as never),
				description: t(
					`onboarding:level.options.${level.id}.description` as never,
				),
				leading: <CefrBadge level={level.cefr} />,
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

	const focusAreaOptions: PickerOption[] = useMemo(
		() =>
			FOCUS_AREAS.map((area) => {
				const Icon = area.icon;
				return {
					id: area.id,
					label: t(
						`app:settings.personalizationSection.focusAreas.${area.id}` as never,
					),
					leading: (
						<span
							className={cn(
								"flex size-8 items-center justify-center rounded-lg",
								area.tintClass,
							)}
						>
							<Icon className={cn("size-4", area.iconClass)} />
						</span>
					),
				};
			}),
		[t],
	);

	const interestOptions: PickerOption[] = useMemo(
		() =>
			INTERESTS.map((interest) => {
				const Icon = interest.icon;
				return {
					id: interest.id,
					label: t(
						`app:settings.personalizationSection.interests.${interest.id}` as never,
					),
					leading: (
						<span className="flex size-8 items-center justify-center rounded-lg bg-[#F5F7FA] text-[#5B6478]">
							<Icon className="size-4" />
						</span>
					),
				};
			}),
		[t],
	);

	const nativeLanguageOptions: PickerOption[] = useMemo(
		() =>
			LANGUAGES.map((lang) => ({
				id: lang.id,
				label: languageFormatter?.of(lang.id) ?? lang.name,
				description: lang.nativeName,
				keywords: `${lang.name} ${lang.nativeName} ${lang.id}`,
				leading: (
					<span aria-hidden="true" className="text-lg leading-none">
						{lang.flag}
					</span>
				),
			})),
		[languageFormatter],
	);

	const uiLanguageOptions: PickerOption[] = useMemo(
		() =>
			supportedLanguages.map((code) => ({
				id: code,
				label: languageNames[code],
				keywords: `${code} ${languageFormatter?.of(code) ?? ""}`,
			})),
		[languageFormatter],
	);

	const timezoneOptions: PickerOption[] = useMemo(
		() =>
			TIMEZONE_OPTIONS.map((tz) => {
				const parts = tz.split("/");
				const city = parts.pop()?.replaceAll("_", " ") ?? tz;
				const region = parts.join(" / ").replaceAll("_", " ");
				return {
					id: tz,
					label: city,
					description: region || undefined,
					keywords: tz.replaceAll("_", " "),
				};
			}),
		[],
	);

	const handleSignOut = () => {
		setIsSigningOut(true);
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					navigate({ to: "/" });
				},
				onError: () => {
					setIsSigningOut(false);
				},
			},
		});
	};

	const formatSelectionCount = (count: number) =>
		count === 0
			? t("app:settings.common.none")
			: t("app:settings.common.selectedCount", { count });

	return (
		<div className="mx-auto w-full max-w-xl px-4 pt-4 pb-16 md:pt-6">
			<header className="mb-5">
				<h1 className="font-geist-serif text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em] sm:text-4xl">
					{t("app:settings.title")}
				</h1>
			</header>

			<div className="flex flex-col gap-6">
				{/* Account Profile Card */}
				<SettingsGroup id="settings-profile">
					{isSessionPending ? (
						<div className="flex items-center gap-3.5 px-4 py-3.5">
							<Skeleton className="size-11 shrink-0 rounded-full" />
							<div className="flex-1 space-y-2">
								<Skeleton className="h-4 w-36 rounded-md" />
								<Skeleton className="h-3.5 w-48 rounded-md" />
							</div>
						</div>
					) : (
						<button
							type="button"
							onClick={() => setActiveSheet("profile")}
							className="group flex w-full cursor-pointer touch-manipulation items-center gap-3.5 px-4 py-3.5 text-left transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40 focus-visible:ring-inset active:bg-[#EEF2F7]"
						>
							{user?.image ? (
								<img
									src={user.image}
									alt={user.name || t("app:settings.profile.avatarAlt")}
									className="size-11 shrink-0 rounded-full object-cover ring-1 ring-[rgba(23,32,51,0.08)]"
								/>
							) : (
								<div
									aria-hidden="true"
									className="flex size-11 shrink-0 select-none items-center justify-center rounded-full border border-[rgba(23,32,51,0.1)] bg-[#F5F7FA] font-semibold text-[#172033] text-sm"
								>
									{getInitials(user?.name)}
								</div>
							)}
							<div className="min-w-0 flex-1">
								<div className="truncate font-semibold text-[#172033] text-[15px] leading-snug">
									{user?.name || "Learner"}
								</div>
								{user?.email ? (
									<div className="mt-0.5 truncate text-[#5B6478] text-[13px] leading-snug">
										{user.email}
									</div>
								) : null}
							</div>
							<ChevronRightIcon className="size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5" />
						</button>
					)}
				</SettingsGroup>

				{/* Plan & Usage */}
				{capabilities.billing ? (
					<SettingsGroup
						id="settings-billing"
						title={t("app:settings.sections.plan")}
					>
						<SettingsRow
							icon={<CreditCardIcon className="size-[19px]" />}
							label={t("app:settings.rows.plan")}
							value={planValue}
							onClick={() => setActiveSheet("plan")}
						/>
						<SettingsRow
							icon={<BarChartIcon className="size-[19px]" />}
							label={t("app:settings.rows.usage")}
							value={
								isPro ? t("app:settings.billingSection.unlimited") : undefined
							}
							onClick={() => setActiveSheet("usage")}
						/>
					</SettingsGroup>
				) : null}

				{/* Learning */}
				<SettingsGroup
					id="settings-learning"
					title={t("app:settings.sections.learning")}
				>
					<SettingsRow
						icon={<GraduationCapIcon className="size-[19px]" />}
						label={t("app:settings.rows.englishLevel")}
						valueLeading={
							levelInfo ? (
								<CefrBadge level={levelInfo.cefr} className="h-5 px-1.5" />
							) : null
						}
						value={
							isProfileLoading
								? undefined
								: levelInfo
									? t(`onboarding:level.options.${levelInfo.id}.name` as never)
									: t("app:settings.common.notSet")
						}
						onClick={() => setActiveSheet("level")}
					/>
					<SettingsRow
						icon={<ClockIcon className="size-[19px]" />}
						label={t("app:settings.rows.dailyStudyTime")}
						value={
							isProfileLoading
								? undefined
								: t("app:settings.personalizationSection.dailyGoals.short", {
										minutes: dailyGoalMinutes,
									})
						}
						onClick={() => setActiveSheet("dailyGoal")}
					/>
					<SettingsRow
						icon={<TargetIcon className="size-[19px]" />}
						label={t("app:settings.rows.learningGoal")}
						value={
							isProfileLoading
								? undefined
								: goalInfo
									? t(
											`app:settings.personalizationSection.goals.${goalInfo.id}` as never,
										)
									: t("app:settings.common.notSet")
						}
						onClick={() => setActiveSheet("goal")}
					/>
					<SettingsRow
						icon={<ZapIcon className="size-[19px]" />}
						label={t("app:settings.rows.focusAreas")}
						value={
							isProfileLoading
								? undefined
								: formatSelectionCount(focusAreas.length)
						}
						onClick={() => setActiveSheet("focusAreas")}
					/>
					<SettingsRow
						icon={<BookmarkIcon className="size-[19px]" />}
						label={t("app:settings.rows.interests")}
						value={
							isProfileLoading
								? undefined
								: formatSelectionCount(interests.length)
						}
						onClick={() => setActiveSheet("interests")}
					/>
					<SettingsRow
						icon={<GlobeIcon className="size-[19px]" />}
						label={t("app:settings.rows.nativeLanguage")}
						valueLeading={
							nativeLangInfo ? (
								<span aria-hidden="true" className="text-base leading-none">
									{nativeLangInfo.flag}
								</span>
							) : null
						}
						value={
							isProfileLoading ? undefined : (
								<span className="capitalize">{nativeLanguageName}</span>
							)
						}
						onClick={() => setActiveSheet("nativeLanguage")}
					/>
				</SettingsGroup>

				{/* App */}
				<SettingsGroup title={t("app:settings.sections.app")}>
					<SettingsRow
						icon={<LanguagesIcon className="size-[19px]" />}
						label={t("app:settings.rows.language")}
						value={languageNames[uiLanguage]}
						onClick={() => setActiveSheet("uiLanguage")}
					/>
					<SettingsRow
						icon={<HeadphonesIcon className="size-[19px]" />}
						label={t("app:settings.rows.aiVoice")}
						valueLeading={
							currentVoice ? (
								<span aria-hidden="true" className="text-base leading-none">
									{currentVoice.flag}
								</span>
							) : null
						}
						value={currentVoice?.name}
						onClick={() => setVoicesOpen(true)}
					/>
					<SettingsRow
						icon={<MapPin className="size-[18px]" />}
						label={t("app:settings.rows.timezone")}
						value={
							isProfileLoading
								? undefined
								: formatTimezoneShort(currentTimezone)
						}
						onClick={() => setActiveSheet("timezone")}
					/>
				</SettingsGroup>

				{/* Support */}
				<SettingsGroup title={t("app:settings.sections.support")}>
					<SettingsRow
						icon={<MessagePlusIcon className="size-[19px]" />}
						label={t("app:settings.rows.feedback")}
						onClick={() => setFeedbackOpen(true)}
					/>
					<SettingsRow
						icon={<LifeBuoyIcon className="size-[19px]" />}
						label={t("app:settings.rows.contactSupport")}
						onClick={() => navigate({ to: "/contact" })}
					/>
				</SettingsGroup>

				{/* Sign out & Delete */}
				<SettingsGroup>
					<SettingsRow
						icon={<LogOutIcon className="size-[19px]" />}
						label={t("app:settings.signOut")}
						onClick={handleSignOut}
						isLoading={isSigningOut}
						showChevron={false}
					/>
					<SettingsRow
						icon={<TrashIcon className="size-[19px]" />}
						label={t("app:settings.rows.deleteAccount")}
						onClick={() => setDeleteDialogOpen(true)}
						destructive
						showChevron={false}
					/>
				</SettingsGroup>

				{/* Legal footer */}
				<footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-[#8892A4] text-xs">
					<Link
						to="/privacy"
						className="transition-colors hover:text-[#172033]"
					>
						{t("app:settings.footer.privacyPolicy")}
					</Link>
					<Link to="/terms" className="transition-colors hover:text-[#172033]">
						{t("app:settings.footer.termsOfService")}
					</Link>
					<Link to="/refund" className="transition-colors hover:text-[#172033]">
						{t("app:settings.footer.refundPolicy")}
					</Link>
				</footer>
			</div>

			{/* Profile & Account Sheets */}
			<ProfileSheet
				open={activeSheet === "profile"}
				onOpenChange={(open) => setActiveSheet(open ? "profile" : null)}
			/>
			<DeleteAccountDialog
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
			/>

			{/* Plan & Usage Sheets */}
			{capabilities.billing ? (
				<>
					<PlanSheet
						open={activeSheet === "plan"}
						onOpenChange={(open) => setActiveSheet(open ? "plan" : null)}
					/>
					<UsageSheet
						open={activeSheet === "usage"}
						onOpenChange={(open) => setActiveSheet(open ? "usage" : null)}
						limits={usageLimits}
						isLoading={isLoadingUsageLimits}
					/>
				</>
			) : null}

			{/* Learning Pickers */}
			<OptionPickerSheet
				open={activeSheet === "level"}
				onOpenChange={(open) => setActiveSheet(open ? "level" : null)}
				title={t("app:settings.rows.englishLevel")}
				options={levelOptions}
				selected={profile?.level ? [profile.level] : []}
				onSelectSingle={(level) => updateProfileMutation.mutate({ level })}
			/>

			<OptionPickerSheet
				open={activeSheet === "dailyGoal"}
				onOpenChange={(open) => setActiveSheet(open ? "dailyGoal" : null)}
				title={t("app:settings.personalizationSection.dailyLearningGoal")}
				options={dailyGoalOptions}
				selected={[String(dailyGoalMinutes)]}
				onSelectSingle={(value) =>
					updateProfileMutation.mutate({ dailyGoal: Number(value) })
				}
			/>

			<OptionPickerSheet
				open={activeSheet === "goal"}
				onOpenChange={(open) => setActiveSheet(open ? "goal" : null)}
				title={t("app:settings.personalizationSection.learningGoal")}
				options={goalOptions}
				selected={profile?.goal ? [profile.goal] : []}
				onSelectSingle={(goal) => updateProfileMutation.mutate({ goal })}
			/>

			<OptionPickerSheet
				open={activeSheet === "focusAreas"}
				onOpenChange={(open) => setActiveSheet(open ? "focusAreas" : null)}
				title={t("app:settings.personalizationSection.focusAreasLabel")}
				options={focusAreaOptions}
				selected={focusAreas}
				multiple
				isSaving={updateProfileMutation.isPending}
				onSaveMultiple={(next) => {
					if (next.length === 0) {
						toast.error(
							t("app:settings.personalizationSection.toasts.focusAreaRequired"),
						);
						return;
					}
					updateProfileMutation.mutate(
						{ focusAreas: next },
						{ onSuccess: () => setActiveSheet(null) },
					);
				}}
			/>

			<OptionPickerSheet
				open={activeSheet === "interests"}
				onOpenChange={(open) => setActiveSheet(open ? "interests" : null)}
				title={t("app:settings.personalizationSection.interestsLabel")}
				options={interestOptions}
				selected={interests}
				multiple
				isSaving={updateProfileMutation.isPending}
				onSaveMultiple={(next) => {
					updateProfileMutation.mutate(
						{ interests: next },
						{ onSuccess: () => setActiveSheet(null) },
					);
				}}
			/>

			<OptionPickerSheet
				open={activeSheet === "nativeLanguage"}
				onOpenChange={(open) => setActiveSheet(open ? "nativeLanguage" : null)}
				title={t("app:settings.personalizationSection.nativeLanguage")}
				options={nativeLanguageOptions}
				selected={profile?.nativeLanguage ? [profile.nativeLanguage] : []}
				searchable
				onSelectSingle={(nativeLanguage) =>
					updateProfileMutation.mutate({ nativeLanguage })
				}
			/>

			{/* App Pickers */}
			<OptionPickerSheet
				open={activeSheet === "uiLanguage"}
				onOpenChange={(open) => setActiveSheet(open ? "uiLanguage" : null)}
				title={t("app:settings.rows.language")}
				options={uiLanguageOptions}
				selected={[uiLanguage]}
				searchable
				onSelectSingle={(code) => {
					changeLanguage(code as SupportedLanguage);
					setUiLanguage(code as SupportedLanguage);
				}}
			/>

			<OptionPickerSheet
				open={activeSheet === "timezone"}
				onOpenChange={(open) => setActiveSheet(open ? "timezone" : null)}
				title={t("app:settings.profile.timezoneLabel")}
				description={t("app:settings.profile.timezoneDetected", {
					timezone: detectedTimezone,
				})}
				options={timezoneOptions}
				selected={[currentTimezone]}
				searchable
				searchPlaceholder={t("app:settings.profile.searchTimezone")}
				headerSlot={
					currentTimezone !== detectedTimezone ? (
						<button
							type="button"
							onClick={() => {
								updateProfileMutation.mutate({ timezone: detectedTimezone });
								setActiveSheet(null);
							}}
							className="flex w-full cursor-pointer items-center justify-center rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 font-medium text-[#0062CC] text-xs transition-colors hover:bg-[#E1F1FF]"
						>
							{t("app:settings.profile.useDetectedTimezone", {
								timezone: detectedTimezone.replaceAll("_", " "),
							})}
						</button>
					) : null
				}
				onSelectSingle={(timezone) =>
					updateProfileMutation.mutate({ timezone })
				}
			/>

			{/* Shared App Dialogs */}
			<VoicesDialog open={voicesOpen} onOpenChange={setVoicesOpen} />
			<FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
		</div>
	);
}
