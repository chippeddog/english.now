"use client";

import type * as React from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/components/theme-provider";
import { buttonVariants } from "@/components/ui/button";
import { LoaderIcon, XIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/*
 * Toasts are the app speaking up for a moment: a white "lifted fragment" with
 * Ink text, and the meaning carried by a small tinted chip (like the skill-area
 * chips on the dashboard) instead of a full-color fill. The glyph inside the
 * chip draws itself once when the toast arrives (see `.toast-glyph-*` in
 * index.css). Sonner runs unstyled so none of its default chrome leaks through.
 *
 * Sonner injects its own CSS outside Tailwind's layers, so the few properties
 * it still sets on unstyled toasts (focus shadow, dark description and close
 * button colors) need `!` to be overridden.
 */

function ToastGlyph({ children }: { children: React.ReactNode }) {
	return (
		<svg
			viewBox="0 0 20 20"
			fill="none"
			stroke="currentColor"
			strokeWidth={2.25}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className="size-4"
		>
			{children}
		</svg>
	);
}

const toastIcons: ToasterProps["icons"] = {
	success: (
		<ToastGlyph>
			<path
				className="toast-glyph-stroke"
				pathLength={1}
				d="M5 10.5 8.4 14 15 6.75"
			/>
		</ToastGlyph>
	),
	error: (
		<ToastGlyph>
			<path className="toast-glyph-stroke" pathLength={1} d="m6.5 6.5 7 7" />
			<path className="toast-glyph-stroke" pathLength={1} d="m13.5 6.5-7 7" />
		</ToastGlyph>
	),
	warning: (
		<ToastGlyph>
			<path className="toast-glyph-stroke" pathLength={1} d="M10 5v6" />
			<path className="toast-glyph-dot" d="M10 14.75h.01" />
		</ToastGlyph>
	),
	info: (
		<ToastGlyph>
			<path className="toast-glyph-dot" d="M10 5.5h.01" />
			<path className="toast-glyph-stroke" pathLength={1} d="M10 9v6" />
		</ToastGlyph>
	),
	loading: (
		<LoaderIcon
			aria-hidden="true"
			strokeWidth={2.5}
			className="size-4 motion-safe:animate-spin"
		/>
	),
	close: <XIcon aria-hidden="true" strokeWidth={2.5} className="size-3" />,
};

const toastShadow =
	"0 0 0 1px rgb(23 32 51 / 0.07), 0 1px 2px rgb(23 32 51 / 0.04), 0 12px 24px -8px rgb(23 32 51 / 0.12), 0 28px 44px -20px rgb(23 32 51 / 0.16)";
const toastShadowDark =
	"0 0 0 1px rgb(255 255 255 / 0.08), 0 16px 40px -12px rgb(0 0 0 / 0.6)";

/* Each type only sets the chip's tone; the surface stays white. */
const tone = {
	neutral:
		"[--toast-tone:#5B6478] [--toast-tone-bg:#F5F7FA] dark:[--toast-tone:#94A3B8] dark:[--toast-tone-bg:rgb(255_255_255/0.06)]",
	success:
		"[--toast-tone:#16A34A] [--toast-tone-bg:#E8F8EE] dark:[--toast-tone:#4ADE80] dark:[--toast-tone-bg:rgb(34_197_94/0.16)]",
	error:
		"[--toast-tone:#DC2626] [--toast-tone-bg:#FEEFEF] dark:[--toast-tone:#F87171] dark:[--toast-tone-bg:rgb(239_68_68/0.16)]",
	warning:
		"[--toast-tone:#C2690A] [--toast-tone-bg:#FFF4DC] dark:[--toast-tone:#FBBF24] dark:[--toast-tone-bg:rgb(245_158_11/0.16)]",
	info: "[--toast-tone:#1D92FB] [--toast-tone-bg:#EEF7FF] dark:[--toast-tone:#28A4FE] dark:[--toast-tone-bg:rgb(40_164_254/0.16)]",
};

const Toaster = ({
	className,
	style,
	toastOptions,
	...props
}: ToasterProps) => {
	const { resolvedTheme } = useTheme();
	const classNames = toastOptions?.classNames;

	return (
		<Sonner
			theme={resolvedTheme as ToasterProps["theme"]}
			position="top-center"
			gap={10}
			offset={{ top: 20 }}
			mobileOffset={{
				top: "max(12px, env(safe-area-inset-top))",
				left: 12,
				right: 12,
			}}
			closeButton
			icons={toastIcons}
			className={cn("toaster", className)}
			toastOptions={{
				...toastOptions,
				unstyled: true,
				classNames: {
					...classNames,
					toast: cn(
						"group/toast flex w-full items-start gap-3 rounded-2xl bg-white p-3 ps-4 font-sans text-ink has-[>[data-icon]]:ps-3",
						"focus-visible:![box-shadow:var(--toast-shadow)] [box-shadow:var(--toast-shadow)] dark:bg-[#121A2B] dark:text-[#F1F5F9] dark:[--toast-shadow:var(--toast-shadow-dark)]",
						"focus-visible:!outline-2 focus-visible:!outline-signal focus-visible:!outline-offset-2",
						// Only the front toast shows its content while the stack is collapsed.
						"[&[data-expanded=false][data-front=false]>*]:opacity-0",
						tone.neutral,
						classNames?.toast,
					),
					success: cn(tone.success, classNames?.success),
					error: cn(tone.error, classNames?.error),
					warning: cn(tone.warning, classNames?.warning),
					info: cn(tone.info, classNames?.info),
					icon: cn(
						"relative flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-(--toast-tone-bg) text-(--toast-tone)",
						classNames?.icon,
					),
					content: cn(
						"flex min-w-0 flex-1 flex-col gap-0.5 py-1.5",
						classNames?.content,
					),
					title: cn(
						"font-medium text-[0.875rem] leading-5 tracking-[-0.006em] group-has-[[data-description]]/toast:font-semibold",
						classNames?.title,
					),
					description: cn(
						"dark:!text-[#94A3B8] text-[#5B6478] text-[0.8125rem] leading-[1.125rem]",
						classNames?.description,
					),
					actionButton: cn(
						buttonVariants({ variant: "secondary", size: "sm" }),
						"shrink-0 self-center rounded-[10px] px-3 font-semibold text-[0.8125rem]",
						classNames?.actionButton,
					),
					cancelButton: cn(
						buttonVariants({ variant: "ghost", size: "sm" }),
						"shrink-0 self-center rounded-[10px] px-2.5 text-[#5B6478] text-[0.8125rem] hover:text-ink",
						classNames?.cancelButton,
					),
					closeButton: cn(
						"-top-2 -start-2 absolute z-10 flex size-5 cursor-pointer items-center justify-center rounded-full bg-white text-[#5B6478] opacity-0 shadow-[0_0_0_1px_rgb(23_32_51/0.1),0_2px_4px_rgb(23_32_51/0.08)] outline-none transition-opacity duration-150",
						"hover:text-ink focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-signal/40 group-hover/toast:opacity-100 [@media(hover:none)]:hidden",
						"dark:!bg-[#1B2438] dark:!text-[#94A3B8] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)]",
						classNames?.closeButton,
					),
				},
			}}
			style={
				{
					"--width": "372px",
					"--toast-shadow": toastShadow,
					"--toast-shadow-dark": toastShadowDark,
					...style,
				} as React.CSSProperties
			}
			{...props}
		/>
	);
};

export { Toaster };
