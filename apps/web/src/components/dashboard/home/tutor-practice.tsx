import { DEFAULT_CALL_TUTOR_ID } from "@english.now/api/services/call-tutors";
import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { AudioLines, Loader2, Lock, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

const LIQUID_GLASS_CARD = {
	background:
		"linear-gradient(156deg, rgba(255, 255, 255, 0.72) 0%, rgba(246, 250, 255, 0.44) 54%, rgba(235, 246, 255, 0.56) 100%)",
	boxShadow:
		"inset 0 1.5px 1px rgba(255, 255, 255, 0.98), inset 0 -1.5px 2px rgba(29, 146, 251, 0.1), inset 1px 0 1px rgba(255, 255, 255, 0.86), inset -1px 0 1px rgba(145, 210, 255, 0.34), 0 0 0 1px rgba(255, 255, 255, 0.92), 0 0 0 1.5px rgba(29, 146, 251, 0.1), 0 20px 44px -22px rgba(29, 146, 251, 0.18), 0 4px 14px -4px rgba(23, 32, 51, 0.04)",
} as const;

const LIQUID_BLUE_CTA = {
	background: "linear-gradient(180deg, #32AEFF 0%, #1D92FB 58%, #1582EC 100%)",
	boxShadow:
		"inset 0 1.5px 1px rgba(255, 255, 255, 0.56), inset 0 -1.5px 2px rgba(10, 62, 160, 0.22), 0 10px 24px -10px rgba(29, 146, 251, 0.55), 0 2px 6px -1px rgba(29, 146, 251, 0.25)",
} as const;

const LIQUID_CLEAR_PILL = {
	background:
		"linear-gradient(180deg, rgba(255, 255, 255, 0.8) 0%, rgba(244, 249, 255, 0.48) 100%)",
	boxShadow:
		"inset 0 1px 0.5px rgba(255, 255, 255, 0.96), inset 0 -1px 1px rgba(29, 146, 251, 0.08), 0 0 0 1px rgba(23, 32, 51, 0.06), 0 6px 16px -8px rgba(29, 146, 251, 0.16)",
} as const;

const LIQUID_GLASS_ORB = {
	background:
		"linear-gradient(155deg, rgba(255, 255, 255, 0.88) 0%, rgba(235, 247, 255, 0.46) 55%, rgba(210, 236, 255, 0.62) 100%)",
	boxShadow:
		"inset 0 1.5px 1.5px rgba(255, 255, 255, 0.98), inset 0 -2px 4px rgba(29, 146, 251, 0.16), inset 1px 0 1px rgba(255, 255, 255, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.86), 0 14px 30px -12px rgba(29, 146, 251, 0.24)",
} as const;

export default function TutorPractice({ className }: { className?: string }) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const navigate = useNavigate();
	const posthog = usePostHog();
	const queryClient = useQueryClient();
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();

	const [isStarting, setIsStarting] = useState(false);

	const { data: planData } = useQuery(
		trpc.practice.getTodayPlan.queryOptions(),
	);
	const access = planData?.access ?? null;
	const isLocked = Boolean(
		access && !access.isPro && !access.conversation.hasAccess,
	);

	const handleCall = async () => {
		if (isStarting) return;

		if (isLocked) {
			openUpgradeDialog();
			return;
		}

		setIsStarting(true);
		try {
			const response = await fetch(`${env.VITE_SERVER_URL}/api/call/session`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ tutorId: DEFAULT_CALL_TUTOR_ID, topic: null }),
			});

			if (response.status === 403) {
				openUpgradeDialog();
				return;
			}
			if (!response.ok) {
				throw new Error(`Failed to start call: ${response.status}`);
			}

			const { sessionId } = (await response.json()) as { sessionId: string };
			posthog.capture("tutor_call_started", {
				session_id: sessionId,
				tutor_id: DEFAULT_CALL_TUTOR_ID,
				topic: null,
				source: "home_hero",
			});
			void queryClient.invalidateQueries({
				queryKey: trpc.practice.getTodayPlan.queryKey(),
			});
			void queryClient.invalidateQueries({
				queryKey: trpc.practice.getHomeTodayPlan.queryKey(),
			});
			void queryClient.invalidateQueries({
				queryKey: trpc.profile.getUsageLimits.queryKey(),
			});
			navigate({ to: "/call/$sessionId", params: { sessionId } });
		} catch (error) {
			console.error(error);
			toast.error(t("call.startError"));
		} finally {
			setIsStarting(false);
		}
	};

	return (
		<section
			style={LIQUID_GLASS_CARD}
			className={cn(
				"relative isolate flex min-h-[248px] flex-col overflow-hidden rounded-2xl p-6 text-[#172033] backdrop-blur-2xl backdrop-saturate-180 md:p-7",
				className,
			)}
		>
			{/* Clipped liquid-glass optical refraction & whisper-soft blue caustic glow */}
			<div
				aria-hidden="true"
				className="-z-10 pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
			>
				{/* Soft sky-blue liquid caustic refracting from the upper-right */}
				<div className="absolute inset-0 bg-[radial-gradient(64%_86%_at_92%_10%,rgba(40,164,254,0.2)_0%,rgba(96,196,255,0.09)_42%,rgba(40,164,254,0)_74%)]" />
				{/* Whisper-faint cool azure bounce along the lower-left edge */}
				<div className="absolute inset-0 bg-[radial-gradient(56%_70%_at_16%_102%,rgba(29,146,251,0.08)_0%,rgba(29,146,251,0)_68%)]" />
				{/* Subtle lower inner glass rim bounce */}
				<div className="absolute inset-x-8 bottom-0 h-8 rounded-full bg-[radial-gradient(60%_100%_at_50%_100%,rgba(255,255,255,0.75)_0%,rgba(255,255,255,0)_100%)]" />
			</div>

			<div className="relative z-10 flex flex-1 items-center justify-between gap-6">
				<div className="flex min-w-0 max-w-md flex-1 flex-col self-stretch">
					<h2 className="font-semibold text-[#172033] text-[1.625rem] leading-[1.18] tracking-[-0.024em] md:text-[1.75rem]">
						{t("home.tutor.title")}
					</h2>

					<p className="mt-2.5 max-w-[40ch] text-[#5B6478] text-[15px] leading-[1.55]">
						{t("home.tutor.subtitle")}
					</p>

					<div className="mt-auto flex flex-wrap items-center gap-2.5 pt-7">
						<button
							type="button"
							onClick={handleCall}
							disabled={isStarting}
							style={LIQUID_BLUE_CTA}
							className="inline-flex h-10.5 cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-medium text-sm text-white outline-none transition-all duration-150 hover:brightness-[1.04] focus-visible:ring-[#007AFF]/40 focus-visible:ring-[3px] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70"
						>
							{isStarting ? (
								<Loader2 className="size-4 animate-spin" />
							) : isLocked ? (
								<Lock className="size-4" />
							) : (
								<Phone className="size-4" />
							)}
							<span>
								{isStarting
									? t("call.starting")
									: isLocked
										? t("home.continue.unlockPro")
										: t("call.startCall")}
							</span>
						</button>

						<Link
							to="/practice/call"
							style={LIQUID_CLEAR_PILL}
							className="inline-flex h-10.5 items-center justify-center rounded-full px-4 font-medium text-[#172033] text-sm outline-none backdrop-blur-xl backdrop-saturate-180 transition-all duration-150 hover:brightness-[1.03] focus-visible:ring-[#007AFF]/40 focus-visible:ring-[3px] active:scale-[0.97]"
						>
							{t("home.tutor.chooseTopic")}
						</Link>
					</div>
				</div>

				{/* Delicate liquid-glass acoustic orb catching the blue light */}
				<div
					aria-hidden="true"
					className="relative hidden size-36 shrink-0 items-center justify-center sm:flex"
				>
					<span className="absolute inset-0 rounded-full border border-[#28A4FE]/12 bg-[radial-gradient(circle,rgba(40,164,254,0.12)_0%,rgba(40,164,254,0.03)_52%,rgba(40,164,254,0)_74%)]" />
					<span className="absolute inset-4 rounded-full border border-white/75 bg-white/25 backdrop-blur-md" />
					<span
						style={LIQUID_GLASS_ORB}
						className="relative flex size-20 items-center justify-center overflow-hidden rounded-full backdrop-blur-2xl backdrop-saturate-180"
					>
						<span className="pointer-events-none absolute inset-x-2 top-1 h-[44%] rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0)_100%)]" />
						<AudioLines
							className="relative size-7 text-[#1D92FB]"
							strokeWidth={1.85}
						/>
					</span>
				</div>
			</div>
		</section>
	);
}
