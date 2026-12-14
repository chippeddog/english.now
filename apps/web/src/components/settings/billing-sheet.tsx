import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Loader2, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ProgressBar } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import { useCapabilities } from "@/hooks/use-capabilities";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";
import { SettingsSheet } from "./settings-primitives";

export type DailyLimitSummary = {
	isPro: boolean;
	limit: number | null;
	used: number;
	remaining: number | null;
	hasAccess: boolean;
	reason: "pro" | "free_available" | "free_limit_reached";
	latestResourceId: string | null;
};

export type PracticeUsageLimits = {
	isPro: boolean;
	conversation: DailyLimitSummary;
	pronunciation: DailyLimitSummary;
	grammar: DailyLimitSummary;
	lessonStarts: DailyLimitSummary;
	vocabularyAdds: DailyLimitSummary;
	vocabularyReviews: DailyLimitSummary;
};

export function PlanSheet({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { i18n, t } = useTranslation("app");
	const trpc = useTRPC();
	const { openDialog } = useUpgradeDialog();
	const { paddle } = useCapabilities();
	const { data: subscriptionData, isLoading } = useQuery(
		trpc.profile.getBillingStatus.queryOptions(),
	);
	const [isOpeningPortal, setIsOpeningPortal] = useState(false);

	const provider = subscriptionData?.provider;
	const status = subscriptionData?.status;
	const isPro = subscriptionData?.isPro ?? false;

	const storeSettings =
		provider === "app_store"
			? {
					name: "App Store",
					url: "https://apps.apple.com/account/subscriptions",
				}
			: provider === "play_store"
				? {
						name: "Google Play",
						url: "https://play.google.com/store/account/subscriptions",
					}
				: null;

	const handleOpenCustomerPortal = async () => {
		setIsOpeningPortal(true);
		try {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/paddle/customer-portal`,
				{
					method: "POST",
					credentials: "include",
				},
			);
			const data = (await response.json()) as { error?: string; url?: string };

			if (!response.ok || !data.url) {
				throw new Error(
					data.error ?? t("settings.billingSection.errors.createPortalSession"),
				);
			}

			window.location.assign(data.url);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: t("settings.billingSection.errors.openCustomerPortal"),
			);
		} finally {
			setIsOpeningPortal(false);
		}
	};

	const statusBadge = isPro
		? {
				label:
					status === "trialing"
						? t("settings.billingSection.statuses.trial")
						: t("settings.billingSection.statuses.active"),
				className: "bg-[#EEF7FF] text-[#0062CC]",
			}
		: status === "paused"
			? {
					label: t("settings.billingSection.statuses.paused"),
					className: "bg-amber-50 text-amber-700",
				}
			: status === "past_due"
				? {
						label: t("settings.billingSection.statuses.pastDue"),
						className: "bg-red-50 text-red-700",
					}
				: null;

	return (
		<SettingsSheet
			open={open}
			onOpenChange={onOpenChange}
			title={t("settings.billing")}
		>
			{isLoading ? (
				<div className="flex items-center justify-center py-8">
					<Loader2 className="size-5 animate-spin text-[#8892A4]" />
				</div>
			) : (
				<div className="space-y-4 py-1">
					<div className="divide-y divide-[rgba(23,32,51,0.06)] overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-[#F9FAFC]">
						<div className="flex items-center justify-between gap-3 px-4 py-3.5">
							<span className="text-[#5B6478] text-sm">
								{t("settings.billingSection.currentPlan")}
							</span>
							<div className="flex items-center gap-2">
								<span className="font-semibold text-[#172033] text-sm">
									{isPro || status === "paused" || status === "past_due"
										? t("settings.billingSection.pro")
										: t("settings.billingSection.free")}
								</span>
								{statusBadge ? (
									<span
										className={cn(
											"rounded-md px-2 py-0.5 font-semibold text-xs",
											statusBadge.className,
										)}
									>
										{statusBadge.label}
									</span>
								) : null}
							</div>
						</div>

						{subscriptionData?.currentPeriodEnd && isPro ? (
							<div className="flex items-center justify-between gap-3 px-4 py-3.5">
								<span className="text-[#5B6478] text-sm">
									{t("settings.billingSection.nextBillingDate")}
								</span>
								<span className="font-medium text-[#172033] text-sm tabular-nums">
									{new Date(
										subscriptionData.currentPeriodEnd,
									).toLocaleDateString(
										i18n.resolvedLanguage || i18n.language || "en-US",
										{
											year: "numeric",
											month: "long",
											day: "numeric",
										},
									)}
								</span>
							</div>
						) : null}
					</div>

					{!isPro && paddle ? (
						<Button
							type="button"
							variant="gradientBlue"
							onClick={() => {
								onOpenChange(false);
								openDialog();
							}}
							className="h-10 w-full rounded-xl text-sm"
						>
							<Zap className="size-4" />
							{t("nav.upgrade")}
						</Button>
					) : null}

					{storeSettings ? (
						<a
							href={storeSettings.url}
							target="_blank"
							rel="noopener noreferrer"
							className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white font-medium text-[#172033] text-sm transition-colors hover:bg-[#F5F7FA]"
						>
							{t("settings.billingSection.manageInStore", {
								store: storeSettings.name,
							})}
							<ArrowUpRight className="size-4 text-[#5B6478]" />
						</a>
					) : null}

					{paddle && provider === "paddle" && status !== "canceled" ? (
						<div className="space-y-2.5">
							<p className="text-[#5B6478] text-xs leading-relaxed">
								{t("settings.billingSection.manageDescription")}
							</p>
							<Button
								type="button"
								variant="outline"
								onClick={() => void handleOpenCustomerPortal()}
								disabled={isOpeningPortal}
								className="h-10 w-full rounded-xl border-[rgba(23,32,51,0.1)] text-sm"
							>
								{isOpeningPortal ? (
									<Loader2 className="size-4 animate-spin" />
								) : null}
								<span>
									{isOpeningPortal
										? t("settings.billingSection.customerPortalLoading")
										: t("settings.billingSection.customerPortal")}
								</span>
								{!isOpeningPortal ? (
									<ArrowUpRight className="size-4 text-[#5B6478]" />
								) : null}
							</Button>
						</div>
					) : null}
				</div>
			)}
		</SettingsSheet>
	);
}

export function UsageSheet({
	open,
	onOpenChange,
	limits,
	isLoading,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	limits: PracticeUsageLimits | undefined;
	isLoading: boolean;
}) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	const { paddle } = useCapabilities();

	const items: Array<{
		key: keyof Omit<PracticeUsageLimits, "isPro">;
		label: string;
	}> = [
		{
			key: "conversation",
			label: t("settings.billingSection.usage.aiPractice"),
		},
		{
			key: "lessonStarts",
			label: t("settings.billingSection.usage.newLessons"),
		},
		{
			key: "vocabularyAdds",
			label: t("settings.billingSection.usage.vocabularyAdds"),
		},
		{
			key: "vocabularyReviews",
			label: t("settings.billingSection.usage.vocabularyReviews"),
		},
	];

	return (
		<SettingsSheet
			open={open}
			onOpenChange={onOpenChange}
			title={t("settings.billingSection.usage.title")}
			description={t("settings.billingSection.usage.description")}
		>
			{isLoading ? (
				<div className="flex items-center justify-center gap-2 py-8 text-[#5B6478] text-sm">
					<Loader2 className="size-4 animate-spin" />
					{t("settings.billingSection.usage.loading")}
				</div>
			) : !limits ? (
				<p className="py-6 text-center text-[#5B6478] text-sm">
					{t("settings.billingSection.usage.error")}
				</p>
			) : (
				<div className="space-y-4 py-1">
					<div className="divide-y divide-[rgba(23,32,51,0.06)] overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white">
						{items.map((item) => {
							const limit = limits[item.key];
							const isUnlimited =
								limit.limit == null || limit.remaining == null;
							const isExhausted = !isUnlimited && limit.remaining === 0;
							const progressValue = isUnlimited
								? 100
								: Math.max(
										0,
										Math.min(
											100,
											((limit.remaining ?? 0) / Math.max(1, limit.limit ?? 1)) *
												100,
										),
									);

							const badgeLabel = isUnlimited
								? t("settings.billingSection.unlimited")
								: t("settings.billingSection.usage.left", {
										remaining: limit.remaining ?? 0,
										limit: limit.limit ?? 0,
									});

							const detailText = isUnlimited
								? t("settings.billingSection.usage.unlimitedDetail")
								: isExhausted
									? t("settings.billingSection.usage.exhaustedDetail", {
											limit: limit.limit ?? 0,
										})
									: t("settings.billingSection.usage.usedDetail", {
											used: limit.used,
											remaining: limit.remaining ?? 0,
										});

							return (
								<div key={item.key} className="p-3.5">
									<div className="mb-2 flex items-center justify-between gap-3">
										<span className="font-medium text-[#172033] text-sm">
											{item.label}
										</span>
										<span
											className={cn(
												"shrink-0 rounded-md px-2 py-0.5 font-medium text-xs tabular-nums",
												isUnlimited
													? "bg-[#EEF7FF] text-[#0062CC]"
													: isExhausted
														? "bg-amber-50 text-amber-700"
														: "bg-[#F5F7FA] text-[#5B6478]",
											)}
										>
											{badgeLabel}
										</span>
									</div>
									<ProgressBar
										value={progressValue}
										label={item.label}
										fillClassName={
											isUnlimited
												? "bg-[#1D92FB]"
												: isExhausted
													? "bg-amber-500"
													: "bg-[#3479D7]"
										}
									/>
									<p className="mt-1.5 text-[#5B6478] text-xs">{detailText}</p>
								</div>
							);
						})}
					</div>

					{!limits.isPro && paddle ? (
						<Button
							type="button"
							variant="gradientBlue"
							onClick={() => {
								onOpenChange(false);
								openDialog();
							}}
							className="h-10 w-full rounded-xl text-sm"
						>
							<Zap className="size-4" />
							{t("nav.upgrade")}
						</Button>
					) : null}
				</div>
			)}
		</SettingsSheet>
	);
}
