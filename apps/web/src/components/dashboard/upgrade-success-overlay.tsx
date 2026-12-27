import {
	type CALL_TUTORS,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import confetti from "canvas-confetti";
import { AudioLines } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

type TutorId = (typeof CALL_TUTORS)[number]["id"];

/** Paddle's webhook usually lands within a few seconds. After this we say it's late. */
const SLOW_AFTER_MS = 25_000;

/** Tutors by the side their raised hand is on, so nobody waves into a neighbour. */
const LEFT_HANDED: readonly TutorId[] = ["emma", "david", "chloe", "priya"];
const RIGHT_HANDED: readonly TutorId[] = ["maya", "jack", "marcus"];

/**
 * The learner's own tutor up front, with one friend on each side. Sizes follow
 * the stage height, so the group stays together on a phone held sideways.
 */
function getParty(own: TutorId) {
	const left = LEFT_HANDED.find((id) => id !== own) ?? "emma";
	const right = RIGHT_HANDED.find((id) => id !== own) ?? "maya";
	return [
		{
			id: left,
			spot: "-left-[5%] -bottom-[13%] h-[110%]",
			tilt: -7,
			delay: 0.22,
		},
		{
			id: right,
			spot: "-right-[5%] -bottom-[13%] h-[110%]",
			tilt: 7,
			delay: 0.32,
		},
		{
			id: own,
			spot: "inset-x-0 mx-auto -bottom-[19%] h-[132%]",
			tilt: 3,
			delay: 0.12,
		},
	];
}

const poseSrc = (id: TutorId) => `/images/home/tutor-${id}-pose-small.webp`;

const CONFETTI_COLORS = [
	"#28A4FE",
	"#0062CC",
	"#FFB020",
	"#22C55E",
	"#FF6B8A",
	"#A78BFA",
];
const CONFETTI_MS = 2_400;

/** Classic paper confetti, falling across the whole page behind the window. */
function startConfetti() {
	const endsAt = Date.now() + CONFETTI_MS;
	const timer = window.setInterval(() => {
		if (Date.now() > endsAt) return window.clearInterval(timer);
		// The same density on a phone and on a wide screen.
		const count = Math.max(5, Math.round(window.innerWidth / 110));
		for (let i = 0; i < count; i++) {
			void confetti({
				particleCount: 1,
				angle: 270,
				spread: 50,
				startVelocity: 8 + Math.random() * 30,
				gravity: 0.8,
				drift: Math.random() - 0.5,
				scalar: 1 + Math.random() * 0.6,
				ticks: 340,
				origin: { x: Math.random(), y: -0.03 },
				colors: [
					CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
				],
				// Over the page scrim, under the window at z-51.
				zIndex: 50,
			});
		}
	}, 50);
	return () => {
		window.clearInterval(timer);
		confetti.reset();
	};
}

/** Ask for the subscription until Paddle's webhook has switched Pro on. */
function useProConfirmation(enabled: boolean) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const [isSlow, setIsSlow] = useState(false);
	const { data: billing } = useQuery({
		...trpc.profile.getBillingStatus.queryOptions(),
		enabled,
		staleTime: 0,
		retry: false,
		refetchInterval: ({ state }) =>
			state.data?.isPro && state.data.provider === "paddle"
				? false
				: isSlow
					? 5_000
					: 1_000,
	});
	const isPro = Boolean(billing?.isPro && billing.provider === "paddle");

	useEffect(() => {
		if (!enabled || isPro || isSlow) return;
		const timer = window.setTimeout(() => {
			setIsSlow(true);
			toast.info(t("upgrade.success.slow"), { duration: 10_000 });
		}, SLOW_AFTER_MS);
		return () => window.clearTimeout(timer);
	}, [enabled, isPro, isSlow, t]);

	// Limits, the sidebar and the profile all change with the plan.
	useEffect(() => {
		if (enabled && isPro) void queryClient.invalidateQueries();
	}, [enabled, isPro, queryClient]);

	return { isPro, billing };
}

/** Load the cutouts ahead, so nobody springs up as an empty box. */
function usePartyImages(enabled: boolean, own: TutorId) {
	const [isReady, setIsReady] = useState(false);
	useEffect(() => {
		if (!enabled) return;
		let canceled = false;
		const images = getParty(own).map(({ id }) => {
			const image = new Image();
			image.src = poseSrc(id);
			return image.decode();
		});
		void Promise.allSettled(images).then(() => {
			if (!canceled) setIsReady(true);
		});
		return () => {
			canceled = true;
		};
	}, [enabled, own]);
	return isReady;
}

/**
 * What the learner sees coming back from Paddle. It opens once Pro is really on,
 * and their tutors spring up to celebrate.
 */
export default function UpgradeSuccessOverlay({
	open,
	onClose,
	name,
	tutorId,
	timezone,
}: {
	open: boolean;
	onClose: () => void;
	name?: string;
	tutorId?: string | null;
	timezone: string;
}) {
	const { t, i18n } = useTranslation("app");
	const tutor = getCallTutor(tutorId);
	const { isPro, billing } = useProConfirmation(open);
	const hasImages = usePartyImages(open, tutor.id);
	const contentRef = useRef<HTMLDivElement>(null);

	const trialEnd =
		billing?.status === "trialing" && billing.currentPeriodEnd
			? new Intl.DateTimeFormat(i18n.resolvedLanguage || "en", {
					day: "numeric",
					month: "long",
					timeZone: timezone,
				})
					.format(new Date(billing.currentPeriodEnd))
					// Keep the day and the month on one line.
					.replaceAll(" ", "\u00a0")
			: null;

	return (
		<Dialog
			open={open && isPro && hasImages}
			onOpenChange={(next) => !next && onClose()}
		>
			<DialogContent
				ref={contentRef}
				showCloseButton={false}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					contentRef.current?.focus({ preventScroll: true });
				}}
				// One stray click shouldn't end a moment that happens once.
				onInteractOutside={(event) => event.preventDefault()}
				className="z-51 flex max-h-[calc(100dvh-3.5rem)] flex-col gap-0 rounded-[28px] bg-white p-0 text-ink sm:max-w-[440px]"
			>
				<div
					aria-hidden="true"
					className="relative mx-2 mt-2 aspect-[424/232] max-h-[34dvh] shrink-0 rounded-[22px] bg-linear-to-b from-sky-top to-sky-bottom"
				>
					<div className="absolute inset-0 rounded-[22px] bg-[radial-gradient(70%_80%_at_50%_100%,rgb(255_255_255/0.42),transparent)]" />
					<Party own={tutor.id} />
				</div>

				<div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-6 short:pt-4 pb-4 short:pb-3 text-center sm:px-7">
					<DialogTitle className="font-geist-serif font-normal text-[1.75rem] leading-[1.1] tracking-[-0.03em] sm:text-4xl min-[24rem]:text-[2rem] dark:text-ink">
						{name
							? t("upgrade.success.titleWithName", { name })
							: t("upgrade.success.title")}
					</DialogTitle>
					<DialogDescription className="mx-auto mt-2 max-w-[38ch] text-balance text-[15px] text-slate-ink leading-snug dark:text-slate-ink">
						{trialEnd
							? t("upgrade.success.trial", { date: trialEnd })
							: t("upgrade.success.active")}
					</DialogDescription>
					<Button
						asChild
						variant="cobalt"
						size="xl"
						className="mt-6 short:mt-4 min-h-[52px] w-full rounded-full text-base"
					>
						<Link to="/practice/tutor" replace>
							<AudioLines />
							{t("call.practiceWith", { name: tutor.name })}
						</Link>
					</Button>
					<Button
						variant="ghost"
						size="lg"
						className="mt-1.5 rounded-full font-medium text-slate-ink hover:text-ink"
						onClick={onClose}
					>
						{t("upgrade.success.later")}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

/**
 * The tutors spring up while confetti falls behind the window. Clipped at the
 * stage floor only, so heads and hands rise past the card.
 */
function Party({ own }: { own: TutorId }) {
	const reduceMotion = useReducedMotion();

	useEffect(() => {
		if (!reduceMotion) return startConfetti();
	}, [reduceMotion]);

	return (
		<div className="pointer-events-none absolute inset-0 [clip-path:inset(-6rem_0_0_0_round_22px)]">
			{getParty(own).map(({ id, spot, tilt, delay }) => (
				<motion.div
					key={id}
					className={cn("absolute aspect-3/4 origin-bottom", spot)}
					initial={
						reduceMotion ? false : { y: "125%", rotate: tilt * 2, opacity: 0 }
					}
					animate={{ y: "0%", rotate: 0, opacity: 1 }}
					transition={{
						type: "spring",
						stiffness: 230,
						// Any looser and the cutouts lift their flat edge off the floor.
						damping: 19,
						mass: 0.9,
						delay,
						opacity: { duration: 0.1, delay },
					}}
				>
					<motion.img
						src={poseSrc(id)}
						alt=""
						width={420}
						height={560}
						// Some cutouts are cropped straight down one side. The curve makes it an arm.
						className="size-full origin-bottom rounded-b-[30%_45%] drop-shadow-[0_6px_14px_rgb(11_29_77/0.22)]"
						animate={
							reduceMotion
								? undefined
								: { rotate: [0, tilt / 4, 0], y: [0, -3, 0] }
						}
						transition={{
							duration: 2.6 + delay * 3,
							delay: 1 + delay,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
					/>
				</motion.div>
			))}
		</div>
	);
}
