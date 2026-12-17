import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const RULE = "border-[rgba(23,32,51,0.08)]";

export const SKILL_TINT = {
	conversation: "bg-[#C5E0FF]",
	pronunciation: "bg-[#FFD0B5]",
	vocabulary: "bg-[#FFE3A3]",
	grammar: "bg-[#E3D4FF]",
	review: "bg-[#C8F5C4]",
} as const;

const CEFR_BADGE: Record<string, string> = {
	A1: "bg-emerald-50 text-emerald-700",
	A2: "bg-teal-50 text-teal-700",
	B1: "bg-blue-50 text-blue-700",
	B2: "bg-indigo-50 text-indigo-700",
	C1: "bg-purple-50 text-purple-700",
	C2: "bg-rose-50 text-rose-700",
};

export function Panel({ className, ...props }: ComponentProps<"section">) {
	return (
		<section
			className={cn("rounded-2xl border bg-white", RULE, className)}
			{...props}
		/>
	);
}

export function PanelHeader({
	title,
	action,
	className,
}: {
	title: ReactNode;
	action?: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex items-center justify-between gap-3 px-4 pt-4 pb-3",
				className,
			)}
		>
			<h2 className="font-semibold text-[#172033] text-[15px]">{title}</h2>
			{action}
		</div>
	);
}

export function PanelGroup({
	id,
	title,
	className,
	action,
	children,
}: {
	id?: string;
	title?: string;
	className?: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div
			id={id}
			className={cn("min-w-0 scroll-mt-20 lg:scroll-mt-8", className)}
		>
			{title && (
				<PanelHeader
					title={title}
					action={action}
					className="mb-2.5 p-0 tracking-[-0.012em]"
				/>
			)}
			<Panel className="divide-y divide-[rgba(23,32,51,0.08)] overflow-hidden">
				{children}
			</Panel>
		</div>
	);
}

export function CefrBadge({
	level,
	className,
}: {
	level: string;
	className?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex h-6 items-center rounded-md px-2 font-medium text-xs",
				CEFR_BADGE[level] ?? "bg-neutral-100 text-neutral-700",
				className,
			)}
		>
			{level}
		</span>
	);
}

export function ProgressBar({
	value,
	className,
	trackClassName = "bg-[#EEF1F5]",
	fillClassName = "bg-[#3479D7]",
	label,
}: {
	value: number;
	className?: string;
	trackClassName?: string;
	fillClassName?: string;
	label: string;
}) {
	const clamped = Math.min(100, Math.max(0, value));
	return (
		<div
			role="progressbar"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(clamped)}
			className={cn(
				"h-1.5 overflow-hidden rounded-full",
				trackClassName,
				className,
			)}
		>
			<div
				className={cn(
					"h-full rounded-full transition-[width] duration-300",
					fillClassName,
				)}
				style={{ width: `${clamped}%` }}
			/>
		</div>
	);
}
