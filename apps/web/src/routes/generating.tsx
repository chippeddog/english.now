import { env } from "@english.now/env/client";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Check, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { ELEVATED_CARD_SHADOW } from "@/components/onboarding/onboarding-data";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/functions/get-profile";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { dashboardHead } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/generating")({
	beforeLoad: async () => {
		const profile = await getProfile();
		if (!profile?.isOnboardingCompleted) {
			throw redirect({ to: "/onboarding" });
		}
		return { profile };
	},
	head: dashboardHead,
	component: GeneratingPage,
});

const SETUP_STAGES = [
	"Matching your CEFR starting unit",
	"Tailoring speaking scenarios to your goals",
	"Setting up your personalized practice",
] as const;

function GeneratingPage() {
	const navigate = useNavigate();
	const trpc = useTRPC();
	const [error, setError] = useState<string | null>(null);
	const [stageIndex, setStageIndex] = useState(0);
	const kickedOff = useRef(false);

	const enrollmentQuery = useQuery({
		...trpc.content.getEnrollment.queryOptions(),
		refetchInterval: false,
	});

	useEffect(() => {
		if (error) return;
		const timer = setInterval(() => {
			setStageIndex((prev) => Math.min(prev + 1, SETUP_STAGES.length - 1));
		}, 1200);
		return () => clearInterval(timer);
	}, [error]);

	const enrollCourse = useCallback(async () => {
		try {
			const session = await authClient.getSession();
			const headers: Record<string, string> = {
				"Content-Type": "application/json",
			};
			if (session.data?.session) {
				headers.Cookie = `better-auth.session_token=${session.data.session.token}`;
			}

			const res = await fetch(`${env.VITE_SERVER_URL}/api/content/generate`, {
				method: "POST",
				headers,
				credentials: "include",
			});

			const json = (await res.json()) as { status?: string; error?: string };

			if (json.status === "already_exists" || json.status === "enrolled") {
				navigate({ to: "/dashboard" });
				return;
			}

			if (json.error) {
				setError(json.error);
			}
		} catch (err) {
			console.error("Failed to enroll:", err);
			setError("Failed to set up your course. Please try again.");
		}
	}, [navigate]);

	useEffect(() => {
		if (enrollmentQuery.isLoading) return;

		if (enrollmentQuery.data) {
			navigate({ to: "/dashboard" });
			return;
		}

		if (kickedOff.current) return;
		kickedOff.current = true;
		void enrollCourse();
	}, [enrollmentQuery.data, enrollmentQuery.isLoading, enrollCourse, navigate]);

	const retry = useCallback(() => {
		setError(null);
		setStageIndex(0);
		void enrollCourse();
	}, [enrollCourse]);

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F8FA] p-6 text-[#172033]">
			<div
				className={cn(
					"w-full max-w-md rounded-[28px] bg-white p-7 sm:p-8",
					ELEVATED_CARD_SHADOW,
				)}
			>
				<div className="flex justify-center">
					<LogoMark className="size-12" />
				</div>

				<div className="mt-5 text-center">
					<h1 className="font-geist-serif font-normal text-[#16152a] text-[2rem] leading-[1.12] tracking-[-0.03em]">
						Setting up your course
					</h1>
					<p className="mt-2 text-[#5B6478] text-sm leading-relaxed">
						We're preparing your personalized lessons and speaking practice.
					</p>
				</div>

				{!error ? (
					<div className="mt-7 space-y-3">
						{SETUP_STAGES.map((label, index) => {
							const isDone = index < stageIndex;
							const isActive = index === stageIndex;
							return (
								<div
									key={label}
									className={cn(
										"flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors",
										isActive
											? "bg-[#EEF7FF] text-[#172033]"
											: isDone
												? "bg-[#F5F7FA] text-[#172033]"
												: "text-[#8892A4]",
									)}
								>
									<span
										className={cn(
											"flex size-5 shrink-0 items-center justify-center rounded-full",
											isDone
												? "bg-[#1D92FB] text-white"
												: isActive
													? "bg-white text-[#1D92FB] ring-1 ring-[#28A4FE]/30"
													: "bg-[rgba(23,32,51,0.08)]",
										)}
									>
										{isDone ? (
											<Check className="size-3" strokeWidth={3} />
										) : isActive ? (
											<Loader2 className="size-3 animate-spin" />
										) : null}
									</span>
									<span className={cn(isActive && "font-medium")}>{label}</span>
								</div>
							);
						})}
					</div>
				) : (
					<div className="mt-6 space-y-4 text-center">
						<p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 text-sm">
							{error}
						</p>
						<Button
							onClick={retry}
							variant="gradientBlue"
							size="lg"
							className="h-11 w-full cursor-pointer rounded-xl"
						>
							<RefreshCw className="size-4" />
							Try again
						</Button>
					</div>
				)}
			</div>
		</div>
	);
}
