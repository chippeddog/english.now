import { useTranslation } from "@english.now/i18n";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon } from "@/components/ui/icons";

/** Only the way back and how far along you are. */
export function OnboardingHeader({
	progress,
	backLabel,
	onBack,
}: {
	/** Hidden once there is nothing left to answer. */
	progress: { current: number; total: number } | null;
	backLabel: string;
	onBack: () => void;
}) {
	const { t } = useTranslation("onboarding");

	return (
		<header className="sticky top-0 z-40 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
			<div className="mx-auto grid h-16 w-full max-w-xl grid-cols-[2.5rem_1fr_2.5rem] items-center gap-3 px-3 sm:px-4">
				<Button
					variant="ghost"
					size="icon"
					aria-label={backLabel}
					title={backLabel}
					onClick={onBack}
					className="text-slate-ink hover:text-ink"
				>
					<ArrowLeftIcon className="size-5 rtl:rotate-180" />
				</Button>
				{progress ? (
					<div
						role="progressbar"
						aria-valuemin={0}
						aria-valuemax={progress.total}
						aria-valuenow={progress.current}
						aria-label={t("header.stepOf", progress)}
						className="h-2 overflow-hidden rounded-full bg-track"
					>
						<div
							className="h-full rounded-full bg-linear-to-t from-sky-bottom to-sky-top transition-[width] duration-500 ease-out motion-reduce:transition-none"
							style={{ width: `${(progress.current / progress.total) * 100}%` }}
						/>
					</div>
				) : null}
			</div>
		</header>
	);
}
