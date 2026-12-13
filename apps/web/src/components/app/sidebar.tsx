import {
	changeLanguage,
	getCurrentLanguage,
	languageNames,
	type SupportedLanguage,
	supportedLanguages,
	useTranslation,
} from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { FeedbackDialog } from "@/components/app/feedback-dialog";
import Streak from "@/components/app/navbar/streak";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import VoicesDialog from "@/components/dashboard/voices-dialog";
import Logo from "@/components/logo";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	type AppIcon,
	BookAIcon,
	BookOpenIcon,
	CheckIcon,
	ChevronRightIcon,
	ChevronsUpDownIcon,
	CrownIcon,
	EllipsisIcon,
	HeadphonesIcon,
	HomeIcon,
	LanguagesIcon,
	LogOutIcon,
	MessagePlusIcon,
	MicIcon,
	SettingsIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import _plans from "@/lib/plans";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

const MONTHLY_PLAN_PRICE = `$${(_plans.find((plan) => plan.key === "monthly")?.price ?? 9.99).toFixed(2)}`;

const UPGRADE_CARD_SURFACE = {
	background:
		"linear-gradient(168deg, rgba(244, 250, 255, 0.96) 0%, rgba(231, 244, 255, 0.92) 55%, rgba(219, 239, 255, 0.96) 100%)",
	boxShadow:
		"inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(40, 164, 254, 0.14), 0 10px 22px -16px rgba(29, 146, 251, 0.42), 0 1px 2px rgba(23, 32, 51, 0.04)",
} as const;

const NAV_LINK_CLASS =
	"flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[#5B6478] text-sm transition-colors hover:bg-[#F5F7FA] hover:text-[#172033]";
const NAV_LINK_ACTIVE_CLASS = "bg-[#F5F7FA] font-medium text-[#172033]";

const TAB_CLASS =
	"flex touch-manipulation select-none flex-col items-center justify-center gap-1 font-medium text-[#5B6478] outline-none transition-transform duration-150 [-webkit-tap-highlight-color:transparent] active:scale-[0.92]";

const SHEET_ROW_CLASS =
	"flex min-h-12 w-full touch-manipulation items-center gap-3 px-4 text-left text-[#172033] text-[15px] transition-colors [-webkit-tap-highlight-color:transparent] active:bg-[#F5F7FA]";

const PROFILE_MENU_ITEM_CLASS =
	"h-9 cursor-pointer gap-2.5 rounded-xl px-2.5 text-[#172033] text-sm focus:bg-[#F5F7FA] focus:text-[#172033]";

const PROFILE_MENU_SURFACE_CLASS =
	"rounded-2xl border border-[rgba(23,32,51,0.09)] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]";

type NavItem = {
	to: "/home" | "/lessons" | "/practice" | "/vocabulary";
	label: string;
	icon: AppIcon;
};

function useNavItems(): NavItem[] {
	const { t } = useTranslation("app");
	return [
		{ to: "/home", label: t("nav.home"), icon: HomeIcon },
		{ to: "/lessons", label: t("nav.lessons"), icon: BookOpenIcon },
		{ to: "/practice", label: t("nav.practice"), icon: MicIcon },
		{ to: "/vocabulary", label: t("nav.vocabulary"), icon: BookAIcon },
	];
}

function useAccount() {
	const trpc = useTRPC();
	const { data: session, isPending } = authClient.useSession();
	const { data: profile, isPending: isProfilePending } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	return {
		session,
		isPending,
		profile,
		isProfilePending,
		isPro: profile?.subscription.isPro ?? false,
	};
}

function useStreakData() {
	const trpc = useTRPC();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const timezone =
		profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
	const { data: practiceTimeData, isLoading } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);
	return {
		currentStreak: profile?.currentStreak ?? 0,
		longestStreak: profile?.longestStreak ?? 0,
		timezone: profile?.timezone ?? null,
		activityDates: practiceTimeData?.map((time) => time.date) ?? [],
		isLoading,
	};
}

function useLanguage() {
	const { i18n } = useTranslation();
	const [language, setLanguage] = useState<SupportedLanguage>(
		getCurrentLanguage(),
	);

	useEffect(() => {
		const handleLanguageChanged = (lng: string) => {
			setLanguage(lng as SupportedLanguage);
		};
		i18n.on("languageChanged", handleLanguageChanged);
		return () => i18n.off("languageChanged", handleLanguageChanged);
	}, [i18n]);

	const selectLanguage = (lang: SupportedLanguage) => {
		changeLanguage(lang);
		setLanguage(lang);
	};

	return [language, selectLanguage] as const;
}

function useSignOut() {
	const navigate = useNavigate();
	return () =>
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => navigate({ to: "/" }),
			},
		});
}

function getInitials(name?: string | null) {
	return (name ?? "?")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

function UserAvatar({
	name,
	image,
	className,
}: {
	name?: string | null;
	image?: string | null;
	className?: string;
}) {
	if (image) {
		return (
			<img
				src={image}
				alt=""
				className={cn("size-8 shrink-0 rounded-full object-cover", className)}
			/>
		);
	}

	return (
		<div
			aria-hidden="true"
			className={cn(
				"flex size-8 shrink-0 select-none items-center justify-center rounded-full bg-[#172033] font-semibold text-[11px] text-white",
				className,
			)}
		>
			{getInitials(name)}
		</div>
	);
}

function UpgradeCard({
	onUpgrade,
	className,
}: {
	onUpgrade: () => void;
	className?: string;
}) {
	const { t } = useTranslation("app");

	return (
		<div
			style={UPGRADE_CARD_SURFACE}
			className={cn(
				"relative isolate overflow-hidden rounded-2xl border border-[#28A4FE]/28 p-3.5 text-left",
				className,
			)}
		>
			<div
				aria-hidden="true"
				className="-z-10 pointer-events-none absolute inset-0 bg-[radial-gradient(80%_75%_at_92%_6%,rgba(40,164,254,0.22)_0%,rgba(40,164,254,0)_72%)]"
			/>
			<div className="flex items-start justify-between gap-2">
				<div className="font-semibold text-[#172033] text-[15px] leading-[1.2] tracking-[-0.02em]">
					{t("nav.upgradeCard.title")}
				</div>
			</div>

			<div className="mt-2.5 flex flex-wrap items-baseline gap-x-1 text-[#172033] tabular-nums leading-tight">
				<span className="font-semibold text-[15px] tracking-[-0.015em]">
					{t("nav.upgradeCard.trialPrice")}
				</span>
				<span className="font-medium text-[#172033]/85 text-xs">
					{t("nav.upgradeCard.thenPrice", { price: MONTHLY_PLAN_PRICE })}
				</span>
			</div>
			<button
				type="button"
				onClick={onUpgrade}
				className="mt-3 inline-flex h-9 w-full cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#28A4FE]/22 bg-white px-3 font-semibold text-[#172033] text-[13px] shadow-[0_2px_0_rgba(23,32,51,0.06),0_4px_12px_-4px_rgba(29,146,251,0.2)] outline-none transition-all duration-150 [-webkit-tap-highlight-color:transparent] hover:border-[#28A4FE]/38 hover:bg-[#FCFEFF] hover:shadow-[0_2px_0_rgba(29,146,251,0.14),0_6px_14px_-4px_rgba(29,146,251,0.26)] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[3px] active:translate-y-px active:shadow-[0_1px_0_rgba(23,32,51,0.06)]"
			>
				{t("nav.upgrade")}
			</button>
		</div>
	);
}

function AccountSwitcher({ onOpenVoices }: { onOpenVoices: () => void }) {
	const { t } = useTranslation("app");
	const { session, isPending, isPro } = useAccount();
	const [language, selectLanguage] = useLanguage();
	const signOut = useSignOut();

	if (isPending || !session) {
		return <Skeleton className="h-[46px] w-full rounded-xl" />;
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					className="group flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1.5 pr-2.5 text-left outline-none transition-all hover:border-[rgba(23,32,51,0.14)] hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[3px] data-[state=open]:border-[rgba(23,32,51,0.14)] data-[state=open]:bg-[#F5F7FA]"
				>
					<UserAvatar name={session.user.name} image={session.user.image} />
					<div className="min-w-0 flex-1">
						<div className="truncate font-medium text-[#172033] text-sm leading-tight">
							{session.user.name}
						</div>
						<div className="mt-0.5 truncate text-[#5B6478] text-xs leading-tight">
							{isPro ? t("nav.plan.pro") : t("nav.plan.free")}
						</div>
					</div>
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				side="top"
				align="start"
				sideOffset={8}
				className={cn(
					PROFILE_MENU_SURFACE_CLASS,
					"w-(--radix-dropdown-menu-trigger-width) min-w-0",
				)}
			>
				<DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 font-normal">
					<UserAvatar
						name={session.user.name}
						image={session.user.image}
						className="size-9 text-xs"
					/>
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-1.5">
							<span className="truncate font-semibold text-[#172033] text-sm leading-tight">
								{session.user.name}
							</span>
							<span
								className={cn(
									"shrink-0 rounded-md px-1.5 py-0.5 font-semibold text-[10px] leading-none",
									isPro
										? "bg-[#EEF7FF] text-[#0062CC]"
										: "bg-[#F5F7FA] text-[#5B6478]",
								)}
							>
								{isPro ? "Pro" : "Free"}
							</span>
						</div>
						<div className="mt-0.5 truncate text-[#5B6478] text-xs leading-tight">
							{session.user.email}
						</div>
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator className="mx-1 my-1.5 bg-[rgba(23,32,51,0.07)]" />
				<div className="flex flex-col gap-0.5">
					<DropdownMenuItem asChild className={PROFILE_MENU_ITEM_CLASS}>
						<Link to="/settings">
							<SettingsIcon className="size-4 text-[#5B6478]" />
							{t("nav.settings")}
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem
						onSelect={onOpenVoices}
						className={PROFILE_MENU_ITEM_CLASS}
					>
						<HeadphonesIcon className="size-4 text-[#5B6478]" />
						{t("nav.voices")}
					</DropdownMenuItem>
					<DropdownMenuSub>
						<DropdownMenuSubTrigger
							className={cn(
								PROFILE_MENU_ITEM_CLASS,
								"data-[state=open]:bg-[#F5F7FA] data-[state=open]:text-[#172033]",
							)}
						>
							<LanguagesIcon className="size-4 text-[#5B6478]" />
							<span className="flex-1 truncate">{t("nav.language")}</span>
							<span className="max-w-[76px] truncate text-[#5B6478] text-xs">
								{languageNames[language]}
							</span>
						</DropdownMenuSubTrigger>
						<DropdownMenuSubContent
							sideOffset={8}
							className={cn(
								PROFILE_MENU_SURFACE_CLASS,
								"max-h-72 w-44 overflow-y-auto",
							)}
						>
							{supportedLanguages.map((code) => (
								<DropdownMenuItem
									key={code}
									onSelect={() => selectLanguage(code as SupportedLanguage)}
									className={cn(
										"h-8 cursor-pointer justify-between rounded-xl px-2.5 text-[#172033] text-sm focus:bg-[#F5F7FA] focus:text-[#172033]",
										code === language && "bg-[#F5F7FA]/80 font-medium",
									)}
								>
									<span className="truncate">{languageNames[code]}</span>
									{code === language ? (
										<CheckIcon className="size-3.5 shrink-0 text-[#1D92FB]" />
									) : null}
								</DropdownMenuItem>
							))}
						</DropdownMenuSubContent>
					</DropdownMenuSub>
				</div>
				<DropdownMenuSeparator className="mx-1 my-1.5 bg-[rgba(23,32,51,0.07)]" />
				<DropdownMenuItem
					variant="destructive"
					onSelect={signOut}
					className="h-9 cursor-pointer gap-2.5 rounded-xl px-2.5 text-sm"
				>
					<LogOutIcon className="size-4" />
					{t("nav.signOut")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function AppSidebar() {
	const { t } = useTranslation("app");
	const navItems = useNavItems();
	const streak = useStreakData();
	const { isPro, isProfilePending } = useAccount();
	const { openDialog } = useUpgradeDialog();
	const [voicesOpen, setVoicesOpen] = useState(false);
	const [feedbackOpen, setFeedbackOpen] = useState(false);

	return (
		<aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-[rgba(23,32,51,0.08)] border-r bg-white lg:block">
			<div className="flex h-full flex-col gap-6 px-3 py-5">
				<div className="px-1.5">
					<Logo link="/home" />
				</div>

				<nav className="flex flex-col gap-0.5">
					{navItems.map((item) => (
						<Link
							key={item.to}
							to={item.to}
							className={NAV_LINK_CLASS}
							activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
						>
							<item.icon className="size-[18px]" />
							{item.label}
						</Link>
					))}
				</nav>

				<Streak {...streak} variant="row" />

				<div className="mt-auto flex flex-col gap-3">
					{!isProfilePending && !isPro ? (
						<UpgradeCard onUpgrade={openDialog} />
					) : null}

					<div className="flex flex-col gap-0.5">
						<button
							type="button"
							className={cn(NAV_LINK_CLASS, "cursor-pointer")}
							onClick={() => setFeedbackOpen(true)}
						>
							<MessagePlusIcon className="size-[18px]" />
							{t("nav.feedback")}
						</button>
					</div>

					<AccountSwitcher onOpenVoices={() => setVoicesOpen(true)} />
				</div>
			</div>
			<VoicesDialog open={voicesOpen} onOpenChange={setVoicesOpen} />
			<FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
		</aside>
	);
}

function SheetGroup({ children }: { children: ReactNode }) {
	return (
		<div className="divide-y divide-[rgba(23,32,51,0.06)] overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(23,32,51,0.06)]">
			{children}
		</div>
	);
}

function SheetRow({
	icon: Icon,
	label,
	onClick,
	destructive = false,
}: {
	icon: AppIcon;
	label: string;
	onClick: () => void;
	destructive?: boolean;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(SHEET_ROW_CLASS, destructive && "text-red-600")}
		>
			<Icon
				className={cn(
					"size-[18px] shrink-0",
					destructive ? "text-red-600" : "text-[#5B6478]",
				)}
			/>
			<span className="flex-1">{label}</span>
			{destructive ? null : (
				<ChevronRightIcon className="size-4 shrink-0 text-[#5B6478]/50" />
			)}
		</button>
	);
}

function AccountSheet({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation("app");
	const navigate = useNavigate();
	const { session, isPro, isProfilePending } = useAccount();
	const [language, selectLanguage] = useLanguage();
	const { openDialog } = useUpgradeDialog();
	const signOut = useSignOut();
	const [voicesOpen, setVoicesOpen] = useState(false);
	const [feedbackOpen, setFeedbackOpen] = useState(false);

	const closeThen = (action: () => void) => {
		onOpenChange(false);
		action();
	};

	return (
		<>
			<Drawer open={open} onOpenChange={onOpenChange}>
				<DrawerContent className="bg-neutral-50 pb-[calc(1rem+env(safe-area-inset-bottom))]">
					<DrawerTitle className="sr-only">{t("nav.more")}</DrawerTitle>
					<DrawerDescription className="sr-only">
						{session?.user.email}
					</DrawerDescription>
					<div className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-4">
						{session ? (
							<div className="flex items-center gap-3 px-1">
								<UserAvatar
									name={session.user.name}
									image={session.user.image}
									className="size-12 text-sm"
								/>
								<div className="min-w-0 flex-1">
									<div className="truncate font-semibold text-[#172033]">
										{session.user.name}
									</div>
									<div className="truncate text-[#5B6478] text-sm">
										{session.user.email}
									</div>
								</div>
								<span className="rounded-md border border-[rgba(23,32,51,0.14)] px-1.5 py-0.5 font-medium text-[#5B6478] text-[11px] leading-none">
									{isPro ? "Pro" : "Free"}
								</span>
							</div>
						) : null}

						{!isProfilePending && !isPro ? (
							<UpgradeCard onUpgrade={() => closeThen(openDialog)} />
						) : null}

						<SheetGroup>
							<SheetRow
								icon={SettingsIcon}
								label={t("nav.settings")}
								onClick={() => closeThen(() => navigate({ to: "/settings" }))}
							/>
							<SheetRow
								icon={HeadphonesIcon}
								label={t("nav.voices")}
								onClick={() => closeThen(() => setVoicesOpen(true))}
							/>
							<label className={cn(SHEET_ROW_CLASS, "relative")}>
								<LanguagesIcon className="size-[18px] shrink-0 text-[#5B6478]" />
								<span className="flex-1">{t("nav.language")}</span>
								<span className="text-[#5B6478] text-sm">
									{languageNames[language]}
								</span>
								<ChevronsUpDownIcon className="size-4 shrink-0 text-[#5B6478]/50" />
								<select
									value={language}
									onChange={(event) =>
										selectLanguage(event.target.value as SupportedLanguage)
									}
									aria-label={t("nav.language")}
									className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
								>
									{supportedLanguages.map((code) => (
										<option key={code} value={code}>
											{languageNames[code]}
										</option>
									))}
								</select>
							</label>
							<SheetRow
								icon={MessagePlusIcon}
								label={t("nav.feedback")}
								onClick={() => closeThen(() => setFeedbackOpen(true))}
							/>
						</SheetGroup>

						<SheetGroup>
							<SheetRow
								icon={LogOutIcon}
								label={t("nav.signOut")}
								onClick={signOut}
								destructive
							/>
						</SheetGroup>
					</div>
				</DrawerContent>
			</Drawer>
			<VoicesDialog open={voicesOpen} onOpenChange={setVoicesOpen} />
			<FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
		</>
	);
}

export function AppMobileNav() {
	const { t } = useTranslation("app");
	const navItems = useNavItems();
	const streak = useStreakData();
	const location = useLocation();
	const { session, isPending } = useAccount();
	const [sheetOpen, setSheetOpen] = useState(false);

	return (
		<>
			<header className="sticky top-0 z-30 border-[rgba(23,32,51,0.08)] border-b bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
				<div className="flex h-14 items-center justify-between pr-2 pl-4">
					<Logo link="/home" className="size-8" />
					<div className="flex items-center gap-1">
						<Streak {...streak} />
						<button
							type="button"
							aria-label={t("nav.menu")}
							onClick={() => setSheetOpen(true)}
							className="flex size-11 touch-manipulation items-center justify-center rounded-full [-webkit-tap-highlight-color:transparent] active:opacity-70"
						>
							{isPending || !session ? (
								<Skeleton className="size-8 rounded-full" />
							) : (
								<UserAvatar
									name={session.user.name}
									image={session.user.image}
								/>
							)}
						</button>
					</div>
				</div>
			</header>

			<nav
				aria-label="Primary"
				className="fixed inset-x-0 bottom-0 z-40 border-[rgba(23,32,51,0.08)] border-t bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
			>
				<div className="mx-auto grid h-16 max-w-md grid-cols-5 px-1">
					{navItems.map((item) => (
						<Link
							key={item.to}
							to={item.to}
							className={TAB_CLASS}
							activeProps={{ className: "text-[#172033]" }}
							onClick={() => {
								if (location.pathname === item.to) {
									window.scrollTo({ top: 0, behavior: "smooth" });
								}
							}}
						>
							{({ isActive }) => (
								<>
									<span
										className={cn(
											"flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200",
											isActive && "bg-[#172033]/[0.07]",
										)}
									>
										<item.icon className="size-[22px]" />
									</span>
									<span className="text-[10.5px] leading-none">
										{item.label}
									</span>
								</>
							)}
						</Link>
					))}
					<button
						type="button"
						onClick={() => setSheetOpen(true)}
						className={cn(TAB_CLASS, sheetOpen && "text-[#172033]")}
					>
						<span
							className={cn(
								"flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200",
								sheetOpen && "bg-[#172033]/[0.07]",
							)}
						>
							<EllipsisIcon className="size-[22px]" />
						</span>
						<span className="text-[10.5px] leading-none">{t("nav.more")}</span>
					</button>
				</div>
			</nav>

			<AccountSheet open={sheetOpen} onOpenChange={setSheetOpen} />
		</>
	);
}
