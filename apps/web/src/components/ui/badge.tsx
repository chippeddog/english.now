import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";
import type { CefrLevel } from "@/types/lesson";

// Match the sidebar's active pill, with a tint for each level.
const levelSurface =
	"border-0 bg-linear-to-b font-semibold tabular-nums shadow-[0_2px_6px_-2px_currentColor] inset-shadow-[0_1px_0_rgba(255,255,255,0.95)] ring-1 dark:inset-shadow-white/10";

const levelVariants = {
	A1: `${levelSurface} from-emerald-500/6 to-emerald-500/11 text-emerald-700 shadow-emerald-500/15 ring-emerald-500/20 dark:text-emerald-400`,
	A2: `${levelSurface} from-teal-500/6 to-teal-500/11 text-teal-700 shadow-teal-500/15 ring-teal-500/20 dark:text-teal-400`,
	B1: `${levelSurface} from-sky-top/6 to-sky-top/11 text-cobalt shadow-sky-bottom/15 ring-sky-top/20 dark:text-blue-400`,
	B2: `${levelSurface} from-indigo-500/6 to-indigo-500/11 text-indigo-700 shadow-indigo-500/15 ring-indigo-500/20 dark:text-indigo-400`,
	C1: `${levelSurface} from-purple-500/6 to-purple-500/11 text-purple-700 shadow-purple-500/15 ring-purple-500/20 dark:text-purple-400`,
	C2: `${levelSurface} from-rose-500/6 to-rose-500/11 text-rose-700 shadow-rose-500/15 ring-rose-500/20 dark:text-rose-400`,
} satisfies Record<CefrLevel, string>;

export function cefrBadgeClass(level: string) {
	return Object.hasOwn(levelVariants, level)
		? levelVariants[level as CefrLevel]
		: "bg-neutral-100 text-neutral-700";
}

const badgeVariants = cva(
	"inline-flex items-center rounded-md border px-2.5 py-0.5 font-semibold text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
	{
		variants: {
			variant: {
				default:
					"border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
				secondary:
					"border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
				destructive:
					"border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
				outline: "text-foreground",
				...levelVariants,
				// Mastery variants
				notStarted:
					"border-gray-400/50 bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
				struggling:
					"border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-400",
				learning:
					"border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400",
				mastered:
					"border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<div className={cn(badgeVariants({ variant }), className)} {...props} />
	);
}

export { Badge, badgeVariants };
