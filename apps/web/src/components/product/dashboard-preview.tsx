import {
	AudioLines,
	Briefcase,
	ChevronRight,
	Clock3,
	Coffee,
	Layers,
	type LucideIcon,
	MessageCircleQuestion,
	PenLine,
	WandSparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { Panel, RULE, SKILL_TINT } from "@/components/dashboard/home/shared";
import { LogoMark } from "@/components/logo";
import {
	type AppIcon,
	BookAIcon,
	CaptionsIcon,
	ChevronLeftIcon,
	FlameIcon,
	HomeIcon,
	LanguagesIcon,
	LightbulbIcon,
	MapIcon,
	MessageIcon,
	MicIcon,
	PhoneOffIcon,
	SettingsIcon,
	UserIcon,
	WaveformIcon,
} from "@/components/ui/icons";
import { SegmentedDeckRing } from "@/components/vocabulary/review-deck-card";
import { cn } from "@/lib/utils";

const lifted =
	"shadow-[0_0_0_1px_rgba(23,32,51,0.06),0_10px_10px_-5px_rgba(23,32,51,0.04),0_20px_25px_-5px_rgba(23,32,51,0.05),0_20px_32px_-12px_rgba(23,32,51,0.06)]";

const SIDEBAR_ACTIVE_PILL = {
	background:
		"linear-gradient(180deg, rgba(242, 249, 255, 0.96) 0%, rgba(232, 244, 255, 0.92) 100%)",
	boxShadow:
		"inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 0 0 1px rgba(40, 164, 254, 0.16), 0 2px 6px -2px rgba(29, 146, 251, 0.14)",
} as const;

const REVIEW_BODY =
	"flex min-h-40 flex-1 flex-col gap-3 p-3 max-[360px]:px-2.5 sm:px-5 sm:py-4";
const REVIEW_TITLE =
	"font-semibold text-[15px] leading-5 tracking-[-0.015em] max-[360px]:text-sm sm:text-base";
const REVIEW_ACTION =
	"flex h-auto min-h-10 w-full items-center justify-center rounded-[10px] px-1.5 text-center font-semibold text-[13px] whitespace-normal max-[360px]:text-xs sm:text-sm";

type NavItem = {
	label: string;
	icon: AppIcon;
	active?: boolean;
};

const NAV_ITEMS: readonly NavItem[] = [
	{ label: "Dashboard", icon: HomeIcon, active: true },
	{ label: "Journey", icon: MapIcon },
	{ label: "Vocabulary", icon: BookAIcon },
	{ label: "Profile", icon: UserIcon },
];

const FOCUS_PATTERNS = [
	{ key: "past-tense", name: "Past tense", completed: 2 },
	{ key: "prepositions", name: "Prepositions", completed: 1 },
	{ key: "articles", name: "Articles", completed: 0 },
] as const;

type PracticeTile = {
	id: string;
	title: string;
	hint: string;
	icon: LucideIcon;
	tint: keyof typeof SKILL_TINT;
};

const PRACTICE_TILES: readonly PracticeTile[] = [
	{
		id: "custom-prompt",
		title: "Custom prompt",
		hint: "Build any scenario",
		icon: WandSparkles,
		tint: "grammar",
	},
	{
		id: "workplace",
		title: "Workplace",
		hint: "Meetings and interviews",
		icon: Briefcase,
		tint: "conversation",
	},
	{
		id: "slang-drop",
		title: "Slang drop",
		hint: "Everyday spoken phrases",
		icon: MessageCircleQuestion,
		tint: "vocabulary",
	},
	{
		id: "daily-roleplay",
		title: "Daily roleplay",
		hint: "Café, travel, and errands",
		icon: Coffee,
		tint: "review",
	},
];

const CONVERSATION_MESSAGES = [
	{
		id: "tutor-1",
		role: "assistant" as const,
		text: "Hi! What can I get started for you today?",
	},
	{
		id: "learner-1",
		role: "user" as const,
		text: "I'd like an iced oat latte and a croissant, please.",
	},
	{
		id: "tutor-2",
		role: "assistant" as const,
		text: "Sure thing! Would you like the croissant warmed up?",
	},
] as const;

const VOICE_CONTROLS = [
	{ label: "Mute", icon: MicIcon, state: "idle" as const },
	{ label: "Captions", icon: CaptionsIcon, state: "active" as const },
	{ label: "Help me", icon: LightbulbIcon, state: "idle" as const },
	{ label: "End", icon: PhoneOffIcon, state: "end" as const },
] as const;

function BrowserChrome({ url }: { url: string }) {
	return (
		<div
			className={cn(
				"flex h-9 items-center gap-3 border-b bg-[#FAFBFC] px-3.5",
				RULE,
			)}
		>
			<div className="flex w-12 gap-1.5">
				<span className="size-2.5 rounded-full bg-[#FF5F57]" />
				<span className="size-2.5 rounded-full bg-[#FEBC2E]" />
				<span className="size-2.5 rounded-full bg-[#28C840]" />
			</div>
			<div className="mx-auto flex h-6 w-full max-w-[280px] items-center justify-center rounded-md bg-[#EEF1F5] text-[#5B6478] text-[11px]">
				{url}
			</div>
			<div className="w-12" />
		</div>
	);
}

function CommitmentRing({ progress }: { progress: number }) {
	const size = 18;
	const strokeWidth = 2.4;
	const clamped = Math.min(1, Math.max(0, progress));
	const radius = (size - strokeWidth) / 2;
	const circumference = 2 * Math.PI * radius;

	return (
		<svg
			width={size}
			height={size}
			viewBox={`0 0 ${size} ${size}`}
			aria-hidden="true"
			className="-rotate-90 shrink-0"
		>
			<circle
				cx={size / 2}
				cy={size / 2}
				r={radius}
				fill="none"
				stroke="#DCE3EC"
				strokeWidth={strokeWidth}
			/>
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
			/>
		</svg>
	);
}

function UpgradeMascotIcon() {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="-1 0 24 24"
			aria-hidden="true"
			className="size-6 shrink-0 overflow-visible text-cobalt"
		>
			<path
				fill="currentColor"
				d="M11 2.025c.23 0 .46.083.65.233 1.22.969 2.078 2.14 2.475 3.508.4-.412.782-.774 1.154-1.04.428-.306.963-.222 1.307.15 1.872 2.026 3.244 5.772 3.244 8.72 0 4.904-3.683 8.354-8.83 8.354s-8.83-3.45-8.83-8.354c0-2.406.973-5.151 2.118-6.389.395-.427.944-.511 1.4-.205.251.169.481.375.707.571.906-1.898 2.485-3.65 3.866-5.215.188-.213.457-.333.739-.333Z"
			/>
			<rect
				x="6.85"
				y="10.82"
				width="1.9"
				height="3.46"
				rx="0.95"
				fill="#FFFFFF"
			/>
			<rect
				x="13.25"
				y="10.82"
				width="1.9"
				height="3.46"
				rx="0.95"
				fill="#FFFFFF"
			/>
		</svg>
	);
}

function PreviewSidebar() {
	return (
		<div className={cn("hidden flex-col border-r bg-white md:flex", RULE)}>
			<div className="flex flex-1 flex-col gap-6 px-3 pt-5 pb-3.5">
				<div className="px-1.5">
					<LogoMark />
				</div>

				<div className="flex flex-col gap-1">
					{NAV_ITEMS.map((item) => (
						<div
							key={item.label}
							className={cn(
								"relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm",
								item.active
									? "font-semibold text-[#172033]"
									: "font-medium text-[#525D73]",
							)}
						>
							{item.active ? (
								<span
									style={SIDEBAR_ACTIVE_PILL}
									className="pointer-events-none absolute inset-0 rounded-xl"
								/>
							) : null}
							<item.icon
								variant={item.active ? "filled" : "outlined"}
								className={cn(
									"relative z-10 size-[19px]",
									item.active ? "text-[#1D92FB]" : "text-[#687387]",
								)}
							/>
							<span className="relative z-10 truncate">{item.label}</span>
						</div>
					))}
				</div>

				<div className="mt-auto flex flex-col gap-2.5">
					<div className="flex items-center justify-between px-1">
						<div className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm">
							<FlameIcon
								variant="filled"
								className="size-[18px] text-orange-500"
							/>
							<span className="font-semibold text-[#172033] text-sm tabular-nums leading-none">
								12
							</span>
						</div>
						<div className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm">
							<CommitmentRing progress={0.8} />
							<span className="font-semibold text-[#172033] text-sm tabular-nums leading-none">
								12<span className="font-medium text-[#8892A4]">/15m</span>
							</span>
						</div>
					</div>

					<div className="flex w-full items-center gap-2.5 rounded-xl border border-sky-top/20 bg-sky-top/8 py-2 ps-3 pe-2 text-start text-cobalt text-sm">
						<UpgradeMascotIcon />
						<span className="min-w-0 flex-1 text-balance">
							<span className="mb-0.5 block font-semibold leading-snug">
								Upgrade to Pro
							</span>
							<span className="block text-xs tabular-nums">
								Learn without limits
							</span>
						</span>
					</div>
				</div>
			</div>

			<div className={cn("shrink-0 border-t px-3 py-3", RULE)}>
				<div className="flex w-full items-center gap-2.5 rounded-xl p-1.5 pr-2.5 text-left">
					<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#172033] font-semibold text-[11px] text-white">
						AS
					</div>
					<div className="min-w-0 flex-1">
						<div className="truncate font-medium text-[#172033] text-sm leading-tight">
							Ana Silva
						</div>
						<div className="mt-0.5 truncate text-[#5B6478] text-xs leading-tight">
							Free plan
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function PreviewMobileHeader() {
	return (
		<div className="flex items-center justify-between py-2.5 pr-3 pl-4 md:hidden">
			<LogoMark />
			<div className="flex items-center gap-2">
				<div className="flex h-8 items-center gap-0.5 px-1.5">
					<FlameIcon variant="filled" className="size-[19px] text-orange-500" />
					<span className="ml-0.5 font-semibold text-orange-500 text-sm tabular-nums tracking-tight">
						12
					</span>
				</div>
				<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#172033] font-semibold text-[11px] text-white">
					AS
				</div>
			</div>
		</div>
	);
}

function PreviewTutorPractice() {
	return (
		<div className="relative isolate flex min-h-48 overflow-hidden rounded-3xl bg-[#EEF7FF] ring-1 ring-[#172033]/6 sm:min-h-52">
			<img
				className="-z-10 absolute inset-y-0 end-0 h-full w-[38%] object-cover object-[50%_18%] sm:w-[36%]"
				src="/images/home/tutor-emma.jpg"
				alt=""
				width={675}
				height={900}
				decoding="async"
			/>
			<div className="-z-10 absolute inset-0 bg-linear-to-r from-[#F5FAFF] via-[#EEF7FF] via-[65%] to-75% to-transparent" />
			<div className="flex w-[68%] flex-col items-start gap-2 p-5 pe-2 sm:p-7">
				<p className="text-balance font-semibold text-[#172033] text-[22px] leading-tight tracking-[-0.024em] sm:text-2xl">
					Practice with an AI tutor
				</p>
				<p className="line-clamp-3 max-w-[36ch] text-[#5B6478] text-sm leading-relaxed sm:text-[15px]">
					Choose a topic, speak or type, then review your English together.
				</p>
				<div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
					<span className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-cobalt px-5 py-2 font-semibold text-sm text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]">
						<AudioLines className="size-4 shrink-0" />
						Practice with Emma
					</span>
				</div>
			</div>
		</div>
	);
}

function PreviewPatternProgress({ completed }: { completed: number }) {
	return (
		<span className="flex shrink-0 items-center gap-1 max-sm:gap-0.5" dir="ltr">
			{[1, 2, 3].map((step) => (
				<span
					key={step}
					className={cn(
						"h-1.5 w-2.5 rounded-full sm:w-5",
						step <= completed ? "bg-[#3479D7]" : "bg-[#E3E7ED]",
					)}
				/>
			))}
			<span className="ms-1.5 text-[#5B6478] text-xs tabular-nums max-sm:sr-only">
				{completed}/3
			</span>
		</span>
	);
}

function PreviewLibraryLink({
	phrases = false,
	due,
}: {
	phrases?: boolean;
	due: number;
}) {
	const Icon = phrases ? Layers : PenLine;
	return (
		<div className="flex min-h-12 flex-wrap items-center gap-1 border-[#172033]/[0.08] border-t px-3 py-2 font-medium text-xs max-[360px]:px-2.5 sm:gap-2 sm:px-5 sm:text-sm">
			<Icon className="hidden size-4 text-[#5B6478] sm:block" />
			<span>{phrases ? "Phrase deck" : "Mistake bank"}</span>
			<span
				className={cn(
					"ms-auto rounded-md px-1.5 py-0.5 text-[11px] tabular-nums max-[360px]:px-1 sm:px-2 sm:text-xs",
					phrases
						? "bg-[#EEF7FF] text-[#0062CC]"
						: "bg-[#F4EEFF] text-[#5B21B6]",
				)}
			>
				{due} due
			</span>
			<ChevronRight className="size-3.5 shrink-0 text-[#5B6478] max-[380px]:hidden sm:size-4" />
		</div>
	);
}

function PreviewDailyReviewCards() {
	return (
		<div className="grid grid-cols-2 gap-2.5 text-[#172033] sm:gap-3">
			<Panel className="flex min-w-0 flex-col overflow-hidden">
				<div className={REVIEW_BODY}>
					<p className={REVIEW_TITLE}>Words for today</p>
					<div className="flex flex-1 items-center gap-2 max-[360px]:gap-1 sm:gap-5">
						<SegmentedDeckRing
							newCount={4}
							dueCount={8}
							className="max-[360px]:size-14"
						/>
						<div className="grid gap-1.5 text-[#5B6478] text-xs tabular-nums sm:text-sm">
							<span className="flex items-center gap-1.5">
								<span className="size-2 shrink-0 rounded-full bg-[#1D92FB]" />4
								new
							</span>
							<span className="flex items-center gap-1.5">
								<span className="size-2 shrink-0 rounded-full bg-[#F59E0B]" />8
								due
							</span>
						</div>
					</div>
					<span className={cn(REVIEW_ACTION, "bg-[#EEF7FF] text-[#0062CC]")}>
						Open vocabulary
					</span>
				</div>
				<PreviewLibraryLink phrases due={3} />
			</Panel>

			<Panel className="flex min-w-0 flex-col overflow-hidden">
				<div className={REVIEW_BODY}>
					<div className="flex items-center justify-between gap-1">
						<p className={REVIEW_TITLE}>This week’s focus</p>
						<span className="hidden shrink-0 items-center gap-1 font-normal text-[#5B6478] text-xs tabular-nums sm:inline-flex">
							<Clock3 className="size-3.5" />2 min
						</span>
					</div>
					<ul className="flex flex-1 flex-col justify-center gap-2 text-[13px] leading-snug sm:text-sm">
						{FOCUS_PATTERNS.map((item) => (
							<li
								key={item.key}
								className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 sm:flex-nowrap"
							>
								<span className="min-w-0">{item.name}</span>
								<PreviewPatternProgress completed={item.completed} />
							</li>
						))}
					</ul>
					<span className={cn(REVIEW_ACTION, "bg-[#172033] text-white")}>
						<span className="hidden sm:inline">Resume warm-up</span>
						<span className="flex items-center gap-2 sm:hidden">
							<span>Resume</span>
							<span className="inline-flex shrink-0 items-center gap-1 font-normal text-xs tabular-nums">
								<Clock3 className="size-3.5 max-[360px]:hidden" />2 min
							</span>
						</span>
					</span>
				</div>
				<PreviewLibraryLink due={5} />
			</Panel>
		</div>
	);
}

function PreviewPracticeSection() {
	return (
		<div>
			<p className="mb-2.5 font-semibold text-[#172033] text-[15px] leading-[1.3] tracking-[-0.012em]">
				Practice
			</p>
			<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
				{PRACTICE_TILES.map((item) => {
					const Icon = item.icon;
					return (
						<div
							key={item.id}
							className={cn(
								"flex min-h-[60px] w-full items-center gap-2.5 rounded-2xl border bg-white p-3 text-left shadow-[0_1px_2px_rgba(23,32,51,0.04)] sm:min-h-[64px] sm:gap-3 sm:px-3.5 sm:py-3",
								RULE,
							)}
						>
							<span
								className={cn(
									"flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#172033] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-[rgba(23,32,51,0.06)] ring-inset",
									SKILL_TINT[item.tint],
								)}
							>
								<Icon className="size-4" />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-semibold text-[#172033] text-[13px] leading-snug sm:truncate sm:text-sm">
									{item.title}
								</span>
								<span className="mt-0.5 hidden truncate text-[#5B6478] text-xs leading-snug sm:block">
									{item.hint}
								</span>
							</span>
							<ChevronRight
								strokeWidth={2}
								className="hidden size-4 shrink-0 text-[#8892A4] sm:block"
							/>
						</div>
					);
				})}
			</div>
		</div>
	);
}

function PhoneStatusBar() {
	return (
		<div className="relative z-20 flex h-9 shrink-0 items-center justify-between px-4.5 pt-1 font-semibold text-[#0B0F17] text-[11px]">
			<span>9:41</span>
			<span className="flex items-center gap-1">
				<span className="flex items-end gap-[1.5px]">
					{[3.5, 5.5, 7.5, 9.5].map((height) => (
						<span
							key={height}
							className="w-[2.5px] rounded-[1px] bg-[#0B0F17]"
							style={{ height }}
						/>
					))}
				</span>
				<span className="relative h-[9px] w-[19px] rounded-[2.5px] border border-[#0B0F17]/50 p-[1.5px]">
					<span className="block h-full w-[78%] rounded-[1px] bg-[#0B0F17]" />
				</span>
			</span>
		</div>
	);
}

/**
 * iPhone 17 Pro frame with live UI behind its transparent screen.
 * Screen insets and corner radius match the 1350×2760 frame PNG.
 */
function PhoneFrame({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn("relative isolate aspect-[1350/2760] shrink-0", className)}
		>
			<div
				className="absolute z-0 flex flex-col overflow-hidden rounded-[15.7%/7.2%] bg-white shadow-[0_24px_48px_-12px_rgba(23,32,51,0.26)]"
				style={{ left: "5.2%", right: "5.2%", top: "2.4%", bottom: "2.4%" }}
			>
				{children}
			</div>
			<img
				src="/iphone-17-pro-silver.png"
				alt=""
				width={1350}
				height={2760}
				decoding="async"
				draggable={false}
				className="pointer-events-none relative z-10 size-full select-none"
			/>
		</div>
	);
}

function LiveVoiceMeter() {
	const reduceMotion = useReducedMotion();
	return (
		<span className="flex h-3.5 items-center gap-[2px] text-[#0062CC]">
			{[0.45, 0.85, 1, 0.7, 0.4].map((peak, index) => (
				<motion.span
					// biome-ignore lint/suspicious/noArrayIndexKey: static 5-bar audio meter
					key={index}
					className="h-3 w-[2px] rounded-full bg-current"
					initial={{ scaleY: peak * 0.6 }}
					animate={
						reduceMotion
							? { scaleY: peak * 0.75 }
							: { scaleY: [0.25, peak, 0.4, peak * 0.85] }
					}
					transition={{
						duration: 0.9 + (index % 3) * 0.16,
						repeat: Number.POSITIVE_INFINITY,
						repeatType: "mirror",
						ease: "easeInOut",
					}}
				/>
			))}
		</span>
	);
}

function ConversationPhone() {
	return (
		<PhoneFrame className="w-[246px] xl:w-[270px]">
			<PhoneStatusBar />

			<div className="flex h-10 shrink-0 items-center justify-between gap-1.5 border-[#172033]/10 border-b px-2.5">
				<ChevronLeftIcon className="size-4 shrink-0 text-[#172033]" />
				<span className="min-w-0 flex-1 truncate font-semibold text-[#172033] text-[11.5px] tracking-tight">
					Ordering at a café
				</span>
				<div className="flex shrink-0 items-center gap-1">
					<span className="grid size-6 place-items-center rounded-lg text-[#5B6478]">
						<SettingsIcon className="size-3.5" />
					</span>
					<span className="inline-flex items-center rounded-lg bg-primary px-2 py-1 font-medium text-[10px] text-white leading-none">
						Finish
					</span>
				</div>
			</div>

			<div className="flex min-h-0 flex-1 flex-col px-3 pt-2.5 pb-2.5">
				<div className="mb-1.5 flex shrink-0 items-center gap-2">
					<img
						src="/images/home/tutor-emma.jpg"
						alt=""
						width={64}
						height={64}
						decoding="async"
						className="size-7 shrink-0 rounded-full object-cover object-top"
					/>
					<div className="grid min-w-0 flex-1 grid-cols-2 gap-0.5 rounded-xl bg-[#EEF1F5] p-0.5">
						<span className="flex items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-white px-1.5 py-1.5 font-medium text-[#172033] text-[10px] leading-none shadow-[0_1px_2px_rgba(23,32,51,0.12)]">
							<WaveformIcon className="size-3 shrink-0" />
							Live voice
						</span>
						<span className="flex items-center justify-center gap-1 whitespace-nowrap rounded-[9px] px-1.5 py-1.5 font-medium text-[#5B6478] text-[10px] leading-none">
							<MessageIcon className="size-3 shrink-0" />
							Messages
						</span>
					</div>
				</div>

				<div className="flex min-h-0 flex-1 flex-col justify-end gap-2.5 overflow-hidden py-1.5">
					{CONVERSATION_MESSAGES.map((message) => {
						const learner = message.role === "user";
						return (
							<div
								key={message.id}
								className={cn(
									"flex flex-col items-start",
									learner && "items-end",
								)}
							>
								<p
									className={cn(
										"max-w-[88%] rounded-[14px] px-2.5 py-2 text-[11px] leading-[1.38]",
										learner
											? "rounded-br-[4px] bg-[#0062CC] text-white"
											: "rounded-bl-[4px] bg-[#F0F2F6] text-[#172033]",
									)}
								>
									{message.text}
								</p>
								{!learner ? (
									<span className="ms-1 mt-1 inline-flex text-[#5B6478]">
										<LanguagesIcon className="size-3" />
									</span>
								) : null}
							</div>
						);
					})}
				</div>

				<div className="shrink-0 pt-1.5">
					<div className="mb-2.5 flex items-center justify-center gap-3 font-medium text-[9.5px]">
						<span className="flex items-center gap-1.5 text-[#172033]">
							<span className="flex h-3.5 w-6 items-center rounded-full bg-[#8892A4] p-0.5">
								<span className="size-2.5 rounded-full bg-white" />
							</span>
							No rush
						</span>
						<span className="flex items-center gap-1 text-[#0062CC]">
							<LanguagesIcon className="size-3 shrink-0" />
							Ask in your language
						</span>
					</div>

					<div className="mb-2.5 flex items-center justify-center gap-1.5 text-[10px]">
						<LiveVoiceMeter />
						<span className="font-medium text-[#172033]">Listening</span>
						<span className="border-[#172033]/15 border-s ps-2 text-[#5B6478] tabular-nums">
							14:28 left
						</span>
					</div>

					<div className="grid grid-cols-4 gap-1">
						{VOICE_CONTROLS.map(({ label, icon: Icon, state }) => (
							<div
								key={label}
								className="flex flex-col items-center gap-1 font-medium text-[#5B6478] text-[9px] leading-none"
							>
								<span
									className={cn(
										"grid size-9 place-items-center rounded-full xl:size-10",
										state === "end"
											? "bg-red-600 text-white"
											: state === "active"
												? "bg-[#0062CC] text-white"
												: "bg-[#EEF1F5] text-[#172033]",
									)}
								>
									<Icon className="size-4" />
								</span>
								{label}
							</div>
						))}
					</div>

					<div className="mx-auto mt-2.5 h-[3.5px] w-24 rounded-full bg-[#172033]/20" />
				</div>
			</div>
		</PhoneFrame>
	);
}

export function HeroProductShot() {
	const reduceMotion = useReducedMotion();

	return (
		<div aria-hidden="true" className="relative select-none">
			<div className="[mask-image:linear-gradient(to_bottom,black_76%,transparent)]">
				<div className={cn("overflow-hidden rounded-2xl bg-white", lifted)}>
					<BrowserChrome url="english.now/dashboard" />
					<div className="grid h-[620px] sm:h-[660px] md:h-[680px] md:grid-cols-[216px_minmax(0,1fr)] lg:h-[690px] xl:h-[710px] xl:grid-cols-[240px_minmax(0,1fr)]">
						<PreviewSidebar />
						<div className="min-w-0 overflow-hidden bg-white">
							<PreviewMobileHeader />
							<div className="mx-auto max-w-2xl px-4 pt-4 pb-8 sm:px-6 md:pt-7 lg:mx-0 lg:ml-5 lg:max-w-[568px] lg:px-5 xl:ml-8 xl:max-w-[656px] xl:px-6">
								<div className="mb-6">
									<p className="mb-1 font-medium text-[#5B6478] text-sm">
										Tuesday, November 18
									</p>
									<p className="font-geist-serif font-normal text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em] sm:text-4xl">
										Good morning, Ana
									</p>
								</div>

								<div className="flex flex-col gap-6">
									<PreviewTutorPractice />
									<PreviewDailyReviewCards />
									<PreviewPracticeSection />
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>

			<motion.div
				className="pointer-events-none absolute right-[-8px] bottom-[-14px] z-20 hidden lg:block xl:right-[-28px]"
				initial={reduceMotion ? false : { opacity: 0, y: 18 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.4, duration: 0.65, ease: [0.2, 0.8, 0.2, 1] }}
			>
				<ConversationPhone />
			</motion.div>
		</div>
	);
}
