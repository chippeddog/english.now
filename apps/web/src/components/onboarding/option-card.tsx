import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { OPTION_CARD_SHADOW } from "./onboarding-data";

/** The selectable surface behind every answer in onboarding. */
export function OptionCard({
	selected,
	className,
	...props
}: ComponentProps<"button"> & { selected: boolean }) {
	return (
		<button
			type="button"
			aria-pressed={selected}
			className={cn(
				"group relative flex cursor-pointer items-center rounded-2xl text-start transition-[background-color,box-shadow,scale] duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-sky-top/40 motion-safe:active:scale-[0.985]",
				selected
					? "bg-ice shadow-[0_0_0_2px_var(--color-sky-top)]"
					: cn("bg-white hover:bg-[#FAFBFD]", OPTION_CARD_SHADOW),
				className,
			)}
			{...props}
		/>
	);
}
