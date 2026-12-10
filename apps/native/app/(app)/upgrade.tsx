import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { usePreventRemove, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
	ActivityIndicator,
	Platform,
	Pressable,
	ScrollView,
	Text,
	View,
} from "react-native";
import Purchases, {
	INTRO_ELIGIBILITY_STATUS,
	PURCHASES_ERROR_CODE,
	type PurchasesError,
	type PurchasesPackage,
} from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { openLegalPage } from "@/lib/open-on-web";
import {
	hasNativeEntitlement,
	refreshNativeSubscription,
	useNativeBillingAvailable,
	withRevenueCat,
} from "@/lib/revenuecat";
import { SERIF_FONT, useThemeColors } from "@/lib/theme";
import { queryClient, trpc } from "@/lib/trpc";

function duration(iso: string | null | undefined) {
	const match = iso?.match(/^P(\d+)([DWMY])$/);
	if (!match) return null;
	const amount = Number(match[1]);
	const unit = { D: "day", W: "week", M: "month", Y: "year" }[match[2]];
	return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

function planName(pkg: PurchasesPackage) {
	switch (pkg.product.subscriptionPeriod) {
		case "P1Y":
			return "Yearly";
		case "P1M":
			return "Monthly";
		case "P3M":
			return "Every 3 months";
		default:
			return pkg.product.title;
	}
}

function trialLength(pkg: PurchasesPackage, eligible: boolean) {
	const { introPrice, defaultOption } = pkg.product;
	if (Platform.OS === "ios" && eligible && introPrice?.price === 0)
		return duration(introPrice.period);
	if (Platform.OS === "android" && !defaultOption?.introPhase)
		return duration(defaultOption?.freePhase?.billingPeriod.iso8601);
	return null;
}

export default function UpgradeScreen() {
	const router = useRouter();
	const colors = useThemeColors();
	const { data: session } = authClient.useSession();
	const userId = session?.user.id ?? "";
	const available = useNativeBillingAvailable();
	const {
		data: subscription,
		isError: subscriptionError,
		refetch: refetchSubscription,
	} = useQuery(trpc.profile.getBillingStatus.queryOptions());
	const isPro = subscription?.isPro === true;
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [action, setAction] = useState<
		"purchase" | "restore" | "redeem" | "sync" | null
	>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [needsSync, setNeedsSync] = useState(false);
	const busy = useRef(false);
	const tracked = useRef<string | null>(null);
	usePreventRemove(action !== null);

	const plans = useQuery({
		queryKey: ["native-paywall", userId],
		enabled: available && !!userId && !!subscription && !isPro,
		retry: false,
		queryFn: () =>
			withRevenueCat(userId, async () => {
				const current = (await Purchases.getOfferings()).current;
				const packages =
					current?.availablePackages.filter(
						({ product }) => !!duration(product.subscriptionPeriod),
					) ?? [];
				const eligibilities =
					Platform.OS === "ios"
						? await Purchases.checkTrialOrIntroductoryPriceEligibility(
								packages
									.filter(({ product }) => product.introPrice?.price === 0)
									.map(({ product }) => product.identifier),
							).catch(
								() =>
									({}) as Awaited<
										ReturnType<
											typeof Purchases.checkTrialOrIntroductoryPriceEligibility
										>
									>,
							)
						: {};
				if (
					current &&
					packages.length &&
					tracked.current !== current.identifier
				) {
					tracked.current = current.identifier;
					void Purchases.trackCustomPaywallImpression({
						paywallId: "native_pro",
						offering: current,
					}).catch(() => undefined);
				}
				return packages.map((pkg) => ({
					pkg,
					trial: trialLength(
						pkg,
						eligibilities[pkg.product.identifier]?.status ===
							INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
					),
				}));
			}),
	});
	const options = plans.data ?? [];
	const selected =
		options.find(({ pkg }) => pkg.identifier === selectedId) ??
		options.find(({ pkg }) => pkg.product.subscriptionPeriod === "P1Y") ??
		options[0];

	async function run(nextAction: NonNullable<typeof action>) {
		if (busy.current || !available || !userId || isPro) return;
		busy.current = true;
		setAction(nextAction);
		setMessage(null);
		try {
			if (nextAction === "redeem") {
				await withRevenueCat(userId, () =>
					Purchases.presentCodeRedemptionSheet(),
				);
				return;
			}
			if (nextAction === "purchase") {
				if (!selected) throw new Error("Choose a plan to continue.");
				const latest = await queryClient.fetchQuery({
					...trpc.profile.getBillingStatus.queryOptions(),
					staleTime: 0,
					retry: false,
				});
				if (latest.isPro) return;
				await withRevenueCat(userId, async () => {
					const current = await Purchases.getCustomerInfo();
					if (!hasNativeEntitlement(current))
						await Purchases.purchasePackage(selected.pkg);
				});
				setNeedsSync(true);
			}
			const restored =
				nextAction === "restore"
					? await withRevenueCat(userId, () => Purchases.restorePurchases())
					: null;
			if (restored && hasNativeEntitlement(restored)) setNeedsSync(true);
			const verified = await refreshNativeSubscription(userId);
			if (!verified.isPro) {
				setMessage(
					restored && !hasNativeEntitlement(restored)
						? "No active purchases were found for this store account."
						: "Your purchase is still being verified. Check your access again in a moment.",
				);
			}
		} catch (error) {
			const storeError = error as Partial<PurchasesError> | undefined;
			if (storeError?.userCancelled) return;
			if (storeError?.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) {
				setNeedsSync(true);
				setMessage(
					"Your payment is pending with the store. Check your access once it completes.",
				);
			} else {
				setMessage(
					storeError?.message ??
						"The store is unavailable right now. Try again shortly.",
				);
			}
		} finally {
			busy.current = false;
			setAction(null);
		}
	}

	const close = () =>
		router.canGoBack() ? router.back() : router.replace("/settings/billing");
	const storeName = Platform.OS === "ios" ? "App Store" : "Google Play";
	return (
		<SafeAreaView className="flex-1 bg-canvas">
			<View className="mx-auto w-full max-w-xl flex-1">
				<View className="flex-row items-center justify-between px-5 py-2">
					<Pressable
						onPress={close}
						disabled={!!action}
						accessibilityRole="button"
						accessibilityLabel="Close paywall"
						className="size-11 items-center justify-center rounded-full border border-line bg-surface active:opacity-70"
					>
						<Ionicons name="close" size={22} color={colors.ink} />
					</Pressable>
					{available && !isPro ? (
						<View className="flex-row items-center gap-4">
							{Platform.OS === "ios" ? (
								<TextAction
									label="Redeem code"
									disabled={!!action}
									onPress={() => void run("redeem")}
								/>
							) : null}
							<TextAction
								label="Restore purchases"
								disabled={!!action}
								onPress={() => void run("restore")}
							/>
						</View>
					) : null}
				</View>
				<ScrollView
					contentContainerClassName="px-5 pb-6 pt-4"
					showsVerticalScrollIndicator={false}
				>
					<View className="mb-7 overflow-hidden rounded-3xl bg-[#13264E] px-6 py-7">
						<View className="mb-4 size-10 items-center justify-center rounded-xl bg-white/10">
							<Ionicons name="sparkles-outline" size={20} color="#ADCAFF" />
						</View>
						<Text className="font-semibold text-[#ADCAFF] text-sm">
							english.now Pro
						</Text>
						<Text
							accessibilityRole="header"
							className="mt-2 text-[36px] text-white leading-[42px]"
							style={{ fontFamily: SERIF_FONT }}
						>
							Build confidence in English.
						</Text>
						<Text className="mt-3 text-[#C5D6F6] text-base leading-6">
							Unlimited AI practice, full lessons, and feedback that helps you
							improve.
						</Text>
					</View>
					{isPro ? (
						<Text
							accessibilityRole="header"
							className="font-semibold text-ink text-lg"
						>
							Pro is active on your account.
						</Text>
					) : null}
					{!isPro &&
					available &&
					!subscriptionError &&
					(plans.isFetching || !subscription) ? (
						<ActivityIndicator
							accessibilityLabel="Loading plans"
							color={colors.accent}
						/>
					) : null}
					{!isPro && available && !subscription && subscriptionError ? (
						<View className="items-start gap-1">
							<Text className="text-ink-muted">
								Couldn’t check your current plan.
							</Text>
							<TextAction
								label="Try again"
								onPress={() => void refetchSubscription()}
							/>
						</View>
					) : null}
					{!isPro && !available ? (
						<Text className="text-ink-muted">
							In-app plans are unavailable in this build.
						</Text>
					) : null}
					{!isPro &&
					available &&
					subscription &&
					!plans.isFetching &&
					options.length === 0 ? (
						<View className="items-start gap-1">
							<Text className="text-ink-muted">
								{plans.isError
									? "Couldn’t load plans from the store."
									: "There are no plans available for this store right now."}
							</Text>
							<TextAction
								label="Try again"
								onPress={() => void plans.refetch()}
							/>
						</View>
					) : null}
					{!isPro && options.length ? (
						<View accessibilityRole="radiogroup" className="gap-3">
							<Text
								accessibilityRole="header"
								className="mb-1 font-semibold text-ink text-lg"
							>
								Choose your plan
							</Text>
							{options.map(({ pkg, trial }) => {
								const checked = selected?.pkg.identifier === pkg.identifier;
								const cycle = duration(pkg.product.subscriptionPeriod);
								return (
									<Pressable
										key={pkg.identifier}
										accessibilityRole="radio"
										accessibilityState={{ checked, disabled: !!action }}
										disabled={!!action}
										onPress={() => setSelectedId(pkg.identifier)}
										style={{
											borderColor: checked ? colors.accent : colors.lineStrong,
										}}
										className="flex-row items-center gap-3 rounded-2xl border-2 bg-surface px-4 py-4 active:opacity-80"
									>
										<Ionicons
											name={checked ? "checkmark-circle" : "ellipse-outline"}
											size={24}
											color={checked ? colors.accent : colors.inkFaint}
										/>
										<View className="flex-1">
											<Text className="font-semibold text-ink text-lg">
												{planName(pkg)}
											</Text>
											<Text className="mt-0.5 text-ink-muted text-sm">
												{trial ? `${trial} free, then ` : ""}
												{pkg.product.priceString} every {cycle}
											</Text>
										</View>
										{pkg.product.subscriptionPeriod !== "P1M" &&
										pkg.product.pricePerMonthString ? (
											<View className="items-end rounded-xl bg-subtle px-2.5 py-2">
												<Text className="font-semibold text-ink">
													{pkg.product.pricePerMonthString}
												</Text>
												<Text className="text-ink-muted text-xs">
													per month
												</Text>
											</View>
										) : null}
									</Pressable>
								);
							})}
						</View>
					) : null}
				</ScrollView>
				<View className="gap-2 border-line border-t px-5 pt-3 pb-1">
					{message && !isPro ? (
						<Text
							accessibilityLiveRegion="polite"
							className="text-ink-muted text-sm"
						>
							{message}
						</Text>
					) : null}
					{isPro || selected || needsSync || action ? (
						<Pressable
							accessibilityRole="button"
							disabled={!!action}
							onPress={
								isPro ? close : () => void run(needsSync ? "sync" : "purchase")
							}
							className="min-h-14 items-center justify-center rounded-full bg-[#2458D3] px-4 py-3 active:opacity-80 disabled:opacity-60"
						>
							{action ? (
								<ActivityIndicator
									color="white"
									accessibilityLabel="Processing subscription"
								/>
							) : (
								<Text className="text-center font-bold text-base text-white">
									{isPro
										? "Back to learning"
										: needsSync
											? "Check access"
											: selected?.trial
												? "Start free trial"
												: "Subscribe"}
								</Text>
							)}
						</Pressable>
					) : null}
					{selected && !isPro ? (
						<Text className="text-center text-ink-muted text-xs">
							Renews automatically. Cancel anytime in {storeName}.
						</Text>
					) : null}
					<View className="flex-row flex-wrap justify-center gap-x-5">
						<TextAction
							label="Privacy Policy"
							onPress={() => void openLegalPage("privacy")}
						/>
						<TextAction
							label="Terms of Service"
							onPress={() => void openLegalPage("terms")}
						/>
					</View>
				</View>
			</View>
		</SafeAreaView>
	);
}

function TextAction({
	label,
	onPress,
	disabled,
}: {
	label: string;
	onPress: () => void;
	disabled?: boolean;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			className="min-h-11 justify-center active:opacity-70 disabled:opacity-50"
		>
			<Text className="font-medium text-ink-muted text-sm">{label}</Text>
		</Pressable>
	);
}
