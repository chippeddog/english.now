import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A block on a public page. Sets the gap above it, so every section breathes the same. */
export function Section({ className, ...props }: ComponentProps<"section">) {
	return <section className={cn("mt-20 md:mt-32", className)} {...props} />;
}

const LAYOUT = {
	/** Title on the left, supporting copy on the right. */
	split:
		"gap-5 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12",
	/** Title above its copy, for a narrow column beside the content. */
	stacked: "gap-4",
	center: "justify-items-center gap-4 text-center",
} as const;

/** Title block for a section. With `as="h1"` it opens the page, at hero size. */
export function SectionHeader({
	as: Title = "h2",
	eyebrow,
	title,
	mutedTitle,
	description,
	action,
	align = "split",
	className,
}: {
	as?: "h1" | "h2";
	/** Short line above the title, such as a step or a date. Sentence case. */
	eyebrow?: ReactNode;
	title: ReactNode;
	/** Second clause of the headline, set in slate. */
	mutedTitle?: ReactNode;
	description?: ReactNode;
	/** A link or control that belongs to the section, under the copy. */
	action?: ReactNode;
	align?: keyof typeof LAYOUT;
	className?: string;
}) {
	return (
		<header className={cn("mb-10 grid md:mb-14", LAYOUT[align], className)}>
			<div>
				{eyebrow ? (
					<p className="mb-4 flex items-center gap-2.5 font-medium text-slate-ink text-sm">
						{eyebrow}
					</p>
				) : null}
				<Title
					className={cn(
						Title === "h1"
							? "title-hero text-balance text-foreground"
							: "title-section text-ink dark:text-white",
						align !== "center" && "max-w-[20ch]",
					)}
				>
					{title}
					{mutedTitle ? (
						<>
							{" "}
							<span className="text-slate-ink">{mutedTitle}</span>
						</>
					) : null}
				</Title>
			</div>
			{description || action ? (
				<div className={cn(align === "split" && "md:pb-1.5")}>
					{description ? (
						<p
							className={cn(
								"max-w-[44ch] text-lg text-slate-ink leading-[1.55] dark:text-slate-400",
								align === "center" && "mx-auto text-balance",
							)}
						>
							{description}
						</p>
					) : null}
					{action ? (
						<div className={align === "center" ? "mt-8" : "mt-4"}>{action}</div>
					) : null}
				</div>
			) : null}
		</header>
	);
}
