import {
	changeLanguage,
	getCurrentLanguage,
	languageNames,
	type SupportedLanguage,
	supportedLanguages,
	useTranslation,
} from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FeedbackDialog } from "@/components/app/feedback-dialog";
import { PanelGroup } from "@/components/dashboard/home/shared";
import VoicesDialog from "@/components/dashboard/voices-dialog";
import {
	FOCUS_AREAS,
	INTERESTS,
	LANGUAGES,
} from "@/components/onboarding/onboarding-data";
import { ProfileIdentity } from "@/components/profile/identity";
import { PlanSheet, UsageSheet } from "@/components/settings/billing-sheet";
import {
	DeleteAccountDialog,
	ProfileSheet,
} from "@/components/settings/profile-sheet";
import {
	OptionPickerSheet,
	type PickerOption,
	SettingsRow,
} from "@/components/settings/settings-primitives";
import { StudyPlanRows } from "@/components/settings/study-plan-rows";
import { TutorPreference } from "@/components/settings/tutor-preference";
import { useUpdateProfile } from "@/components/settings/use-update-profile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { SUPPORT_EMAIL } from "@/utils/seo";
import { useTRPC } from "@/utils/trpc";
import { VOICE_OPTIONS } from "@/utils/voice";

const VALID_TABS = ["profile", "learning", "billing"] as const;
type SettingsTab = (typeof VALID_TABS)[number];

type ActiveSheet =
	| "profile"
	| "plan"
	| "usage"
	| "focusAreas"
	| "interests"
	| "nativeLanguage"
	| "uiLanguage"
	| "timezone"
	| null;

const TIMEZONE_OPTIONS =
	typeof Intl.supportedValuesOf === "function"
		? Intl.supportedValuesOf("timeZone")
		: ["UTC"];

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
});

function RouteComponent() {
	const navigate = useNavigate();
	const trpc = useTRPC();
	const { i18n, t } = useTranslation(["app", "common"]);
	const { tab } = Route.useSearch();
	const capabilities = useCapabilities();

	const { session: initialSession } = Route.useRouteContext();
	const { data: session } = authClient.useSession();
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
		const frame = requestAnimationFrame(() => {
			document
				.getElementById(`settings-${tab}`)
				?.scrollIntoView({ block: "start" });
		});
		return () => cancelAnimationFrame(frame);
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

	const updateProfileMutation = useUpdateProfile();
	const savePreference = (
		change: Parameters<typeof updateProfileMutation.mutate>[0],
	) => {
		updateProfileMutation.mutate(change, {
			onSuccess: () =>
				setActiveSheet((current) => (current === activeSheet ? null : current)),
		});
	};
	const user = session?.user ?? initialSession.user;
	const joined = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(user.createdAt));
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

	const nativeLangInfo = LANGUAGES.find(
		(item) => item.id === profile?.nativeLanguage,
	);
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
					toast.error(t("common:errors.networkError"));
				},
			},
		});
	};

	const formatSelection = (selected: string[], options: PickerOption[]) => {
		if (!selected.length) return t("app:settings.common.none");
		const labels = selected.map(
			(id) => options.find((option) => option.id === id)?.label ?? id,
		);
		return new Intl.ListFormat(i18n.resolvedLanguage, { type: "unit" }).format(
			labels,
		);
	};
	const practiceLimit = usageLimits?.conversation;
	const usageValue =
		practiceLimit?.remaining != null && practiceLimit.limit != null ? (
			<span className="inline-flex flex-wrap items-baseline gap-x-2">
				{t("app:settings.billingSection.usage.aiPractice")}
				<span className="text-[#5B6478] text-[13px] tabular-nums">
					{t("app:settings.billingSection.usage.left", {
						remaining: practiceLimit.remaining,
						limit: practiceLimit.limit,
					})}
				</span>
			</span>
		) : (
			t("app:home.recent.viewAll")
		);
	const loadingValue = <Skeleton className="h-4 w-24 max-w-full" />;

	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-7 px-4 pt-4 pb-12 text-[#172033] md:gap-8 md:pt-6">
			<h1 className="font-geist-serif text-3xl leading-[1.1] tracking-[-0.03em] sm:text-4xl">
				{t("app:settings.title")}
			</h1>

			<PanelGroup id="settings-profile" title={t("app:settings.profile.title")}>
				<ProfileIdentity
					user={user}
					detail={t("app:profile.memberSince", { date: joined })}
					action={
						<Button
							type="button"
							variant="outline"
							onClick={() => setActiveSheet("profile")}
							className="cursor-pointer rounded-[10px] border-[rgba(23,32,51,0.14)]"
						>
							{t("common:actions.edit")}
							<span className="sr-only">{t("app:settings.profile.title")}</span>
						</Button>
					}
				/>
				<SettingsRow
					label={t("app:settings.profile.emailLabel")}
					value={user.email}
				/>
				{capabilities.billing && (
					<div
						id="settings-billing"
						className="scroll-mt-20 divide-y divide-[rgba(23,32,51,0.08)] lg:scroll-mt-8"
					>
						<SettingsRow
							label={t("app:settings.rows.plan")}
							value={isProfileLoading ? loadingValue : planValue}
							onClick={() => setActiveSheet("plan")}
						/>
						<SettingsRow
							label={t("app:settings.rows.usage")}
							value={
								isLoadingUsageLimits
									? loadingValue
									: isPro
										? t("app:settings.billingSection.unlimited")
										: usageValue
							}
							onClick={() => setActiveSheet("usage")}
						/>
					</div>
				)}
			</PanelGroup>

			<TutorPreference
				preferredTutorId={profile?.preferredTutorId}
				isLoading={isProfileLoading}
			/>

			<PanelGroup
				id="settings-learning"
				title={t("app:settings.sections.learning")}
			>
				<StudyPlanRows />
				<SettingsRow
					label={t("app:settings.rows.focusAreas")}
					value={
						isProfileLoading
							? loadingValue
							: formatSelection(focusAreas, focusAreaOptions)
					}
					onClick={() => setActiveSheet("focusAreas")}
					disabled={isProfileLoading}
				/>
				<SettingsRow
					label={t("app:settings.rows.interests")}
					value={
						isProfileLoading
							? loadingValue
							: formatSelection(interests, interestOptions)
					}
					onClick={() => setActiveSheet("interests")}
					disabled={isProfileLoading}
				/>
				<SettingsRow
					label={t("app:settings.rows.nativeLanguage")}
					value={
						isProfileLoading ? (
							loadingValue
						) : (
							<span className="capitalize">{nativeLanguageName}</span>
						)
					}
					onClick={() => setActiveSheet("nativeLanguage")}
				/>
			</PanelGroup>

			<PanelGroup title={t("app:settings.sections.app")}>
				<SettingsRow
					label={t("app:settings.rows.language")}
					value={languageNames[uiLanguage]}
					onClick={() => setActiveSheet("uiLanguage")}
				/>
				<SettingsRow
					label={t("app:settings.rows.aiVoice")}
					value={
						isProfileLoading
							? loadingValue
							: (currentVoice?.name ?? t("app:settings.common.notSet"))
					}
					onClick={() => setVoicesOpen(true)}
				/>
				<SettingsRow
					label={t("app:settings.rows.timezone")}
					value={
						isProfileLoading
							? loadingValue
							: formatTimezoneShort(currentTimezone)
					}
					onClick={() => setActiveSheet("timezone")}
				/>
			</PanelGroup>

			<PanelGroup title={t("app:settings.sections.support")}>
				<SettingsRow
					label={t("app:settings.rows.feedback")}
					onClick={() => setFeedbackOpen(true)}
				/>
				<SettingsRow
					label={t("app:settings.rows.contactSupport")}
					href={`mailto:${SUPPORT_EMAIL}`}
				/>
			</PanelGroup>

			<PanelGroup title={t("app:settings.account")}>
				<div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
					<span className="min-w-0 text-[#5B6478] text-sm [overflow-wrap:anywhere]">
						{user.email}
					</span>
					<Button
						type="button"
						variant="outline"
						onClick={handleSignOut}
						disabled={isSigningOut}
						className="cursor-pointer rounded-[10px] border-[rgba(23,32,51,0.14)]"
					>
						{isSigningOut && <Loader2 className="size-4 animate-spin" />}
						{t("common:auth.signOut")}
					</Button>
				</div>
				<div className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
					<div className="min-w-0 flex-1 basis-40 text-sm">
						<p className="font-medium">
							{t("app:settings.rows.deleteAccount")}
						</p>
						<p className="mt-0.5 text-[#5B6478] text-[13px]">
							{t("app:settings.profile.deleteDescription")}
						</p>
					</div>
					<Button
						type="button"
						variant="outline"
						className="cursor-pointer rounded-[10px] border-red-200 text-red-700 hover:bg-red-50 hover:text-red-700"
						onClick={() => setDeleteDialogOpen(true)}
					>
						{t("app:settings.profile.deleteButton")}
					</Button>
				</div>
			</PanelGroup>
			{/* Legal footer */}
			<footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-[#5B6478] text-xs">
				<Link to="/privacy" className="transition-colors hover:text-[#172033]">
					{t("app:settings.footer.privacyPolicy")}
				</Link>
				<Link to="/terms" className="transition-colors hover:text-[#172033]">
					{t("app:settings.footer.termsOfService")}
				</Link>
				<Link to="/refund" className="transition-colors hover:text-[#172033]">
					{t("app:settings.footer.refundPolicy")}
				</Link>
			</footer>

			{/* Profile & Account Sheets */}
			<ProfileSheet
				user={user}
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
					savePreference({ focusAreas: next });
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
					savePreference({ interests: next });
				}}
			/>

			<OptionPickerSheet
				open={activeSheet === "nativeLanguage"}
				onOpenChange={(open) => setActiveSheet(open ? "nativeLanguage" : null)}
				title={t("app:settings.personalizationSection.nativeLanguage")}
				options={nativeLanguageOptions}
				selected={profile?.nativeLanguage ? [profile.nativeLanguage] : []}
				searchable
				isSaving={updateProfileMutation.isPending}
				onSelectSingle={(nativeLanguage) => savePreference({ nativeLanguage })}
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
					setActiveSheet(null);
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
								savePreference({ timezone: detectedTimezone });
							}}
							disabled={updateProfileMutation.isPending}
							className="flex w-full cursor-pointer items-center justify-center rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 font-medium text-[#0062CC] text-xs transition-colors hover:bg-[#E1F1FF]"
						>
							{t("app:settings.profile.useDetectedTimezone", {
								timezone: detectedTimezone.replaceAll("_", " "),
							})}
						</button>
					) : null
				}
				isSaving={updateProfileMutation.isPending}
				onSelectSingle={(timezone) => savePreference({ timezone })}
			/>

			{/* Shared App Dialogs */}
			<VoicesDialog open={voicesOpen} onOpenChange={setVoicesOpen} />
			<FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
		</div>
	);
}
