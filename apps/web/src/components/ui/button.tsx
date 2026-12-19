import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot as SlotPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

const primary = "bg-primary text-primary-foreground hover:bg-primary/90";
const brand =
	"bg-linear-to-t from-sky-bottom to-sky-top font-semibold text-night shadow-[inset_0_1px_1px_rgb(255_255_255/0.35)] hover:brightness-105";
const destructive =
	"bg-destructive text-white hover:brightness-90 dark:text-night dark:hover:brightness-105";

const buttonVariants = cva(
	[
		"wrap-anywhere inline-flex max-w-full shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-lg text-center font-medium text-sm outline-hidden",
		"transition-[background-color,border-color,color,box-shadow,filter,scale] duration-150 ease-out motion-safe:active:scale-[0.98] motion-reduce:transition-none",
		"focus-visible:outline-1 focus-visible:outline-signal focus-visible:ring-[3px] focus-visible:ring-signal/40 aria-invalid:border-destructive aria-invalid:ring-destructive/40",
		"disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
		"[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
	],
	{
		variants: {
			variant: {
				default: primary,
				brand,
				destructive,
				outline:
					"border border-rule-strong bg-background text-ink hover:bg-mist dark:border-input dark:text-foreground dark:hover:bg-accent",
				secondary:
					"bg-mist text-ink hover:bg-track dark:bg-secondary dark:text-secondary-foreground dark:hover:bg-secondary/80",
				ghost: "hover:bg-mist dark:hover:bg-accent",
				link: "text-cobalt underline-offset-4 hover:underline dark:text-sky-top",
				logo: "bg-logo-gradient text-white hover:brightness-125",
				// Compatibility with earlier button names.
				gradientBlue: brand,
				progress: brand,
				gradientblack: primary,
				gradientRed: destructive,
			},
			size: {
				sm: "min-h-8 gap-1.5 px-3 py-1",
				default: "min-h-9 px-4 py-1.5",
				lg: "min-h-10 rounded-[12px] px-5 py-2 font-semibold",
				xl: "min-h-12 rounded-[12px] px-6 py-2.5 text-[0.9375rem]",
				"icon-sm": "size-8",
				icon: "size-10",
				"icon-lg": "size-10 rounded-[12px]",
				"icon-xl":
					"size-12 rounded-[12px] [&_svg:not([class*='size-'])]:size-5",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

type ButtonProps = React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
		loading?: boolean;
	};

function loadingContent(children: React.ReactNode) {
	// Retain the label's dimensions and accessible name while the action runs.
	return (
		<>
			<span className="inline-flex min-w-0 items-center gap-[inherit] opacity-0">
				{children}
			</span>
			<LoaderCircle
				aria-hidden="true"
				strokeWidth={2.5}
				className="absolute inset-0 m-auto motion-safe:animate-spin"
			/>
		</>
	);
}

function preventActivation(event: React.SyntheticEvent) {
	event.preventDefault();
	event.stopPropagation();
}

function Button({
	className,
	variant,
	size,
	asChild = false,
	loading = false,
	disabled,
	children,
	...props
}: ButtonProps) {
	const sharedProps = {
		"data-slot": "button",
		...props,
		"aria-busy": loading || props["aria-busy"],
		disabled: loading || disabled,
		className: cn(
			buttonVariants({ variant, size }),
			loading && "relative disabled:opacity-100 aria-disabled:opacity-100",
			className,
		),
	};

	if (!asChild) {
		return (
			<button type="button" {...sharedProps}>
				{loading ? loadingContent(children) : children}
			</button>
		);
	}

	// Keep the slotted element as the root so links and Radix controls retain their semantics.
	const child = React.Children.only(
		children,
	) as React.ReactElement<React.PropsWithChildren>;
	return (
		<SlotPrimitive.Slot
			{...sharedProps}
			{...(child.type === "a" && { disabled: undefined })}
			{...(sharedProps.disabled && {
				"aria-disabled": true,
				tabIndex: -1,
				onClickCapture: preventActivation,
				onAuxClickCapture: preventActivation,
			})}
		>
			{loading
				? React.cloneElement(
						child,
						undefined,
						loadingContent(child.props.children),
					)
				: child}
		</SlotPrimitive.Slot>
	);
}

export { Button, type ButtonProps, buttonVariants };
