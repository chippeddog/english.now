import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useQuery } from "@tanstack/react-query";
import { X, Zap } from "lucide-react";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import {
	ProCheckoutButton,
	ProFeatures,
	ProLegal,
	ProPlans,
	useProOffer,
} from "@/components/pricing/pro-offer";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { openCheckout } from "@/lib/paddle";
import { useTRPC } from "@/utils/trpc";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../ui/dialog";
import { UpgradeMarquee } from "./upgrade-marquee";

type UpgradeDialogContextValue = {
	open: boolean;
	openDialog: () => void;
	closeDialog: () => void;
	setOpen: (open: boolean) => void;
};

const UpgradeDialogContext = createContext<UpgradeDialogContextValue | null>(
	null,
);

export function useUpgradeDialog() {
	const context = useContext(UpgradeDialogContext);

	if (!context) {
		throw new Error(
			"useUpgradeDialog must be used within UpgradeDialogProvider",
		);
	}

	return context;
}

export function UpgradeDialogProvider({ children }: { children: ReactNode }) {
	const posthog = usePostHog();
	const { paddle } = useCapabilities();
	const [open, setOpen] = useState(false);
	const value = useMemo(
		() => ({
			open,
			openDialog: () => {
				if (!paddle) {
					toast.info("Web checkout is unavailable.");
					return;
				}
				posthog.capture("upgrade_dialog_opened");
				setOpen(true);
			},
			closeDialog: () => setOpen(false),
			setOpen,
		}),
		[open, paddle, posthog],
	);

	return (
		<UpgradeDialogContext.Provider value={value}>
			{children}
			{open && <UpgradeDialog open={open} onOpenChange={setOpen} />}
		</UpgradeDialogContext.Provider>
	);
}

export function UpgradeDialogButton() {
	const trpc = useTRPC();
	const { openDialog } = useUpgradeDialog();
	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const canLoadProfile = !isSessionPending && Boolean(session?.user);
	const { data: profile, isPending: isProfilePending } = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: canLoadProfile,
	});

	if (isSessionPending || !session?.user) {
		return null;
	}
	if (isProfilePending || profile?.subscription?.isPro) {
		return null;
	}

	return (
		<button
			type="button"
			aria-label="Upgrade now"
			onClick={openDialog}
			className="hidden cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-logo-gradient px-2.5 py-1.5 font-semibold text-white text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition duration-150 ease-in-out hover:brightness-115 focus:outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] md:flex"
		>
			<Zap className="size-3.5 fill-current text-[#76D9FF]" />
			Pro
		</button>
	);
}

export default function UpgradeDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const trpc = useTRPC();
	const posthog = usePostHog();
	const { t } = useTranslation("app");
	const [isLoading, setIsLoading] = useState(false);
	const { data: session, isPending: isSessionPending } =
		authClient.useSession();
	const { data: profile, isPending: isProfilePending } = useQuery({
		...trpc.profile.get.queryOptions(),
		enabled: open && Boolean(session?.user),
	});
	const offer = useProOffer(
		open && Boolean(session?.user) && !profile?.subscription?.isPro,
	);
	if (
		isSessionPending ||
		!session?.user ||
		isProfilePending ||
		profile?.subscription?.isPro
	)
		return null;

	const { selected } = offer;
	const hasOffer = selected || offer.isLoading;

	const handleCheckout = async (plan: PaddlePlan) => {
		posthog.capture("checkout_started", {
			plan: plan.key,
			price_id: plan.priceId,
			discount_id: plan.discount?.id ?? null,
		});
		setIsLoading(true);
		try {
			if (await openCheckout(plan, session.user.email)) {
				onOpenChange(false);
			} else {
				void offer.refetch();
			}
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				onOpenAutoFocus={(event) => {
					if (event.target instanceof HTMLElement) {
						event.preventDefault();
						event.target.focus({ preventScroll: true });
					}
				}}
				className="upgrade-dialog flex max-h-[min(94dvh,850px)] flex-col gap-0 overflow-hidden rounded-[28px] bg-white p-0 text-ink sm:max-w-[480px]"
			>
				<div className="min-h-0 grow scroll-pb-6 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
					<div className="relative mx-2 mt-2">
						<UpgradeMarquee />
						<DialogClose
							aria-label={t("upgrade.close")}
							className="after:-inset-1.5 absolute top-1.5 right-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-ink shadow-[0_1px_3px_rgb(23_32_51/0.14)] outline-none transition-colors after:absolute hover:bg-mist focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
						>
							<X className="size-5" />
						</DialogClose>
					</div>
					<div className="px-4 pb-6 sm:px-6">
						<div className="mx-auto max-w-88 pt-5 pb-5 text-center">
							<DialogTitle className="font-geist-serif font-semibold text-[1.75rem] leading-[1.1] tracking-[-0.03em] sm:text-[2.25rem] dark:text-ink">
								{t("upgrade.title")}
							</DialogTitle>
							<DialogDescription
								dir="auto"
								className="mt-2 text-balance leading-snug dark:text-[#5B6478]"
							>
								{selected?.trialDays === 7
									? t("upgrade.trialCallout")
									: t("upgrade.cancelAnytime")}
							</DialogDescription>
						</div>

						<ProPlans
							offer={offer}
							disabled={isLoading}
							timezone={profile?.timezone}
						/>
						<ProFeatures className="mt-5" />
					</div>
				</div>
				{hasOffer && (
					<footer className="relative shrink-0 border-ink/8 border-t bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center sm:px-6">
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-linear-to-t from-white to-transparent"
						/>
						<ProCheckoutButton
							offer={offer}
							loading={isLoading}
							onCheckout={(plan) => void handleCheckout(plan)}
						/>
						<ProLegal className="mt-2.5" />
					</footer>
				)}
			</DialogContent>
		</Dialog>
	);
}
