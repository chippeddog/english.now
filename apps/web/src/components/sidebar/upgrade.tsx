"use client";

import { useQuery } from "@tanstack/react-query";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { useTRPC } from "@/utils/trpc";

export default function Upgrade() {
	const trpc = useTRPC();
	const { openDialog } = useUpgradeDialog();
	const { data: profile, isPending } = useQuery(
		trpc.profile.get.queryOptions(),
	);
	if (isPending || profile?.subscription?.isPro) return null;

	return (
		<button
			type="button"
			onClick={openDialog}
			aria-label="Upgrade now"
			className="group flex h-9 w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border-0 border-transparent bg-[radial-gradient(100%_100%_at_50%_0%,#EFFF9B_0%,#D8FF76_60%,#C6F64D_100%)] px-3 py-1 font-medium text-lime-900 text-sm shadow-none transition duration-150 ease-in-out will-change-transform hover:bg-slate-100 hover:brightness-95 focus:shadow-none focus:outline-none focus-visible:shadow-none focus-visible:shadow-outline-indigo active:scale-97 dark:text-slate-100 dark:hover:bg-white/10 dark:hover:text-white"
		>
			<svg
				width="16px"
				height="16px"
				viewBox="0 0 16 16"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="relative"
				aria-label="Upgrade now"
				role="img"
			>
				<title>Upgrade now</title>
				<rect width="16" height="16" rx="8" fill="url(#paint0_linear_1_1999)" />
				<path
					d="M8.66725 4.80043C8.66725 4.30571 8.02563 4.11145 7.75121 4.52307L5.0626 8.55599C4.84108 8.88827 5.07928 9.33335 5.47863 9.33335H7.3339V11.1996C7.3339 11.6943 7.97552 11.8886 8.24994 11.4769L10.9385 7.44401C11.1601 7.11173 10.9219 6.66665 10.5225 6.66665H8.66725V4.80043Z"
					fill="white"
				/>
				<defs>
					<linearGradient
						id="paint0_linear_1_1999"
						x1="8"
						y1="0"
						x2="8"
						y2="16"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#C6F64D" />
						<stop offset="1" />
					</linearGradient>
				</defs>
			</svg>
			Upgrade
		</button>
	);
}
