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
import {
	AudioLines,
	BookA,
	BookOpen,
	ChevronRight,
	ChevronsUpDown,
	Ellipsis,
	Headphones,
	House,
	Languages,
	LogOut,
	type LucideIcon,
	MessageSquarePlus,
	Settings,
	Zap,
} from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

const NAV_LINK_CLASS =
	"flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[#5B6478] text-sm transition-colors hover:bg-[#F5F7FA] hover:text-[#172033]";
const NAV_LINK_ACTIVE_CLASS = "bg-[#F5F7FA] font-medium text-[#172033]";

const TAB_CLASS =
	"flex touch-manipulation select-none flex-col items-center justify-center gap-1 font-medium text-[#5B6478] outline-none transition-transform duration-150 [-webkit-tap-highlight-color:transparent] active:scale-[0.92]";

const SHEET_ROW_CLASS =
	"flex min-h-12 w-full touch-manipulation items-center gap-3 px-4 text-left text-[#172033] text-[15px] transition-colors [-webkit-tap-highlight-color:transparent] active:bg-[#F5F7FA]";

type NavItem = {
	to: "/home" | "/lessons" | "/practice" | "/vocabulary";
	label: string;
	icon: LucideIcon;
};

function useNavItems(): NavItem[] {
	const { t } = useTranslation("app");
	return [
		{ to: "/home", label: t("nav.home"), icon: House },
		{ to: "/lessons", label: t("nav.lessons"), icon: BookOpen },
		{ to: "/practice", label: t("nav.practice"), icon: AudioLines },
		{ to: "/vocabulary", label: t("nav.vocabulary"), icon: BookA },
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

function AccountSwitcher({ onOpenVoices }: { onOpenVoices: () => void }) {
	const { t } = useTranslation("app");
	const { session, isPending, isPro } = useAccount();
	const [language, selectLanguage] = useLanguage();
	const signOut = useSignOut();

	if (isPending || !session) {
		return <Skeleton className="h-[46px] w-full rounded-lg" />;
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-[rgba(23,32,51,0.08)] bg-white p-1.5 pr-2 text-left transition-colors hover:bg-[#F5F7FA]"
				>
					<UserAvatar name={session.user.name} image={session.user.image} />
					<div className="min-w-0 flex-1">
						<div className="truncate font-medium text-[#172033] text-sm">
							{session.user.name}
						</div>
						<div className="truncate text-[#5B6478] text-xs">
							{isPro ? "Pro plan" : "Free plan"}
						</div>
					</div>
					<ChevronsUpDown className="size-4 shrink-0 text-[#5B6478]" />
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start" className="w-60">
				<DropdownMenuLabel className="font-normal">
					<div className="truncate font-medium text-[#172033] text-sm">
						{session.user.name}
					</div>
					<div className="truncate text-[#5B6478] text-xs">
						{session.user.email}
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuSub>
					<DropdownMenuSubTrigger className="gap-2">
						<Languages className="size-4 text-muted-foreground" />
						{languageNames[language]}
					</DropdownMenuSubTrigger>
					<DropdownMenuSubContent>
						{supportedLanguages.map((code) => (
							<DropdownMenuItem
								key={code}
								onSelect={() => selectLanguage(code as SupportedLanguage)}
								className={cn(code === language && "font-medium")}
							>
								{languageNames[code]}
							</DropdownMenuItem>
						))}
					</DropdownMenuSubContent>
				</DropdownMenuSub>
				<DropdownMenuItem onSelect={onOpenVoices} className="gap-2">
					<Headphones className="size-4" />
					{t("nav.voices")}
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={signOut} className="gap-2">
					<LogOut className="size-4" />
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
	const signOut = useSignOut();
	const [voicesOpen, setVoicesOpen] = useState(false);
	const [feedbackOpen, setFeedbackOpen] = useState(false);

	return (
		<aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-[rgba(23,32,51,0.08)] border-r bg-white lg:block">
			<div className="flex h-full flex-col gap-6 px-3 py-5">
				<div className="px-1.5">
					<Logo link="/home" className="size-10" />
				</div>

				<AccountSwitcher onOpenVoices={() => setVoicesOpen(true)} />

				<nav className="flex flex-col gap-0.5">
					{navItems.map((item) => (
						<Link
							key={item.to}
							to={item.to}
							className={NAV_LINK_CLASS}
							activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
						>
							<item.icon className="size-4" />
							{item.label}
						</Link>
					))}
				</nav>

				<Streak {...streak} variant="row" />

				<div className="mt-auto flex flex-col gap-0.5">
					{!isProfilePending && !isPro ? (
						<button
							type="button"
							className={cn(NAV_LINK_CLASS, "cursor-pointer")}
							onClick={openDialog}
						>
							<Zap className="size-4" />
							{t("nav.upgrade")}
						</button>
					) : null}
					<Link
						to="/settings"
						className={NAV_LINK_CLASS}
						activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
					>
						<Settings className="size-4" />
						{t("nav.settings")}
					</Link>
					<button
						type="button"
						className={cn(NAV_LINK_CLASS, "cursor-pointer")}
						onClick={() => setFeedbackOpen(true)}
					>
						<MessageSquarePlus className="size-4" />
						{t("nav.feedback")}
					</button>
					<button
						type="button"
						className={cn(NAV_LINK_CLASS, "cursor-pointer")}
						onClick={signOut}
					>
						<LogOut className="size-4" />
						{t("nav.signOut")}
					</button>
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
	icon: LucideIcon;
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
				<ChevronRight className="size-4 shrink-0 text-[#5B6478]/50" />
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
							<button
								type="button"
								onClick={() => closeThen(openDialog)}
								className="flex touch-manipulation items-center gap-3 rounded-2xl bg-[#172033] p-4 text-left text-white transition-transform [-webkit-tap-highlight-color:transparent] active:scale-[0.98]"
							>
								<span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
									<Zap className="size-4" />
								</span>
								<span className="flex-1 font-medium text-[15px]">
									{t("nav.upgrade")}
								</span>
								<ChevronRight className="size-4 shrink-0 text-white/60" />
							</button>
						) : null}

						<SheetGroup>
							<SheetRow
								icon={Settings}
								label={t("nav.settings")}
								onClick={() => closeThen(() => navigate({ to: "/settings" }))}
							/>
							<SheetRow
								icon={Headphones}
								label={t("nav.voices")}
								onClick={() => closeThen(() => setVoicesOpen(true))}
							/>
							<label className={cn(SHEET_ROW_CLASS, "relative")}>
								<Languages className="size-[18px] shrink-0 text-[#5B6478]" />
								<span className="flex-1">{t("nav.language")}</span>
								<span className="text-[#5B6478] text-sm">
									{languageNames[language]}
								</span>
								<ChevronsUpDown className="size-4 shrink-0 text-[#5B6478]/50" />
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
								icon={MessageSquarePlus}
								label={t("nav.feedback")}
								onClick={() => closeThen(() => setFeedbackOpen(true))}
							/>
						</SheetGroup>

						<SheetGroup>
							<SheetRow
								icon={LogOut}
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
										<item.icon
											className="size-[22px]"
											strokeWidth={isActive ? 2.25 : 1.75}
										/>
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
							<Ellipsis className="size-[22px]" strokeWidth={1.75} />
						</span>
						<span className="text-[10.5px] leading-none">{t("nav.more")}</span>
					</button>
				</div>
			</nav>

			<AccountSheet open={sheetOpen} onOpenChange={setSheetOpen} />
		</>
	);
}
