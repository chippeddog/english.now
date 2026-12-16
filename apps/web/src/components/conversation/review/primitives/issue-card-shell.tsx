import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ReviewSection({
	title,
	children,
	id,
	detail,
	className,
}: {
	title: string;
	children: ReactNode;
	id?: string;
	detail?: string;
	className?: string;
}) {
	return (
		<section
			id={id}
			className={cn(
				"scroll-mt-24 rounded-3xl bg-white px-5 py-5 text-[#172033] ring-1 ring-[#172033]/[0.06] [overflow-wrap:anywhere] sm:px-7 sm:py-6",
				className,
			)}
		>
			<h2 className="font-semibold text-[21px] leading-tight tracking-tight sm:text-2xl">
				{title}
			</h2>
			{detail && (
				<p className="mt-1 text-[#5B6478] text-sm leading-relaxed">{detail}</p>
			)}
			<div className="divide-y divide-[#172033]/10">{children}</div>
		</section>
	);
}
