import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Takes focus when a step opens. Screen readers announce the new question, and
 * Tab continues from the top of the step.
 */
export function StepHeading({
	title,
	children,
	className,
}: {
	title: string;
	children?: ReactNode;
	className?: string;
}) {
	const ref = useRef<HTMLHeadingElement>(null);
	useEffect(() => ref.current?.focus({ preventScroll: true }), []);

	return (
		<div
			className={cn(
				"mb-7 short:mb-6 text-center [word-break:auto-phrase] sm:mb-8",
				className,
			)}
		>
			<h1
				ref={ref}
				tabIndex={-1}
				className="text-balance font-geist-serif font-normal text-[2rem] text-ink leading-[1.1] tracking-[-0.035em] outline-none sm:text-[2.5rem]"
			>
				{title}
			</h1>
			{children ? (
				<p className="mx-auto mt-2.5 max-w-[44ch] text-balance text-[15px] text-slate-ink leading-normal">
					{children}
				</p>
			) : null}
		</div>
	);
}
