import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import { type SelectOption, SelectSheet } from "@/components/ui/select-sheet";
import { UserAvatar } from "@/components/user-avatar";
import { authClient } from "@/lib/auth-client";
import { getDeviceTimezone } from "@/lib/date";
import {
	DAILY_GOALS,
	FOCUS_AREAS,
	GOALS,
	INTERESTS,
	LANGUAGES,
	LEVELS,
} from "@/lib/onboarding-options";
import { openLegalPage } from "@/lib/open-on-web";
import { signOut } from "@/lib/social-auth";
import { useThemeColors } from "@/lib/theme";
import { confirmAction, showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/lib/trpc";
import { AppInfoFooter } from "@/screens/settings/components/app-info-footer";
import { AppearancePicker } from "@/screens/settings/components/appearance-picker";
import { DeleteAccountDialog } from "@/screens/settings/components/delete-account-dialog";
import {
	SettingsGroup,
	SettingsRow,
} from "@/screens/settings/components/settings-list";
import { TutorPreference } from "@/screens/settings/components/tutor-preference";
import { useAvatarUpload } from "@/screens/settings/use-avatar-upload";

const SUPPORT_EMAIL = "support@english.now";

type Field = "nativeLanguage" | "level" | "goal" | "interests" | "focusAreas";

const LANGUAGE_OPTIONS: SelectOption[] = LANGUAGES.map((lang) => ({
	id: lang.id,
	label: lang.name,
	flag: lang.flag,
}));
const LEVEL_OPTIONS: SelectOption[] = LEVELS.map((level) => ({
	id: level.id,
	label: level.name,
	flag: level.emoji,
}));
const GOAL_OPTIONS: SelectOption[] = GOALS.map((goal) => ({
	id: goal.id,
	label: goal.name,
	icon: goal.icon,
}));
const INTEREST_OPTIONS: SelectOption[] = INTERESTS.map((interest) => ({
	id: interest.id,
	label: interest.name,
	icon: interest.icon,
}));
const FOCUS_OPTIONS: SelectOption[] = FOCUS_AREAS.map((area) => ({
	id: area.id,
	label: area.name,
	icon: area.icon,
}));

function labelFor(options: SelectOption[], id: string | null | undefined) {
	return options.find((option) => option.id === id)?.label;
}

function countLabel(count: number) {
	return count === 0 ? "None" : `${count} selected`;
}

export function Settings() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const colors = useThemeColors();
	const { data: session } = authClient.useSession();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const avatar = useAvatarUpload();
	const [openField, setOpenField] = useState<Field | null>(null);
	const [showDeleteDialog, setShowDeleteDialog] = useState(false);
	const [isSigningOut, setIsSigningOut] = useState(false);

	const user = session?.user;
	const nativeLanguage = profile?.nativeLanguage ?? "";
	const language = LANGUAGES.find((lang) => lang.id === nativeLanguage);
	const interests = profile?.interests ?? [];
	const focusAreas = profile?.focusAreas ?? [];
	const dailyGoal = profile?.dailyGoal || 5;
	const dailyGoalLabel = DAILY_GOALS.find(
		(goal) => goal.minutes === dailyGoal,
	)?.label;
	const timezone = profile?.timezone || getDeviceTimezone();
	const isPro = profile?.subscription.isPro ?? false;

	const updateMutation = useMutation(
		trpc.profile.updateProfile.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				});
			},
			onError: () => {
				showMessage("Failed to update settings");
			},
		}),
	);

	const sheets: Record<
		Field,
		{
			title: string;
			options: SelectOption[];
			selected: string[];
			multiple?: boolean;
			onSubmit: (next: string[]) => void;
		}
	> = {
		nativeLanguage: {
			title: "Native Language",
			options: LANGUAGE_OPTIONS,
			selected: nativeLanguage ? [nativeLanguage] : [],
			onSubmit: ([value]) =>
				value && updateMutation.mutate({ nativeLanguage: value }),
		},
		level: {
			title: "English Level",
			options: LEVEL_OPTIONS,
			selected: profile?.level ? [profile.level] : [],
			onSubmit: ([value]) => value && updateMutation.mutate({ level: value }),
		},
		goal: {
			title: "Learning Goal",
			options: GOAL_OPTIONS,
			selected: profile?.goal ? [profile.goal] : [],
			onSubmit: ([value]) => value && updateMutation.mutate({ goal: value }),
		},
		interests: {
			title: "Interests",
			options: INTEREST_OPTIONS,
			selected: interests,
			multiple: true,
			onSubmit: (next) => updateMutation.mutate({ interests: next }),
		},
		focusAreas: {
			title: "Focus Areas",
			options: FOCUS_OPTIONS,
			selected: focusAreas,
			multiple: true,
			onSubmit: (next) => {
				if (next.length === 0) {
					showMessage("You need at least one focus area");
					return;
				}
				updateMutation.mutate({ focusAreas: next });
			},
		},
	};
	const activeSheet = openField ? sheets[openField] : null;

	const handleSignOut = async () => {
		const confirmed = await confirmAction({
			title: "Sign out?",
			confirmLabel: "Sign Out",
			destructive: true,
		});
		if (!confirmed) return;
		setIsSigningOut(true);
		await signOut();
		setIsSigningOut(false);
	};

	return (
		<SafeAreaView className="flex-1 bg-canvas" edges={["top"]}>
			<View className="flex-row items-center justify-between px-4 pt-2 pb-3">
				<Pressable
					onPress={() => router.back()}
					accessibilityRole="button"
					accessibilityLabel="Back"
					hitSlop={8}
					className="size-11 items-center justify-center rounded-full bg-surface active:opacity-70"
				>
					<Ionicons name="arrow-back" size={22} color={colors.ink} />
				</Pressable>
				<Text
					className="font-semibold text-ink text-lg"
					accessibilityRole="header"
				>
					Settings
				</Text>
				<View className="size-11" />
			</View>

			<ScrollView
				contentContainerClassName="gap-6 px-4 pt-2"
				contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
			>
				<SettingsGroup title="Personal">
					<SettingsRow
						icon="camera-outline"
						label="Photo"
						onPress={avatar.pickAvatar}
						isLoading={avatar.isUploading}
						leading={
							<UserAvatar
								name={user?.name}
								image={avatar.preview || user?.image}
								size={32}
							/>
						}
					/>
					<SettingsRow
						icon="person-outline"
						label="Full name"
						value={user?.name}
						onPress={() => router.push("/settings/name")}
					/>
					<SettingsRow icon="at" label="Email" value={user?.email} />
					<SettingsRow
						icon="globe-outline"
						label="Native language"
						value={language?.name ?? "Not set"}
						leading={
							language ? <Text className="text-lg">{language.flag}</Text> : null
						}
						onPress={() => setOpenField("nativeLanguage")}
					/>
				</SettingsGroup>

				<TutorPreference preferredTutorId={profile?.preferredTutorId} />

				<SettingsGroup title="Learning">
					<SettingsRow
						icon="school-outline"
						label="English level"
						value={labelFor(LEVEL_OPTIONS, profile?.level) ?? "Not set"}
						onPress={() => setOpenField("level")}
					/>
					<SettingsRow
						icon="flag-outline"
						label="Learning goal"
						value={labelFor(GOAL_OPTIONS, profile?.goal) ?? "Not set"}
						onPress={() => setOpenField("goal")}
					/>
					<SettingsRow
						icon="timer-outline"
						label="Daily goal"
						value={`${dailyGoal} min${dailyGoalLabel ? ` · ${dailyGoalLabel}` : ""}`}
						onPress={() => router.push("/daily-goal")}
					/>
					<SettingsRow
						icon="locate-outline"
						label="Focus areas"
						value={countLabel(focusAreas.length)}
						onPress={() => setOpenField("focusAreas")}
					/>
					<SettingsRow
						icon="heart-outline"
						label="Interests"
						value={countLabel(interests.length)}
						onPress={() => setOpenField("interests")}
					/>
					<SettingsRow
						icon="time-outline"
						label="Timezone"
						value={timezone.split("/").pop()?.replaceAll("_", " ")}
						onPress={() => router.push("/settings/timezone")}
					/>
				</SettingsGroup>

				<AppearancePicker />

				<SettingsGroup title="Subscription">
					<SettingsRow
						icon="flash-outline"
						label="Plan & usage"
						value={isPro ? "Pro" : "Free"}
						onPress={() => router.push("/settings/billing")}
					/>
				</SettingsGroup>

				<SettingsGroup title="Support">
					<SettingsRow
						icon="chatbubble-ellipses-outline"
						label="Contact support"
						onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
					/>
					<SettingsRow
						icon="document-text-outline"
						label="Terms of Service"
						onPress={() => openLegalPage("terms")}
					/>
					<SettingsRow
						icon="shield-checkmark-outline"
						label="Privacy Policy"
						onPress={() => openLegalPage("privacy")}
					/>
				</SettingsGroup>

				<SettingsGroup>
					<SettingsRow
						icon="log-out-outline"
						label="Sign out"
						onPress={handleSignOut}
						isLoading={isSigningOut}
						showChevron={false}
					/>
					<SettingsRow
						icon="trash-outline"
						label="Delete account"
						onPress={() => setShowDeleteDialog(true)}
						destructive
						showChevron={false}
					/>
				</SettingsGroup>
				<AppInfoFooter userId={user?.id} />
			</ScrollView>

			<SelectSheet
				visible={activeSheet !== null}
				title={activeSheet?.title ?? ""}
				options={activeSheet?.options ?? []}
				selected={activeSheet?.selected ?? []}
				multiple={activeSheet?.multiple}
				onClose={() => setOpenField(null)}
				onSubmit={(next) => activeSheet?.onSubmit(next)}
			/>
			<DeleteAccountDialog
				visible={showDeleteDialog}
				onClose={() => setShowDeleteDialog(false)}
			/>
		</SafeAreaView>
	);
}
