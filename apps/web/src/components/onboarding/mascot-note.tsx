import { useTranslation } from "@english.now/i18n";
import type { ReactNode } from "react";
import { Mascot } from "@/components/mascot";

/** The mascot's one-line comment under a value screen. */
export function MascotNote({ children }: { children: ReactNode }) {
	const { t } = useTranslation("onboarding");
	return (
		<div className="mx-auto mt-7 flex w-fit max-w-full items-end gap-1.5">
			<Mascot
				mood="encourage"
				ariaLabel={t("welcome.mascotLabel")}
				className="size-18 shrink-0 sm:size-20"
			/>
			<p className="mb-5 max-w-[34ch] text-pretty rounded-[18px] rounded-es-md bg-mist px-4 py-3 font-medium text-[15px] text-ink leading-snug">
				{children}
			</p>
		</div>
	);
}
