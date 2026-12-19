import { useTranslation } from "@english.now/i18n";
import { MessageIcon, WaveformIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export type TutorChannel = "live" | "messages";

export function ChannelSwitch({
	value,
	onChange,
	disabled,
}: {
	value: TutorChannel;
	onChange: (channel: TutorChannel) => void;
	disabled?: boolean;
}) {
	const { t } = useTranslation("app");
	return (
		<div className="flex w-full min-w-0 max-w-sm gap-1 rounded-2xl bg-[#EEF1F5] p-1 xl:max-w-[480px]">
			{(["live", "messages"] as const).map((channel) => {
				const Icon = channel === "live" ? WaveformIcon : MessageIcon;
				return (
					<button
						key={channel}
						type="button"
						aria-pressed={channel === value}
						disabled={disabled}
						onClick={() => onChange(channel)}
						className={cn(
							"flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 font-medium text-sm transition-colors focus-visible:ring-2 focus-visible:ring-[#007AFF] disabled:cursor-default disabled:opacity-60 sm:text-[15px] xl:min-h-12 xl:text-lg",
							channel === value
								? "bg-white text-[#172033] shadow-[0_1px_3px_rgba(23,32,51,0.12)]"
								: "text-[#5B6478] hover:text-[#172033]",
						)}
					>
						<Icon className="size-[18px] shrink-0 max-[360px]:hidden xl:size-[22px]" />
						{t(`tutor.${channel}`)}
					</button>
				);
			})}
		</div>
	);
}
