import type { CALL_TUTORS } from "@english.now/api/services/call-tutors";
import type { CSSProperties, ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";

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

export function TutorCard({
	tutorId,
	title,
	description,
	heading: Heading = "h2",
	children,
}: {
	tutorId: TutorId;
	title: string;
	description: string;
	heading?: "h2" | "h3";
	children: ReactNode;
}) {
	const palette = TUTOR_CARD_PALETTES[tutorId] ?? TUTOR_CARD_PALETTES.emma;

	const cardStyle = {
		"--tutor-surface": palette.surface,
		"--tutor-surface-mid": palette.surfaceMid,
		"--tutor-backdrop": palette.backdrop,
		"--tutor-backdrop-glow": palette.backdropGlow,
		"--tutor-shadow": palette.shadow,
		backgroundColor: palette.surface,
	} as CSSProperties;

	return (
		<div
			style={cardStyle}
			className="@container relative isolate flex min-h-52 overflow-hidden rounded-3xl ring-1 ring-ink/6"
		>
			{/* Calm, unified tutor-tinted main background across the block */}
			<div
				aria-hidden="true"
				className="-z-20 pointer-events-none absolute inset-0 bg-linear-to-r from-[var(--tutor-surface)] to-[var(--tutor-surface-mid)] rtl:bg-linear-to-l"
			/>

			{/* Localized studio shade peeking clearly behind the tutor only */}
			<div
				aria-hidden="true"
				className="-z-10 pointer-events-none absolute inset-y-0 end-0 @lg:w-[44%] w-[50%] opacity-65 [mask-image:radial-gradient(80%_94%_at_72%_50%,black_0%,rgb(0_0_0/0.82)_54%,transparent_90%)] rtl:[mask-image:radial-gradient(80%_94%_at_28%_50%,black_0%,rgb(0_0_0/0.82)_54%,transparent_90%)]"
			>
				<img
					src={`/images/home/tutor-${tutorId}-pose.jpg`}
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
				className="pointer-events-none absolute inset-y-0 start-0 z-[1] @lg:hidden w-[58%] bg-linear-to-r from-[var(--tutor-surface)] via-[var(--tutor-surface)]/70 to-transparent rtl:bg-linear-to-l"
			/>

			{/* Large transparent posed tutor cutout anchored to bottom-end */}
			<img
				src={`/images/home/tutor-${tutorId}-pose-small.webp`}
				alt=""
				style={{
					filter: "drop-shadow(0 10px 24px var(--tutor-shadow))",
				}}
				className="-end-3 @sm:-end-2 pointer-events-none absolute @lg:end-0 bottom-0 z-[2] @lg:h-[130%] h-[116%] w-auto @lg:max-w-[48%] max-w-[49%] @lg:translate-y-[20%] translate-y-[14%] select-none object-contain object-bottom"
			/>

			<div className="relative z-10 flex @sm:w-[62%] w-[59%] flex-col items-start gap-2 @lg:p-7 p-5 @sm:py-6 @sm:ps-6 @lg:pe-2 pe-0">
				<Heading className="text-balance font-semibold @sm:text-2xl text-[22px] leading-tight tracking-[-0.024em]">
					{title}
				</Heading>
				<p className="wrap-anywhere line-clamp-3 @lg:max-w-[36ch] @sm:text-[15px] text-ink/70 text-sm leading-relaxed">
					{description}
				</p>
				<div className="mt-auto flex w-full flex-wrap items-center gap-x-4 gap-y-1 pt-3">
					{children}
				</div>
			</div>
		</div>
	);
}

export function TutorCardButton(props: ButtonProps) {
	return (
		<Button
			variant="cobalt"
			size="lg"
			className="rounded-full @sm:px-5 px-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]"
			{...props}
		/>
	);
}
