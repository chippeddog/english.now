import {
	changeLanguage,
	getCurrentLanguage,
	languageNames,
	type SupportedLanguage,
	supportedLanguages,
	useTranslation,
} from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import {
	Link,
	useHydrated,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { type ReactNode, useEffect, useState } from "react";
import { FeedbackDialog } from "@/components/app/feedback-dialog";
import Streak from "@/components/app/navbar/streak";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import VoicesDialog from "@/components/dashboard/voices-dialog";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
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
	CheckIcon,
	ChevronRightIcon,
	ChevronsUpDownIcon,
	HeadphonesIcon,
	HomeIcon,
	LanguagesIcon,
	LogOutIcon,
	MapIcon,
	MessagePlusIcon,
	SettingsIcon,
	UserIcon,
} from "@/components/ui/icons";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { getTodayIndex, getWeekDates } from "@/utils/date";
import { useTRPC } from "@/utils/trpc";

const NAV_LINK_CLASS =
	"group relative flex h-10 items-center gap-3 rounded-xl px-3 font-medium text-[#525D73] text-sm outline-none transition-[color,background-color,transform] duration-150 focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] active:scale-[0.985]";

const SIDEBAR_ACTIVE_PILL = {
	background:
		"linear-gradient(180deg, rgba(242, 249, 255, 0.96) 0%, rgba(232, 244, 255, 0.92) 100%)",
	boxShadow:
		"inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 0 0 1px rgba(40, 164, 254, 0.16), 0 2px 6px -2px rgba(29, 146, 251, 0.14)",
} as const;

const TAB_CLASS =
	"relative flex h-[52px] min-w-0 touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-full text-[#4E596E] outline-none transition-[color,transform] duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:ring-[#1D92FB]/40 focus-visible:ring-[2px] active:scale-[0.94]";

const LIQUID_GLASS_TAB_BAR = {
	background:
		"linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(248, 250, 253, 0.62) 52%, rgba(242, 246, 252, 0.72) 100%)",
	boxShadow:
		"inset 0 1.5px 1px rgba(255, 255, 255, 0.96), inset 0 -1.5px 1.5px rgba(23, 32, 51, 0.06), inset 1px 0 1px rgba(255, 255, 255, 0.75), inset -1px 0 1px rgba(255, 255, 255, 0.75), 0 0 0 0.5px rgba(255, 255, 255, 0.9), 0 0 0 1px rgba(23, 32, 51, 0.08), 0 16px 36px -10px rgba(23, 32, 51, 0.16), 0 4px 12px -2px rgba(23, 32, 51, 0.08)",
} as const;

const LIQUID_GLASS_TAB_LENS = {
	background:
		"linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(238, 246, 255, 0.84) 100%)",
	boxShadow:
		"inset 0 1px 0.5px rgba(255, 255, 255, 1), inset 0 -1px 1px rgba(29, 146, 251, 0.12), 0 2px 6px -1px rgba(23, 32, 51, 0.08), 0 0 0 0.5px rgba(23, 32, 51, 0.05)",
} as const;

const SHEET_ROW_CLASS =
	"flex min-h-12 w-full touch-manipulation items-center gap-3 px-4 text-left text-[#172033] text-[15px] transition-colors [-webkit-tap-highlight-color:transparent] active:bg-[#F5F7FA]";

const PROFILE_MENU_ITEM_CLASS =
	"h-9 cursor-pointer gap-2.5 rounded-xl px-2.5 text-[#172033] text-sm focus:bg-[#F5F7FA] focus:text-[#172033]";

const PROFILE_MENU_SURFACE_CLASS =
	"rounded-2xl border border-[rgba(23,32,51,0.09)] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]";

type NavItem = {
	to: "/dashboard" | "/journey" | "/vocabulary" | "/profile";
	label: string;
	icon: AppIcon;
};

function useNavItems(): NavItem[] {
	const { t } = useTranslation("app");
	return [
		{ to: "/dashboard", label: t("nav.home"), icon: HomeIcon },
		{ to: "/journey", label: t("nav.journey"), icon: MapIcon },
		{ to: "/vocabulary", label: t("nav.vocabulary"), icon: BookAIcon },
		{ to: "/profile", label: t("nav.profile"), icon: UserIcon },
	];
}

function useAccount() {
	const hydrated = useHydrated();
	const trpc = useTRPC();
	const { data: session, isPending } = authClient.useSession();
	const { data: profile, isPending: isProfilePending } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	return {
		session,
		isPending: !hydrated || isPending,
		profile,
		isProfilePending: !hydrated || isProfilePending,
		isPro: profile?.subscription.isPro ?? false,
	};
}

function useStreakData() {
	const trpc = useTRPC();
	const { data } = useQuery(trpc.profile.get.queryOptions());
	// The profile cache is primed separately on the server and in the browser.
	const profile = useHydrated() ? data : undefined;
	const timezone =
		profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
	const { data: practiceTimeData, isLoading } = useQuery(
		trpc.profile.getDailyPracticeTime.queryOptions({ timezone }),
	);
	const weekDates = getWeekDates(timezone);
	const todayDate = weekDates[getTodayIndex(timezone)];
	const todayMinutes = Math.floor(
		(practiceTimeData?.find((day) => day.date === todayDate)?.seconds ?? 0) /
			60,
	);
	const dailyGoal = profile?.dailyGoal ?? 5;

	return {
		currentStreak: profile?.currentStreak ?? 0,
		longestStreak: profile?.longestStreak ?? 0,
		timezone: profile?.timezone ?? null,
		activityDates: practiceTimeData?.map((time) => time.date) ?? [],
		todayMinutes,
		dailyGoal,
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

function CommitmentRing({
	progress,
	size = 18,
	strokeWidth = 2.4,
	className,
}: {
	progress: number;
	size?: number;
	strokeWidth?: number;
	className?: string;
}) {
	const clamped = Math.min(1, Math.max(0, progress));
	const radius = (size - strokeWidth) / 2;
	const circumference = 2 * Math.PI * radius;

	return (
		<svg
			width={size}
			height={size}
			viewBox={`0 0 ${size} ${size}`}
			aria-hidden="true"
			className={cn("-rotate-90 shrink-0", className)}
		>
			<circle
				cx={size / 2}
				cy={size / 2}
				r={radius}
				fill="none"
				stroke="#DCE3EC"
				strokeWidth={strokeWidth}
			/>
			{clamped > 0 ? (
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke="#1D92FB"
					strokeWidth={strokeWidth}
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={circumference * (1 - clamped)}
					className="transition-[stroke-dashoffset] duration-500"
				/>
			) : null}
		</svg>
	);
}

function DailyGoalStat({
	todayMinutes,
	dailyGoal,
	isLoading,
}: {
	todayMinutes: number;
	dailyGoal: number;
	isLoading: boolean;
}) {
	const { t } = useTranslation("app");
	const progress = dailyGoal > 0 ? todayMinutes / dailyGoal : 0;
	const minutesLeft = Math.max(0, dailyGoal - todayMinutes);
	const isComplete = progress >= 1;

	return (
		<Popover>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label={t("home.dailyGoal", { count: dailyGoal })}
					className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/35 focus-visible:ring-[2px] data-[state=open]:bg-[#F5F7FA]"
				>
					<CommitmentRing progress={isLoading ? 0 : progress} />
					<span
						className={cn(
							"font-semibold text-sm tabular-nums leading-none",
							isComplete
								? "text-[#1D92FB]"
								: todayMinutes > 0
									? "text-[#172033]"
									: "text-[#5B6478]",
						)}
					>
						{todayMinutes}
						<span className="font-medium text-[#8892A4]">/{dailyGoal}m</span>
					</span>
				</button>
			</PopoverTrigger>
			<PopoverContent
				side="right"
				align="end"
				sideOffset={12}
				className="w-64 rounded-2xl border border-[rgba(23,32,51,0.09)] bg-white p-3.5 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)]"
			>
				<div className="flex items-center gap-3.5">
					<div className="relative flex size-13 shrink-0 items-center justify-center">
						<CommitmentRing
							progress={isLoading ? 0 : progress}
							size={52}
							strokeWidth={4.5}
						/>
						<span className="absolute font-semibold text-sm tabular-nums leading-none">
							{todayMinutes}
						</span>
					</div>
					<div className="min-w-0 flex-1">
						<p className="font-semibold text-sm leading-snug">
							{isComplete
								? t("home.today.goalReached")
								: t("home.today.goalLeft", { count: minutesLeft })}
						</p>
						<p className="mt-0.5 text-[#5B6478] text-xs leading-snug">
							{t("home.dailyGoal", { count: dailyGoal })}
						</p>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}

function UpgradeMascotIcon() {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="-1 0 24 24"
			aria-hidden="true"
			className="upgrade-mascot size-6 overflow-visible text-cobalt"
		>
			<g className="upgrade-mascot-body">
				<path
					fill="currentColor"
					d="M11 2.025c.23 0 .46.083.65.233 1.22.969 2.078 2.14 2.475 3.508.4-.412.782-.774 1.154-1.04.428-.306.963-.222 1.307.15 1.872 2.026 3.244 5.772 3.244 8.72 0 4.904-3.683 8.354-8.83 8.354s-8.83-3.45-8.83-8.354c0-2.406.973-5.151 2.118-6.389.395-.427.944-.511 1.4-.205.251.169.481.375.707.571.906-1.898 2.485-3.65 3.866-5.215.188-.213.457-.333.739-.333Z"
				/>
				<g className="upgrade-mascot-gaze">
					<rect
						x="6.85"
						y="10.82"
						width="1.9"
						height="3.46"
						rx="0.95"
						fill="#FFFFFF"
						className="upgrade-mascot-eye"
					/>
					<rect
						x="13.25"
						y="10.82"
						width="1.9"
						height="3.46"
						rx="0.95"
						fill="#FFFFFF"
						className="upgrade-mascot-eye upgrade-mascot-eye-lag"
					/>
				</g>
			</g>
		</svg>
	);
}

function UpgradeCard({ onUpgrade }: { onUpgrade: () => void }) {
	const { t } = useTranslation("app");

	return (
		<Button
			variant="ghost"
			aria-haspopup="dialog"
			onClick={onUpgrade}
			className="upgrade-card w-full touch-manipulation gap-2.5 rounded-xl border border-sky-top/20 bg-sky-top/8 px-2.5 py-2 text-start text-cobalt hover:border-sky-top/40 hover:bg-sky-top/12 lg:ps-3 lg:pe-2"
		>
			<UpgradeMascotIcon />
			<span className="min-w-0 flex-1 text-balance">
				<span className="mb-0.5 block font-semibold leading-snug">
					{t("nav.upgrade")}
				</span>
				<span className="block text-xs tabular-nums">
					<bdi>{t("nav.upgradeCard.subtitle")}</bdi>{" "}
				</span>
			</span>
			<ChevronRightIcon className="size-4 lg:hidden rtl:rotate-180" />
		</Button>
	);
}

function AccountSwitcher({
	onOpenVoices,
	onOpenFeedback,
}: {
	onOpenVoices: () => void;
	onOpenFeedback: () => void;
}) {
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
					<DropdownMenuSeparator className="mx-1 my-1.5 bg-[rgba(23,32,51,0.07)]" />
					<DropdownMenuItem
						onSelect={onOpenFeedback}
						className={PROFILE_MENU_ITEM_CLASS}
					>
						<MessagePlusIcon className="size-4 text-[#5B6478]" />
						{t("nav.feedback")}
					</DropdownMenuItem>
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
	const navItems = useNavItems();
	const streak = useStreakData();
	const reduceMotion = useReducedMotion();
	const { isPro, isProfilePending } = useAccount();
	const { openDialog } = useUpgradeDialog();
	const [voicesOpen, setVoicesOpen] = useState(false);
	const [feedbackOpen, setFeedbackOpen] = useState(false);

	const pillTransition = reduceMotion
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 480, damping: 36, mass: 0.85 };

	return (
		<aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto overflow-x-hidden border-[rgba(23,32,51,0.08)] border-r bg-white lg:block">
			<div className="flex min-h-full flex-col">
				<div className="flex flex-1 flex-col gap-6 px-3 pt-5 pb-3.5">
					<div className="px-1.5">
						<Logo link="/dashboard" />
					</div>

					<nav aria-label="Primary" className="flex flex-col gap-1">
						{navItems.map((item) => (
							<Link
								key={item.to}
								to={item.to}
								className={NAV_LINK_CLASS}
								inactiveProps={{
									className: "hover:bg-[#F5F7FA] hover:text-[#172033]",
								}}
								activeProps={{ className: "font-semibold text-[#172033]" }}
							>
								{({ isActive }) => (
									<>
										{isActive ? (
											<motion.span
												layoutId="sidebar-nav-pill"
												transition={pillTransition}
												style={SIDEBAR_ACTIVE_PILL}
												aria-hidden="true"
												className="pointer-events-none absolute inset-0 rounded-xl"
											/>
										) : null}
										<item.icon
											variant={isActive ? "filled" : "outlined"}
											className={cn(
												"relative z-10 size-[19px] transition-colors duration-150",
												isActive
													? "text-[#1D92FB]"
													: "text-[#687387] group-hover:text-[#172033]",
											)}
										/>
										<span className="relative z-10 truncate">{item.label}</span>
									</>
								)}
							</Link>
						))}
					</nav>

					<div className="mt-auto flex flex-col gap-2.5">
						<div className="flex items-center justify-between px-1">
							<Streak {...streak} variant="stat" />
							<DailyGoalStat
								todayMinutes={streak.todayMinutes}
								dailyGoal={streak.dailyGoal}
								isLoading={streak.isLoading}
							/>
						</div>

						{!isProfilePending && !isPro ? (
							<UpgradeCard onUpgrade={openDialog} />
						) : null}
					</div>
				</div>

				<div className="shrink-0 border-[rgba(23,32,51,0.08)] border-t px-3 py-3">
					<AccountSwitcher
						onOpenVoices={() => setVoicesOpen(true)}
						onOpenFeedback={() => setFeedbackOpen(true)}
					/>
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
									<div className="truncate font-semibold">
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
						</SheetGroup>

						<SheetGroup>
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
	const reduceMotion = useReducedMotion();
	const { session, isPending } = useAccount();
	const [sheetOpen, setSheetOpen] = useState(false);

	const activeTabKey =
		navItems.find(
			(item) =>
				location.pathname === item.to ||
				location.pathname.startsWith(`${item.to}/`),
		)?.to ?? null;

	const lensTransition = reduceMotion
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 460, damping: 34, mass: 0.85 };

	return (
		<>
			<header className="sticky top-0 z-30 bg-linear-to-b from-35% from-white via-70% via-white/80 to-transparent pt-[env(safe-area-inset-top)] lg:hidden">
				<div className="flex items-center justify-between py-2.5 pr-2 pl-4">
					<Logo link="/dashboard" />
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
				className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
			>
				<div
					style={LIQUID_GLASS_TAB_BAR}
					className="pointer-events-auto relative mx-auto max-w-[400px] overflow-hidden rounded-full p-1.5 backdrop-blur-2xl backdrop-saturate-200"
				>
					<div
						aria-hidden="true"
						className="pointer-events-none absolute inset-x-3 top-0.5 h-[44%] rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.72)_0%,rgba(255,255,255,0)_100%)]"
					/>
					<div className="relative z-10 grid grid-cols-4 items-center">
						{navItems.map((item) => {
							const isActive = activeTabKey === item.to;
							return (
								<Link
									key={item.to}
									to={item.to}
									className={cn(TAB_CLASS, isActive && "text-[#1D92FB]")}
									onClick={() => {
										if (location.pathname === item.to) {
											window.scrollTo({ top: 0, behavior: "smooth" });
										}
									}}
								>
									{isActive ? (
										<motion.span
											layoutId="mobile-tab-lens"
											transition={lensTransition}
											style={LIQUID_GLASS_TAB_LENS}
											aria-hidden="true"
											className="pointer-events-none absolute inset-0 rounded-full"
										/>
									) : null}
									<item.icon
										variant={isActive ? "filled" : "outlined"}
										className="relative z-10 size-[21px]"
									/>
									<span
										className={cn(
											"relative z-10 max-w-full truncate px-1 text-[10px] leading-none tracking-[-0.01em]",
											isActive ? "font-semibold" : "font-medium",
										)}
									>
										{item.label}
									</span>
								</Link>
							);
						})}
					</div>
				</div>
			</nav>

			<AccountSheet open={sheetOpen} onOpenChange={setSheetOpen} />
		</>
	);
}
