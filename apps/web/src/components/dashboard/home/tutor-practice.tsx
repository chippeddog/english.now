import {
	type CALL_TUTORS,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AudioLines } from "lucide-react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/utils/trpc";

type TutorId = (typeof CALL_TUTORS)[number]["id"];

type TutorCardPalette = {
	surface: string;
	surfaceMid: string;
	backdrop: string;
	backdropGlow: string;
	shadow: string;
};

/** Card tint and studio backdrop shades sampled from each tutor's with-bg portrait. */
export const TUTOR_CARD_PALETTES: Record<TutorId, TutorCardPalette> = {
	emma: {
		surface: "#F5FAFF",
		surfaceMid: "#E6F3FF",
		backdrop: "#7AB8E8",
		backdropGlow: "#B3DCFB",
		shadow: "rgba(28, 92, 150, 0.28)",
	},
	jack: {
		surface: "#FFF9EA",
		surfaceMid: "#FFF2CE",
		backdrop: "#FBCA4E",
		backdropGlow: "#FDE291",
		shadow: "rgba(156, 104, 14, 0.24)",
	},
	priya: {
		surface: "#FFF5EF",
		surfaceMid: "#FFEAE0",
		backdrop: "#FAAB82",
		backdropGlow: "#FCD0B6",
		shadow: "rgba(162, 82, 44, 0.25)",
	},
	leo: {
		surface: "#F6F3FC",
		surfaceMid: "#ECE6FA",
		backdrop: "#9E84CC",
		backdropGlow: "#CBBCEB",
		shadow: "rgba(72, 48, 124, 0.28)",
	},
	maya: {
		surface: "#EEFBF5",
		surfaceMid: "#E0F5EB",
		backdrop: "#79CCA9",
		backdropGlow: "#B3E6D0",
		shadow: "rgba(26, 108, 76, 0.25)",
	},
	marcus: {
		surface: "#F1F6FF",
		surfaceMid: "#E4EEFE",
		backdrop: "#84AAEA",
		backdropGlow: "#B6CFF8",
		shadow: "rgba(38, 76, 154, 0.27)",
	},
	chloe: {
		surface: "#FEF2F5",
		surfaceMid: "#FCE5EB",
		backdrop: "#EC9CB1",
		backdropGlow: "#F7C6D3",
		shadow: "rgba(158, 64, 92, 0.25)",
	},
	david: {
		surface: "#F8F3EC",
		surfaceMid: "#F1E8DD",
		backdrop: "#C9A784",
		backdropGlow: "#E2CEB9",
		shadow: "rgba(112, 82, 52, 0.25)",
	},
};

export default function TutorPractice() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const { data } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			type: "conversation",
			limit: 3,
		}),
	);
	const active = data?.items.find((item) => item.status === "active");
	const tutor = getCallTutor(profile?.preferredTutorId);
	const activeTutor =
		active?.type === "conversation" ? getCallTutor(active.tutorId) : tutor;
	const palette = TUTOR_CARD_PALETTES[tutor.id] ?? TUTOR_CARD_PALETTES.emma;

	const cardStyle = {
		"--tutor-surface": palette.surface,
		"--tutor-surface-mid": palette.surfaceMid,
		"--tutor-backdrop": palette.backdrop,
		"--tutor-backdrop-glow": palette.backdropGlow,
		"--tutor-shadow": palette.shadow,
		backgroundColor: palette.surface,
	} as CSSProperties;

	return (
		<section
			style={cardStyle}
			className="relative isolate flex min-h-52 overflow-hidden rounded-3xl ring-1 ring-[#172033]/6"
		>
			{/* Calm, unified tutor-tinted main background across the block */}
			<div
				aria-hidden="true"
				className="-z-20 pointer-events-none absolute inset-0 bg-linear-to-r from-[var(--tutor-surface)] to-[var(--tutor-surface-mid)] rtl:bg-linear-to-l"
			/>

			{/* Localized studio shade peeking clearly behind the tutor only */}
			<div
				aria-hidden="true"
				className="-z-10 pointer-events-none absolute inset-y-0 end-0 w-[50%] opacity-65 [mask-image:radial-gradient(80%_94%_at_72%_50%,black_0%,rgb(0_0_0/0.82)_54%,transparent_90%)] sm:w-[44%] rtl:[mask-image:radial-gradient(80%_94%_at_28%_50%,black_0%,rgb(0_0_0/0.82)_54%,transparent_90%)]"
			>
				<img
					src={`/images/home/tutor-${tutor.id}-pose.jpg`}
					alt=""
					className="absolute inset-0 size-full scale-115 object-cover object-[50%_18%] opacity-42 blur-xl saturate-120"
				/>
				<div
					className="absolute inset-0"
					style={{
						backgroundImage:
							"radial-gradient(76% 88% at 74% 46%, color-mix(in srgb, var(--tutor-backdrop) 84%, transparent) 0%, color-mix(in srgb, var(--tutor-backdrop-glow) 68%, transparent) 58%, transparent 100%)",
					}}
				/>
			</div>

			{/* Soft foreground readability veil on narrow screens */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-y-0 start-0 z-[1] w-[58%] bg-linear-to-r from-[var(--tutor-surface)] via-[var(--tutor-surface)]/70 to-transparent sm:hidden rtl:bg-linear-to-l"
			/>

			{/* Large transparent posed tutor cutout anchored to bottom-end */}
			<img
				src={`/images/home/tutor-${tutor.id}-pose-transparent.png`}
				alt=""
				style={{
					filter: "drop-shadow(0 10px 24px var(--tutor-shadow))",
				}}
				className="-end-2 pointer-events-none absolute bottom-0 z-[2] h-[116%] w-auto max-w-[49%] translate-y-[14%] select-none object-contain object-bottom sm:end-0 sm:h-[130%] sm:max-w-[48%] sm:translate-y-[20%]"
			/>

			<div className="relative z-10 flex w-full flex-col items-start gap-2 p-5 sm:w-[62%] sm:p-7 sm:pe-2">
				<h2 className="max-w-[60%] text-balance font-semibold text-[22px] leading-tight tracking-[-0.024em] sm:max-w-none sm:text-2xl">
					{t("tutor.title")}
				</h2>
				<p className="wrap-anywhere line-clamp-3 max-w-[60%] text-ink/70 text-sm leading-relaxed sm:max-w-[36ch] sm:text-[15px]">
					{active
						? t("tutor.resumeTopic", {
								name: activeTutor.name,
								topic: active.title,
							})
						: t("tutor.intro")}
				</p>
				<div className="mt-auto flex flex-col items-start gap-x-4 gap-y-1 pt-3 sm:flex-row sm:flex-wrap sm:items-center">
					<Button
						asChild
						variant="cobalt"
						size="lg"
						className="whitespace-nowrap rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]"
					>
						{active ? (
							<Link
								to="/conversation/$sessionId"
								params={{ sessionId: active.id }}
							>
								<AudioLines />
								{t("tutor.resume")}
							</Link>
						) : (
							<Link to="/practice/tutor">
								<AudioLines />
								{t("call.practiceWith", { name: tutor.name })}
							</Link>
						)}
					</Button>
					{active && (
						<Link
							to="/practice/tutor"
							className="py-2 font-medium text-[#0062CC] text-sm hover:underline"
						>
							{t("tutor.new")}
						</Link>
					)}
				</div>
			</div>
		</section>
	);
}
