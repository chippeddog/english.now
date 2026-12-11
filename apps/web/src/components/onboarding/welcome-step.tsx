import { useTranslation } from "@english.now/i18n";
import {
	ArrowRight,
	AudioWaveform,
	Clock,
	MessageCircle,
	Target,
} from "lucide-react";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OPTION_CARD_SHADOW } from "./onboarding-data";

export default function WelcomeStep({
	onNext,
	firstName,
}: {
	onNext: () => void;
	firstName?: string | null;
}) {
	const { t } = useTranslation("onboarding");

	const pillars = [
		{
			icon: MessageCircle,
			tint: "bg-[#C5E0FF]",
			iconColor: "text-[#0F3D75]",
			label: t("welcome.features.conversations"),
		},
		{
			icon: Target,
			tint: "bg-[#E3D4FF]",
			iconColor: "text-[#462683]",
			label: t("welcome.features.personalizedPath"),
		},
		{
			icon: AudioWaveform,
			tint: "bg-[#FFD0B5]",
			iconColor: "text-[#7A3010]",
			label: t("welcome.features.trackProgress"),
		},
	];

	return (
		<div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 lg:py-14">
			<div className="w-full text-center">
				<h1 className="font-geist-serif font-normal text-[#16152a] text-[2.5rem] leading-[1.08] tracking-[-0.04em] sm:text-[3rem]">
					{t("welcome.title")}
				</h1>

				<ul className="mt-8 space-y-2.5 text-left">
					{pillars.map((pillar) => (
						<li
							key={pillar.label}
							className={cn(
								"flex items-center gap-3.5 rounded-2xl bg-white px-4 py-3.5",
								OPTION_CARD_SHADOW,
							)}
						>
							<span
								className={cn(
									"flex size-9 shrink-0 items-center justify-center rounded-xl",
									pillar.tint,
								)}
							>
								<pillar.icon className={cn("size-4", pillar.iconColor)} />
							</span>
							<span className="font-medium text-[#172033] text-[15px]">
								{pillar.label}
							</span>
						</li>
					))}
				</ul>

				<div className="mt-8 flex flex-col items-center gap-3">
					<Button
						size="lg"
						variant="gradientBlue"
						className="h-12 w-full cursor-pointer rounded-xl px-7 font-medium text-[15px]"
						onClick={onNext}
					>
						{t("welcome.cta")}
					</Button>
					<span className="flex items-center gap-1.5 text-[#5B6478] text-xs">
						<Clock className="size-3.5" />
						{t("welcome.estimate")}
					</span>
				</div>
			</div>
		</div>
	);
}
