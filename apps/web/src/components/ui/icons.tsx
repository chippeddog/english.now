import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared UI icon system inspired by Central Icons:
 * - 24x24 optical grid (20x20 live area, 2px padding)
 * - Medium corner radius (2px)
 * - 2px stroke weight with round caps and joins
 * - Supports both "outlined" (default) and "filled" variants
 */
export type IconVariant = "filled" | "outlined";

export interface IconProps extends SVGProps<SVGSVGElement> {
	size?: number | string;
	variant?: IconVariant;
}

export type AppIcon = ComponentType<IconProps>;

export function createIcon(
	displayName: string,
	renderOutlined: () => ReactNode,
	renderFilled?: () => ReactNode,
): AppIcon {
	function Icon({
		size,
		width,
		height,
		strokeWidth = 2,
		variant = "outlined",
		className,
		"aria-label": ariaLabel,
		"aria-hidden": ariaHidden,
		...props
	}: IconProps) {
		const isDecorative = !ariaLabel && ariaHidden !== false;
		const content =
			variant === "filled" && renderFilled ? renderFilled() : renderOutlined();

		return (
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				width={size ?? width ?? 24}
				height={size ?? height ?? 24}
				fill="none"
				stroke="currentColor"
				strokeWidth={strokeWidth}
				strokeLinecap="round"
				strokeLinejoin="round"
				role={isDecorative ? undefined : "img"}
				aria-label={ariaLabel}
				aria-hidden={isDecorative ? true : ariaHidden}
				className={cn("shrink-0", className)}
				{...props}
			>
				{ariaLabel ? <title>{ariaLabel}</title> : null}
				{content}
			</svg>
		);
	}

	Icon.displayName = displayName;
	return Icon;
}

/* -------------------------------------------------------------------------- */
/* Navigation & Layout                                                        */
/* -------------------------------------------------------------------------- */

export const HomeIcon = createIcon(
	"HomeIcon",
	() => (
		<>
			<path d="M4.6 9.2L10.6 3.85Q12 2.6 13.4 3.85L19.4 9.2Q20 9.75 20 10.6V19A2 2 0 0 1 18 21H6A2 2 0 0 1 4 19V10.6Q4 9.75 4.6 9.2Z" />
			<path d="M9.5 21V15.5A2 2 0 0 1 11.5 13.5H12.5A2 2 0 0 1 14.5 15.5V21" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M3.6 9.05L10.55 3.15Q12 1.95 13.45 3.15L20.4 9.05Q21 9.55 21 10.4V19A2 2 0 0 1 19 21H14.5V15.5A1.5 1.5 0 0 0 13 14H11A1.5 1.5 0 0 0 9.5 15.5V21H5A2 2 0 0 1 3 19V10.4Q3 9.55 3.6 9.05Z"
		/>
	),
);

export const BookOpenIcon = createIcon(
	"BookOpenIcon",
	() => (
		<>
			<path d="M12 6.5A2.5 2.5 0 0 0 9.5 4H5A2 2 0 0 0 3 6V16A2 2 0 0 0 5 18H9.5A2.5 2.5 0 0 1 12 20.5" />
			<path d="M12 6.5A2.5 2.5 0 0 1 14.5 4H19A2 2 0 0 1 21 6V16A2 2 0 0 1 19 18H14.5A2.5 2.5 0 0 0 12 20.5" />
			<path d="M12 6.5V20.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M4.5 3.5H8.5A2.5 2.5 0 0 1 11 6V20.5A2.5 2.5 0 0 0 8.5 18H4.5A2 2 0 0 1 2.5 16V5.5A2 2 0 0 1 4.5 3.5Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M19.5 3.5H15.5A2.5 2.5 0 0 0 13 6V20.5A2.5 2.5 0 0 1 15.5 18H19.5A2 2 0 0 0 21.5 16V5.5A2 2 0 0 0 19.5 3.5Z"
			/>
		</>
	),
);

export const MapIcon = createIcon(
	"MapIcon",
	() => (
		<>
			<path d="M3 6.5L9 4L15 6.5L21 4V17.5L15 20L9 17.5L3 20V6.5Z" />
			<path d="M9 4V17.5" />
			<path d="M15 6.5V20" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M2.75 6.95C2.75 6.38 3.1 5.86 3.63 5.65L7.48 4.15C7.94 3.97 8.4 4.31 8.4 4.8V16.65C8.4 17 8.19 17.32 7.86 17.45L4.02 18.95C3.33 19.22 2.75 18.71 2.75 17.97V6.95Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M9.6 4.8C9.6 4.31 10.06 3.97 10.52 4.15L13.86 5.45C14.19 5.58 14.4 5.9 14.4 6.25V18.6C14.4 19.09 13.94 19.43 13.48 19.25L10.14 17.95C9.81 17.82 9.6 17.5 9.6 17.15V4.8Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M15.6 6.25C15.6 5.9 15.81 5.58 16.14 5.45L19.98 3.95C20.67 3.68 21.25 4.19 21.25 4.93V16.45C21.25 17.02 20.9 17.54 20.37 17.75L16.52 19.25C16.06 19.43 15.6 19.09 15.6 18.6V6.25Z"
			/>
		</>
	),
);

export const FlashcardsIcon = createIcon(
	"FlashcardsIcon",
	() => (
		<>
			<path d="M10.625 7.17798L10.855 4.98935C10.9705 3.89083 11.9546 3.0939 13.0531 3.20936L19.0203 3.83653C20.1188 3.95199 20.9157 4.93611 20.8003 6.03463L19.8595 14.9853C19.744 16.0838 18.7599 16.8808 17.6614 16.7653L14.0011 16.3806" />
			<path d="M6.29841 20.7643L12.2655 20.1372C13.3641 20.0217 14.161 19.0376 14.0455 17.9391L13.1048 8.98837C12.9893 7.88985 12.0052 7.09292 10.9067 7.20838L4.93954 7.83555C3.84102 7.95101 3.0441 8.93514 3.15956 10.0337L4.10031 18.9844C4.21577 20.0829 5.19989 20.8798 6.29841 20.7643Z" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M10.09 5.13L10.14 4.66A2.5 2.5 0 0 1 12.88 2.44L19.35 3.12A2.5 2.5 0 0 1 21.57 5.86L20.58 15.31A2.5 2.5 0 0 1 17.83 17.54L16.15 17.36L15.22 8.52A3.9 3.9 0 0 0 10.93 5.04Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M4.61 7.12L11.08 6.44A2.5 2.5 0 0 1 13.82 8.66L14.82 18.11A2.5 2.5 0 0 1 12.59 20.86L6.13 21.54A2.5 2.5 0 0 1 3.38 19.31L2.39 9.86A2.5 2.5 0 0 1 4.61 7.12Z"
			/>
		</>
	),
);

export const BookAIcon = createIcon(
	"BookAIcon",
	() => (
		<>
			<path d="M5 19V5A2 2 0 0 1 7 3H17A2 2 0 0 1 19 5V17H7A2 2 0 0 0 5 19A2 2 0 0 0 7 21H19" />
			<path d="M9.5 13.5L11.7 8.1C11.82 7.82 12.18 7.82 12.3 8.1L14.5 13.5" />
			<path d="M10.35 11.75H13.65" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M6.5 2.5H18A2 2 0 0 1 20 4.5V16.5A1 1 0 0 1 19 17.5H7.2A1.2 1.2 0 0 0 7.2 19.9H19A1 1 0 0 1 20 20.9A0.6 0.6 0 0 1 19.4 21.5H6.8A2.8 2.8 0 0 1 4 18.7V5A2.5 2.5 0 0 1 6.5 2.5ZM11.05 6.45L8.7 13.15A0.85 0.85 0 0 0 9.5 14.3H9.7A0.85 0.85 0 0 0 10.5 13.72L10.9 12.5H13.1L13.5 13.72A0.85 0.85 0 0 0 14.3 14.3H14.5A0.85 0.85 0 0 0 15.3 13.15L12.95 6.45A1 1 0 0 0 11.05 6.45ZM12 8.75L11.35 10.9H12.65L12 8.75Z"
		/>
	),
);

export const BookTextIcon = createIcon(
	"BookTextIcon",
	() => (
		<>
			<path d="M5 19V5A2 2 0 0 1 7 3H17A2 2 0 0 1 19 5V17H7A2 2 0 0 0 5 19A2 2 0 0 0 7 21H19" />
			<path d="M9 8H15" />
			<path d="M9 12H13.5" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M6.5 2.5H18A2 2 0 0 1 20 4.5V16.5A1 1 0 0 1 19 17.5H7.2A1.2 1.2 0 0 0 7.2 19.9H19A1 1 0 0 1 20 20.9A0.6 0.6 0 0 1 19.4 21.5H6.8A2.8 2.8 0 0 1 4 18.7V5A2.5 2.5 0 0 1 6.5 2.5ZM8.5 7A1 1 0 0 0 8.5 9H15.5A1 1 0 0 0 15.5 7H8.5ZM8.5 11A1 1 0 0 0 8.5 13H13.5A1 1 0 0 0 13.5 11H8.5Z"
		/>
	),
);

export const BookPlusIcon = createIcon(
	"BookPlusIcon",
	() => (
		<>
			<path d="M5 19V5A2 2 0 0 1 7 3H17A2 2 0 0 1 19 5V17H7A2 2 0 0 0 5 19A2 2 0 0 0 7 21H19" />
			<path d="M12 7.5V12.5" />
			<path d="M9.5 10H14.5" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M6.5 2.5H18A2 2 0 0 1 20 4.5V16.5A1 1 0 0 1 19 17.5H7.2A1.2 1.2 0 0 0 7.2 19.9H19A1 1 0 0 1 20 20.9A0.6 0.6 0 0 1 19.4 21.5H6.8A2.8 2.8 0 0 1 4 18.7V5A2.5 2.5 0 0 1 6.5 2.5ZM11 7.5A1 1 0 0 1 13 7.5V9H14.5A1 1 0 1 1 14.5 11H13V12.5A1 1 0 1 1 11 12.5V11H9.5A1 1 0 1 1 9.5 9H11V7.5Z"
		/>
	),
);

export const WaveformIcon = createIcon(
	"WaveformIcon",
	() => (
		<>
			<path d="M4 10V14" />
			<path d="M8 6.5V17.5" />
			<path d="M12 4V20" />
			<path d="M16 7.5V16.5" />
			<path d="M20 10.5V13.5" />
		</>
	),
	() => (
		<>
			<rect
				x="2.4"
				y="9.2"
				width="2.4"
				height="5.6"
				rx="1.2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="6.6"
				y="5.5"
				width="2.4"
				height="13"
				rx="1.2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="10.8"
				y="3"
				width="2.4"
				height="18"
				rx="1.2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="15"
				y="6.5"
				width="2.4"
				height="11"
				rx="1.2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="19.2"
				y="9.2"
				width="2.4"
				height="5.6"
				rx="1.2"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const LayoutGridIcon = createIcon(
	"LayoutGridIcon",
	() => (
		<>
			<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="2" />
			<rect x="14" y="3.5" width="6.5" height="6.5" rx="2" />
			<rect x="3.5" y="14" width="6.5" height="6.5" rx="2" />
			<rect x="14" y="14" width="6.5" height="6.5" rx="2" />
		</>
	),
	() => (
		<>
			<rect
				x="3"
				y="3"
				width="7.75"
				height="7.75"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="13.25"
				y="3"
				width="7.75"
				height="7.75"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="3"
				y="13.25"
				width="7.75"
				height="7.75"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="13.25"
				y="13.25"
				width="7.75"
				height="7.75"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const CompassIcon = createIcon(
	"CompassIcon",
	() => (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M15.8 8.2L13.8 13.8L8.2 15.8L10.2 10.2L15.8 8.2Z" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12 2.5A9.5 9.5 0 1 0 12 21.5A9.5 9.5 0 1 0 12 2.5ZM16.1 7.9L13.95 13.95L7.9 16.1L10.05 10.05L16.1 7.9Z"
		/>
	),
);

export const LayersIcon = createIcon(
	"LayersIcon",
	() => (
		<>
			<path d="M12 3.5L20.5 8L12 12.5L3.5 8L12 3.5Z" />
			<path d="M3.5 12L12 16.5L20.5 12" />
			<path d="M3.5 16L12 20.5L20.5 16" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M11.15 2.95A1.8 1.8 0 0 1 12.85 2.95L20.85 7.2C21.55 7.57 21.55 8.53 20.85 8.9L12.85 13.15A1.8 1.8 0 0 1 11.15 13.15L3.15 8.9C2.45 8.53 2.45 7.57 3.15 7.2L11.15 2.95Z"
			/>
			<path d="M3.5 12.5L12 17L20.5 12.5" />
			<path d="M3.5 16.5L12 21L20.5 16.5" />
		</>
	),
);

export const MenuIcon = createIcon("MenuIcon", () => (
	<>
		<path d="M4 7H20" />
		<path d="M4 12H20" />
		<path d="M4 17H20" />
	</>
));

export const EllipsisIcon = createIcon(
	"EllipsisIcon",
	() => (
		<>
			<circle cx="5.5" cy="12" r="1.25" fill="currentColor" stroke="none" />
			<circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
			<circle cx="18.5" cy="12" r="1.25" fill="currentColor" stroke="none" />
		</>
	),
	() => (
		<>
			<circle cx="5.5" cy="12" r="1.75" fill="currentColor" stroke="none" />
			<circle cx="12" cy="12" r="1.75" fill="currentColor" stroke="none" />
			<circle cx="18.5" cy="12" r="1.75" fill="currentColor" stroke="none" />
		</>
	),
);

export const SettingsIcon = createIcon(
	"SettingsIcon",
	() => (
		<>
			<path d="M9.42 5.6Q9.87 5.44 9.85 4.24Q9.93 3.04 10.72 2.89A9.2 9.2 0 0 1 13.28 2.89Q14.07 3.04 14.15 4.24Q14.13 5.44 14.58 5.6A6.9 6.9 0 0 1 16.25 6.56Q16.62 6.87 17.64 6.26Q18.73 5.73 19.25 6.34A9.2 9.2 0 0 1 20.53 8.55Q20.8 9.31 19.79 9.98Q18.75 10.57 18.83 11.04A6.9 6.9 0 0 1 18.83 12.96Q18.75 13.43 19.79 14.02Q20.8 14.69 20.53 15.45A9.2 9.2 0 0 1 19.25 17.66Q18.73 18.27 17.64 17.74Q16.62 17.13 16.25 17.44A6.9 6.9 0 0 1 14.58 18.4Q14.13 18.56 14.15 19.76Q14.07 20.96 13.28 21.11A9.2 9.2 0 0 1 10.72 21.11Q9.93 20.96 9.85 19.76Q9.87 18.56 9.42 18.4A6.9 6.9 0 0 1 7.75 17.44Q7.38 17.13 6.36 17.74Q5.27 18.27 4.75 17.66A9.2 9.2 0 0 1 3.47 15.45Q3.2 14.69 4.21 14.02Q5.25 13.43 5.17 12.96A6.9 6.9 0 0 1 5.17 11.04Q5.25 10.57 4.21 9.98Q3.2 9.31 3.47 8.55A9.2 9.2 0 0 1 4.75 6.34Q5.27 5.73 6.36 6.26Q7.38 6.87 7.75 6.56A6.9 6.9 0 0 1 9.42 5.6Z" />
			<circle cx="12" cy="12" r="2.75" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M9.34 5.42Q9.81 5.25 9.77 3.95Q9.84 2.65 10.66 2.49A9.6 9.6 0 0 1 13.34 2.49Q14.16 2.65 14.23 3.95Q14.19 5.25 14.66 5.42A7.1 7.1 0 0 1 16.37 6.41Q16.75 6.72 17.85 6.04Q19.02 5.45 19.56 6.09A9.6 9.6 0 0 1 20.9 8.4Q21.18 9.19 20.08 9.91Q18.94 10.52 19.03 11.01A7.1 7.1 0 0 1 19.03 12.99Q18.94 13.48 20.08 14.09Q21.18 14.81 20.9 15.6A9.6 9.6 0 0 1 19.56 17.91Q19.02 18.55 17.85 17.96Q16.75 17.28 16.37 17.59A7.1 7.1 0 0 1 14.66 18.58Q14.19 18.75 14.23 20.05Q14.16 21.35 13.34 21.51A9.6 9.6 0 0 1 10.66 21.51Q9.84 21.35 9.77 20.05Q9.81 18.75 9.34 18.58A7.1 7.1 0 0 1 7.63 17.59Q7.25 17.28 6.15 17.96Q4.98 18.55 4.44 17.91A9.6 9.6 0 0 1 3.1 15.6Q2.82 14.81 3.92 14.09Q5.06 13.48 4.97 12.99A7.1 7.1 0 0 1 4.97 11.01Q5.06 10.52 3.92 9.91Q2.82 9.19 3.1 8.4A9.6 9.6 0 0 1 4.44 6.09Q4.98 5.45 6.15 6.04Q7.25 6.72 7.63 6.41A7.1 7.1 0 0 1 9.34 5.42ZM12 8.9A3.1 3.1 0 1 0 12 15.1A3.1 3.1 0 1 0 12 8.9Z"
		/>
	),
);

export const LogOutIcon = createIcon(
	"LogOutIcon",
	() => (
		<>
			<path d="M10 4H6A2 2 0 0 0 4 6V18A2 2 0 0 0 6 20H10" />
			<path d="M10 12H20" />
			<path d="M16 8L20 12L16 16" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M5 3H11.5A2 2 0 0 1 13.5 5V10.8H9.5A1.2 1.2 0 0 0 9.5 13.2H13.5V19A2 2 0 0 1 11.5 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3Z"
			/>
			<path d="M10.5 12H20" />
			<path d="M16.25 8.25L20 12L16.25 15.75" />
		</>
	),
);

export const ArrowLeftIcon = createIcon("ArrowLeftIcon", () => (
	<>
		<path d="M19 12H5" />
		<path d="M11 6L5 12L11 18" />
	</>
));

export const ArrowRightIcon = createIcon("ArrowRightIcon", () => (
	<>
		<path d="M5 12H19" />
		<path d="M13 6L19 12L13 18" />
	</>
));

export const ArrowUpIcon = createIcon("ArrowUpIcon", () => (
	<>
		<path d="M12 19V5" />
		<path d="M6 11L12 5L18 11" />
	</>
));

export const ChevronLeftIcon = createIcon("ChevronLeftIcon", () => (
	<path d="M15 6L9 12L15 18" />
));

export const ChevronRightIcon = createIcon("ChevronRightIcon", () => (
	<path d="M9 6L15 12L9 18" />
));

export const ChevronDownIcon = createIcon("ChevronDownIcon", () => (
	<path d="M6 9L12 15L18 9" />
));

export const ChevronUpIcon = createIcon("ChevronUpIcon", () => (
	<path d="M6 15L12 9L18 15" />
));

export const ChevronsUpDownIcon = createIcon("ChevronsUpDownIcon", () => (
	<>
		<path d="M8 9L12 5L16 9" />
		<path d="M8 15L12 19L16 15" />
	</>
));

/* -------------------------------------------------------------------------- */
/* Actions & Controls                                                         */
/* -------------------------------------------------------------------------- */

export const CheckIcon = createIcon("CheckIcon", () => (
	<path d="M5 12.5L9.5 17L19 7.5" />
));

export const CircleIcon = createIcon(
	"CircleIcon",
	() => <circle cx="12" cy="12" r="9" />,
	() => <circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none" />,
);

export const CheckCircleIcon = createIcon(
	"CheckCircleIcon",
	() => (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M8.5 12.25L10.75 14.5L15.5 9.75" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12 2.5A9.5 9.5 0 1 0 12 21.5A9.5 9.5 0 1 0 12 2.5ZM16.21 10.21A1 1 0 0 0 14.79 8.79L10.75 12.84L9.21 11.29A1 1 0 1 0 7.79 12.71L10.04 14.96A1 1 0 0 0 11.46 14.96L16.21 10.21Z"
		/>
	),
);

export const XIcon = createIcon("XIcon", () => (
	<>
		<path d="M6 6L18 18" />
		<path d="M18 6L6 18" />
	</>
));

export const PlusIcon = createIcon("PlusIcon", () => (
	<>
		<path d="M12 5V19" />
		<path d="M5 12H19" />
	</>
));

export const SearchIcon = createIcon("SearchIcon", () => (
	<>
		<circle cx="11" cy="11" r="7" />
		<path d="M16.2 16.2L20.5 20.5" />
	</>
));

export const TrashIcon = createIcon(
	"TrashIcon",
	() => (
		<>
			<path d="M4 7H20" />
			<path d="M9 7V5A1.5 1.5 0 0 1 10.5 3.5H13.5A1.5 1.5 0 0 1 15 5V7" />
			<path d="M6.5 7L7.3 18.6A2 2 0 0 0 9.3 20.5H14.7A2 2 0 0 0 16.7 18.6L17.5 7" />
			<path d="M10.5 11.5V16" />
			<path d="M13.5 11.5V16" />
		</>
	),
	() => (
		<>
			<path d="M4 6.5H20" />
			<path d="M9.5 6.5V5A1.5 1.5 0 0 1 11 3.5H13A1.5 1.5 0 0 1 14.5 5V6.5" />
			<path
				fill="currentColor"
				fillRule="evenodd"
				clipRule="evenodd"
				stroke="none"
				d="M5.75 8.5H18.25L17.35 19.2A2 2 0 0 1 15.36 21H8.64A2 2 0 0 1 6.65 19.2L5.75 8.5ZM10.25 11A0.9 0.9 0 0 0 9.35 11.9V17.1A0.9 0.9 0 0 0 11.15 17.1V11.9A0.9 0.9 0 0 0 10.25 11ZM13.75 11A0.9 0.9 0 0 0 12.85 11.9V17.1A0.9 0.9 0 0 0 14.65 17.1V11.9A0.9 0.9 0 0 0 13.75 11Z"
			/>
		</>
	),
);

export const RefreshIcon = createIcon("RefreshIcon", () => (
	<>
		<path d="M20 12A8 8 0 0 1 6.3 17.6" />
		<path d="M4 12A8 8 0 0 1 17.7 6.4" />
		<path d="M18 3.5V7H14.5" />
		<path d="M6 20.5V17H9.5" />
	</>
));

export const RotateCcwIcon = createIcon("RotateCcwIcon", () => (
	<>
		<path d="M4 12A8 8 0 1 0 6.5 6.2L4 8.5" />
		<path d="M4 4.5V8.5H8" />
	</>
));

export const InfoIcon = createIcon(
	"InfoIcon",
	() => (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 11.5V16" />
			<circle cx="12" cy="8.25" r="1" fill="currentColor" stroke="none" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12 2.5A9.5 9.5 0 1 0 12 21.5A9.5 9.5 0 1 0 12 2.5ZM12 7.25A1.15 1.15 0 1 1 12 9.55A1.15 1.15 0 1 1 12 7.25ZM12 11A1 1 0 0 1 13 12V16A1 1 0 1 1 11 16V12A1 1 0 0 1 12 11Z"
		/>
	),
);

export const LockIcon = createIcon(
	"LockIcon",
	() => (
		<>
			<rect x="4.5" y="10.5" width="15" height="10" rx="2" />
			<path d="M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5" />
		</>
	),
	() => (
		<>
			<path d="M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5" />
			<rect
				x="4"
				y="10"
				width="16"
				height="11"
				rx="2.5"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const LockOpenIcon = createIcon(
	"LockOpenIcon",
	() => (
		<>
			<rect x="4.5" y="10.5" width="15" height="10" rx="2" />
			<path d="M8 10.5V6.5A4 4 0 0 1 15.8 5.25" />
		</>
	),
	() => (
		<>
			<path d="M8 10.5V6.5A4 4 0 0 1 15.8 5.25" />
			<rect
				x="4"
				y="10"
				width="16"
				height="11"
				rx="2.5"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const BookmarkIcon = createIcon(
	"BookmarkIcon",
	() => <path d="M6 5A2 2 0 0 1 8 3H16A2 2 0 0 1 18 5V20L12 16.5L6 20V5Z" />,
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M5 5A2.5 2.5 0 0 1 7.5 2.5H16.5A2.5 2.5 0 0 1 19 5V20.2C19 21.05 18.08 21.56 17.36 21.1L12 17.7L6.64 21.1C5.92 21.56 5 21.05 5 20.2V5Z"
		/>
	),
);

export const BookmarkCheckIcon = createIcon(
	"BookmarkCheckIcon",
	() => (
		<>
			<path d="M6 5A2 2 0 0 1 8 3H16A2 2 0 0 1 18 5V20L12 16.5L6 20V5Z" />
			<path d="M9.25 10L11 11.75L14.75 8" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M5 5A2.5 2.5 0 0 1 7.5 2.5H16.5A2.5 2.5 0 0 1 19 5V20.2C19 21.05 18.08 21.56 17.36 21.1L12 17.7L6.64 21.1C5.92 21.56 5 21.05 5 20.2V5ZM15.46 7.29A1 1 0 0 0 14.04 7.29L11 10.34L9.96 9.29A1 1 0 1 0 8.54 10.71L10.29 12.46A1 1 0 0 0 11.71 12.46L15.46 8.71A1 1 0 0 0 15.46 7.29Z"
		/>
	),
);

export const FlagIcon = createIcon(
	"FlagIcon",
	() => (
		<>
			<path d="M5 4V20" />
			<path d="M5 5H17.5A1.5 1.5 0 0 1 18.8 7.2L17 10.5L18.8 13.8A1.5 1.5 0 0 1 17.5 16H5" />
		</>
	),
	() => (
		<>
			<path d="M5 4V20.5" />
			<path
				fill="currentColor"
				stroke="none"
				d="M5 4H18A1.5 1.5 0 0 1 19.3 6.2L17.4 10L19.3 13.8A1.5 1.5 0 0 1 18 16H5V4Z"
			/>
		</>
	),
);

export const SquarePenIcon = createIcon(
	"SquarePenIcon",
	() => (
		<>
			<path d="M12 4H6A2 2 0 0 0 4 6V18A2 2 0 0 0 6 20H18A2 2 0 0 0 20 18V12" />
			<path d="M17.4 3.6A2.12 2.12 0 0 1 20.4 6.6L12.9 14.1L9.1 14.9L9.9 11.1L17.4 3.6Z" />
		</>
	),
	() => (
		<>
			<path d="M12 4H6A2 2 0 0 0 4 6V18A2 2 0 0 0 6 20H18A2 2 0 0 0 20 18V12" />
			<path
				fill="currentColor"
				stroke="none"
				d="M17.1 3.1A2.4 2.4 0 0 1 20.9 6.9L13.15 14.65A1 1 0 0 1 12.65 14.92L8.95 15.72A0.85 0.85 0 0 1 7.98 14.75L8.78 11.05A1 1 0 0 1 9.05 10.55L17.1 3.1Z"
			/>
		</>
	),
);

export const ListFilterIcon = createIcon("ListFilterIcon", () => (
	<>
		<path d="M4 7H20" />
		<path d="M7 12H17" />
		<path d="M10 17H14" />
	</>
));

export const SlidersHorizontalIcon = createIcon("SlidersHorizontalIcon", () => (
	<>
		<path d="M4 8H7.5" />
		<circle cx="10" cy="8" r="2.5" />
		<path d="M12.5 8H20" />
		<path d="M4 16H11.5" />
		<circle cx="14" cy="16" r="2.5" />
		<path d="M16.5 16H20" />
	</>
));

export const ArrowDownAZIcon = createIcon("ArrowDownAZIcon", () => (
	<>
		<path d="M7 5V19" />
		<path d="M4 16L7 19L10 16" />
		<path d="M14.2 10.5L16.35 5.2C16.45 4.95 16.8 4.95 16.9 5.2L19.05 10.5" />
		<path d="M15 8.8H18.25" />
		<path d="M14.5 14H18.75L14.5 19H18.75" />
	</>
));

export const EyeIcon = createIcon(
	"EyeIcon",
	() => (
		<>
			<path d="M2.5 12C4.6 7.8 8 5.5 12 5.5C16 5.5 19.4 7.8 21.5 12C19.4 16.2 16 18.5 12 18.5C8 18.5 4.6 16.2 2.5 12Z" />
			<circle cx="12" cy="12" r="3" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12 4.8C7.6 4.8 3.9 7.3 1.8 11.55C1.65 11.83 1.65 12.17 1.8 12.45C3.9 16.7 7.6 19.2 12 19.2C16.4 19.2 20.1 16.7 22.2 12.45C22.35 12.17 22.35 11.83 22.2 11.55C20.1 7.3 16.4 4.8 12 4.8ZM12 8.75A3.25 3.25 0 1 0 12 15.25A3.25 3.25 0 1 0 12 8.75Z"
		/>
	),
);

const BaseLoaderIcon = createIcon("LoaderIcon", () => (
	<>
		<path
			d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
			strokeOpacity={0.3}
		/>
		<path
			d="M20.9451 13C20.4839 17.1716 17.1716 20.4839 13 20.9451"
			strokeLinecap="round"
		/>
	</>
));

export function LoaderIcon({ className, ...props }: IconProps) {
	return (
		<BaseLoaderIcon
			className={cn("motion-safe:animate-spin", className)}
			{...props}
		/>
	);
}
LoaderIcon.displayName = "LoaderIcon";

/* -------------------------------------------------------------------------- */
/* Communication & Audio                                                      */
/* -------------------------------------------------------------------------- */

export const HeadphonesIcon = createIcon(
	"HeadphonesIcon",
	() => (
		<>
			<path d="M4 15V12A8 8 0 0 1 20 12V15" />
			<path d="M4 14H6.5A2 2 0 0 1 8.5 16V18A2 2 0 0 1 6.5 20H6A2 2 0 0 1 4 18V14Z" />
			<path d="M20 14H17.5A2 2 0 0 0 15.5 16V18A2 2 0 0 0 17.5 20H18A2 2 0 0 0 20 18V14Z" />
		</>
	),
	() => (
		<>
			<path d="M4 15V12A8 8 0 0 1 20 12V15" />
			<path
				fill="currentColor"
				stroke="none"
				d="M3 13.5H7A2 2 0 0 1 9 15.5V18.5A2 2 0 0 1 7 20.5H5.5A2.5 2.5 0 0 1 3 18V13.5Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M21 13.5H17A2 2 0 0 0 15 15.5V18.5A2 2 0 0 0 17 20.5H18.5A2.5 2.5 0 0 0 21 18V13.5Z"
			/>
		</>
	),
);

export const MicIcon = createIcon(
	"MicIcon",
	() => (
		<>
			<rect x="8.5" y="3" width="7" height="11" rx="3.5" />
			<path d="M5 11.5A7 7 0 0 0 19 11.5" />
			<path d="M12 18.5V21" />
		</>
	),
	() => (
		<>
			<rect
				x="8"
				y="2.5"
				width="8"
				height="12"
				rx="4"
				fill="currentColor"
				stroke="none"
			/>
			<path d="M5 11.5A7 7 0 0 0 19 11.5" />
			<path d="M12 18.5V21" />
		</>
	),
);

export const MicOffIcon = createIcon("MicOffIcon", () => (
	<>
		<path d="M15.5 10.5V6.5A3.5 3.5 0 0 0 9.8 3.8" />
		<path d="M8.5 8.5V10.5A3.5 3.5 0 0 0 13.7 13.5" />
		<path d="M5 11.5A7 7 0 0 0 16.5 16.8" />
		<path d="M19 11.5A7 7 0 0 1 18.6 13.8" />
		<path d="M12 18.5V21" />
		<path d="M4 4L20 20" />
	</>
));

export const VolumeIcon = createIcon(
	"VolumeIcon",
	() => (
		<>
			<path d="M4 10A1.5 1.5 0 0 1 5.5 8.5H8L12.6 5.2A1 1 0 0 1 14.2 6V18A1 1 0 0 1 12.6 18.8L8 15.5H5.5A1.5 1.5 0 0 1 4 14V10Z" />
			<path d="M17.5 9A4.5 4.5 0 0 1 17.5 15" />
			<path d="M20 6.5A8 8 0 0 1 20 17.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M3 10A2 2 0 0 1 5 8H7.8L12.7 4.4A1.2 1.2 0 0 1 14.6 5.35V18.65A1.2 1.2 0 0 1 12.7 19.6L7.8 16H5A2 2 0 0 1 3 14V10Z"
			/>
			<path d="M17.5 9A4.5 4.5 0 0 1 17.5 15" />
			<path d="M20 6.5A8 8 0 0 1 20 17.5" />
		</>
	),
);

export const VolumeOffIcon = createIcon(
	"VolumeOffIcon",
	() => (
		<>
			<path d="M4 10A1.5 1.5 0 0 1 5.5 8.5H8L12.6 5.2A1 1 0 0 1 14.2 6V18A1 1 0 0 1 12.6 18.8L8 15.5H5.5A1.5 1.5 0 0 1 4 14V10Z" />
			<path d="M17 10L21 14" />
			<path d="M21 10L17 14" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M3 10A2 2 0 0 1 5 8H7.8L12.7 4.4A1.2 1.2 0 0 1 14.6 5.35V18.65A1.2 1.2 0 0 1 12.7 19.6L7.8 16H5A2 2 0 0 1 3 14V10Z"
			/>
			<path d="M17 10L21 14" />
			<path d="M21 10L17 14" />
		</>
	),
);

export const PhoneIcon = createIcon(
	"PhoneIcon",
	() => (
		<path d="M5.2 4H8.1A1.5 1.5 0 0 1 9.5 5.1L10.3 8A1.5 1.5 0 0 1 9.8 9.6L8.3 10.8A11 11 0 0 0 13.2 15.7L14.4 14.2A1.5 1.5 0 0 1 16 13.7L18.9 14.5A1.5 1.5 0 0 1 20 15.9V18.8A2 2 0 0 1 17.8 20.8C10.1 20.1 3.9 13.9 3.2 6.2A2 2 0 0 1 5.2 4Z" />
	),
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M4.8 3.2H8.2A1.8 1.8 0 0 1 9.9 4.5L10.8 7.8A1.8 1.8 0 0 1 10.2 9.7L8.7 11A11.5 11.5 0 0 0 13 15.3L14.3 13.8A1.8 1.8 0 0 1 16.2 13.2L19.5 14.1A1.8 1.8 0 0 1 20.8 15.8V19.2A2.2 2.2 0 0 1 18.4 21.4C9.8 20.6 3.4 14.2 2.6 5.6A2.2 2.2 0 0 1 4.8 3.2Z"
		/>
	),
);

export const PhoneOffIcon = createIcon("PhoneOffIcon", () => (
	<>
		<path d="M5.2 4H8.1A1.5 1.5 0 0 1 9.5 5.1L10.3 8A1.5 1.5 0 0 1 9.8 9.6L8.3 10.8" />
		<path d="M13.6 15.3L14.4 14.2A1.5 1.5 0 0 1 16 13.7L18.9 14.5A1.5 1.5 0 0 1 20 15.9V18.8A2 2 0 0 1 17.8 20.8C13.8 20.4 10.2 18.7 7.5 16.1" />
		<path d="M4.2 12.2A15.8 15.8 0 0 1 3.2 6.2A2 2 0 0 1 5.2 4" />
		<path d="M19.5 4.5L4.5 19.5" />
	</>
));

export const PlayIcon = createIcon(
	"PlayIcon",
	() => (
		<path d="M7 5.8C7 4.4 8.5 3.6 9.7 4.3L19.1 10.5C20.1 11.2 20.1 12.8 19.1 13.5L9.7 19.7C8.5 20.4 7 19.6 7 18.2V5.8Z" />
	),
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M6 5.4C6 3.85 7.7 2.9 9 3.7L19.4 10.3C20.6 11.05 20.6 12.95 19.4 13.7L9 20.3C7.7 21.1 6 20.15 6 18.6V5.4Z"
		/>
	),
);

export const PauseIcon = createIcon(
	"PauseIcon",
	() => (
		<>
			<rect x="5.5" y="4.5" width="4.5" height="15" rx="1.5" />
			<rect x="14" y="4.5" width="4.5" height="15" rx="1.5" />
		</>
	),
	() => (
		<>
			<rect
				x="5"
				y="4"
				width="5.25"
				height="16"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="13.75"
				y="4"
				width="5.25"
				height="16"
				rx="2"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const StopIcon = createIcon(
	"StopIcon",
	() => <rect x="5.5" y="5.5" width="13" height="13" rx="2" />,
	() => (
		<rect
			x="4.5"
			y="4.5"
			width="15"
			height="15"
			rx="2.5"
			fill="currentColor"
			stroke="none"
		/>
	),
);

export const SkipForwardIcon = createIcon(
	"SkipForwardIcon",
	() => (
		<>
			<path d="M5 6.4C5 5.2 6.3 4.5 7.3 5.2L14.5 10.6C15.3 11.2 15.3 12.8 14.5 13.4L7.3 18.8C6.3 19.5 5 18.8 5 17.6V6.4Z" />
			<path d="M19 5.5V18.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M4.5 5.9C4.5 4.55 6 3.75 7.15 4.55L15.1 10.45C16.05 11.15 16.05 12.85 15.1 13.55L7.15 19.45C6 20.25 4.5 19.45 4.5 18.1V5.9Z"
			/>
			<rect
				x="17.5"
				y="4.5"
				width="2.5"
				height="15"
				rx="1.25"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const MessageIcon = createIcon(
	"MessageIcon",
	() => (
		<path d="M5 3.5H19A2 2 0 0 1 21 5.5V15.5A2 2 0 0 1 19 17.5H8.5L4.6 20.4C3.95 20.9 3 20.43 3 19.6V5.5A2 2 0 0 1 5 3.5Z" />
	),
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M4.5 3H19.5A2 2 0 0 1 21.5 5V16A2 2 0 0 1 19.5 18H8.6L4.3 21.1C3.55 21.65 2.5 21.1 2.5 20.15V5A2 2 0 0 1 4.5 3Z"
		/>
	),
);

export const MessagePlusIcon = createIcon(
	"MessagePlusIcon",
	() => (
		<>
			<path d="M5 3.5H19A2 2 0 0 1 21 5.5V15.5A2 2 0 0 1 19 17.5H8.5L4.6 20.4C3.95 20.9 3 20.43 3 19.6V5.5A2 2 0 0 1 5 3.5Z" />
			<path d="M12 7.5V13.5" />
			<path d="M9 10.5H15" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M4.5 3H19.5A2 2 0 0 1 21.5 5V16A2 2 0 0 1 19.5 18H8.6L4.3 21.1C3.55 21.65 2.5 21.1 2.5 20.15V5A2 2 0 0 1 4.5 3ZM11 7.5A1 1 0 0 1 13 7.5V9.5H15A1 1 0 1 1 15 11.5H13V13.5A1 1 0 1 1 11 13.5V11.5H9A1 1 0 1 1 9 9.5H11V7.5Z"
		/>
	),
);

export const MessageQuoteIcon = createIcon(
	"MessageQuoteIcon",
	() => (
		<>
			<path d="M5 3.5H19A2 2 0 0 1 21 5.5V15.5A2 2 0 0 1 19 17.5H8.5L4.6 20.4C3.95 20.9 3 20.43 3 19.6V5.5A2 2 0 0 1 5 3.5Z" />
			<path d="M10.25 8.5C8.85 8.8 8.25 9.7 8.25 11V12.5H9.75" />
			<path d="M15.75 8.5C14.35 8.8 13.75 9.7 13.75 11V12.5H15.25" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M4.5 3H19.5A2 2 0 0 1 21.5 5V16A2 2 0 0 1 19.5 18H8.6L4.3 21.1C3.55 21.65 2.5 21.1 2.5 20.15V5A2 2 0 0 1 4.5 3ZM10.45 7.52C8.4 7.95 7.25 9.25 7.25 11V12.5A1 1 0 0 0 8.25 13.5H9.75A1 1 0 0 0 9.75 11.5H9.25V11C9.25 10.18 9.6 9.65 10.45 9.48A1 1 0 0 0 10.45 7.52ZM15.95 7.52C13.9 7.95 12.75 9.25 12.75 11V12.5A1 1 0 0 0 13.75 13.5H15.25A1 1 0 0 0 15.25 11.5H14.75V11C14.75 10.18 15.1 9.65 15.95 9.48A1 1 0 0 0 15.95 7.52Z"
		/>
	),
);

export const KeyboardIcon = createIcon(
	"KeyboardIcon",
	() => (
		<>
			<rect x="3" y="5" width="18" height="14" rx="2" />
			<path d="M7 9.5H7.01" />
			<path d="M10.33 9.5H10.34" />
			<path d="M13.67 9.5H13.68" />
			<path d="M17 9.5H17.01" />
			<path d="M8.5 14.5H15.5" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M4.5 4.5H19.5A2 2 0 0 1 21.5 6.5V17.5A2 2 0 0 1 19.5 19.5H4.5A2 2 0 0 1 2.5 17.5V6.5A2 2 0 0 1 4.5 4.5ZM7 8.5A1 1 0 1 0 7 10.5A1 1 0 1 0 7 8.5ZM10.33 8.5A1 1 0 1 0 10.33 10.5A1 1 0 1 0 10.33 8.5ZM13.67 8.5A1 1 0 1 0 13.67 10.5A1 1 0 1 0 13.67 8.5ZM17 8.5A1 1 0 1 0 17 10.5A1 1 0 1 0 17 8.5ZM8.5 13.5A1 1 0 0 0 8.5 15.5H15.5A1 1 0 0 0 15.5 13.5H8.5Z"
		/>
	),
);

export const MessagesIcon = createIcon(
	"MessagesIcon",
	() => (
		<>
			<path d="M5 4H14A2 2 0 0 1 16 6V12A2 2 0 0 1 14 14H8L4.5 16.5C3.85 16.95 3 16.48 3 15.68V6A2 2 0 0 1 5 4Z" />
			<path d="M16 9H19A2 2 0 0 1 21 11V19.68C21 20.48 20.15 20.95 19.5 20.5L16 18H11A2 2 0 0 1 9 16V14" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M4.5 3.5H14A2 2 0 0 1 16 5.5V12A2 2 0 0 1 14 14H7.8L4.1 16.6C3.4 17.1 2.5 16.6 2.5 15.75V5.5A2 2 0 0 1 4.5 3.5Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M17.5 8.5H19.5A2 2 0 0 1 21.5 10.5V19.75C21.5 20.6 20.6 21.1 19.9 20.6L16.2 18H10.5A2 2 0 0 1 8.5 16V15.5H14A3.5 3.5 0 0 0 17.5 12V8.5Z"
			/>
		</>
	),
);

export const CaptionsIcon = createIcon(
	"CaptionsIcon",
	() => (
		<>
			<rect x="3" y="5" width="18" height="14" rx="2" />
			<path d="M7 11H11" />
			<path d="M14 11H17" />
			<path d="M7 15H13" />
			<path d="M16 15H17" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M4.5 4.5H19.5A2 2 0 0 1 21.5 6.5V17.5A2 2 0 0 1 19.5 19.5H4.5A2 2 0 0 1 2.5 17.5V6.5A2 2 0 0 1 4.5 4.5ZM7 10A1 1 0 0 0 7 12H11A1 1 0 0 0 11 10H7ZM14 10A1 1 0 0 0 14 12H17A1 1 0 0 0 17 10H14ZM7 14A1 1 0 0 0 7 16H13A1 1 0 0 0 13 14H7ZM16 14A1 1 0 0 0 16 16H17A1 1 0 0 0 17 14H16Z"
		/>
	),
);

/* -------------------------------------------------------------------------- */
/* Learning, Account & Growth                                                 */
/* -------------------------------------------------------------------------- */

export const FlameIcon = createIcon(
	"FlameIcon",
	() => (
		<path d="M12 3C12 3 18.5 8.2 18.5 14A6.5 6.5 0 0 1 5.5 14C5.5 11.6 6.6 9.6 8 8.2C8 9.8 8.9 10.8 10 11C9.5 8.5 10.4 5.2 12 3Z" />
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12.1 2.2C12.7 2.2 19.2 7.6 19.2 14.1A7.2 7.2 0 0 1 4.8 14.1C4.8 11.3 6.1 9 7.8 7.4C8.2 7 8.8 7.3 8.8 7.9C8.8 9.2 9.4 10.1 10.1 10.4C9.7 7.8 10.6 4.4 11.6 2.5C11.75 2.25 11.95 2.2 12.1 2.2ZM12.1 13.4C11.2 14.4 10.1 15.6 10.1 16.9A1.9 1.9 0 0 0 13.9 16.9C13.9 15.5 13 14.3 12.1 13.4Z"
		/>
	),
);

export const ZapIcon = createIcon(
	"ZapIcon",
	() => (
		<path d="M13 3L5.4 12.6C4.9 13.2 5.3 14 6.1 14H11.5L11 21L18.6 11.4C19.1 10.8 18.7 10 17.9 10H12.5L13 3Z" />
	),
	() => (
		<path
			fill="currentColor"
			stroke="none"
			d="M13.85 2.55C14.1 1.75 13.05 1.25 12.55 1.9L4.55 12.25C3.95 13.02 4.5 14.15 5.5 14.15H10.95L10.15 21.45C9.9 22.25 10.95 22.75 11.45 22.1L19.45 11.75C20.05 10.98 19.5 9.85 18.5 9.85H13.05L13.85 2.55Z"
		/>
	),
);

export const CrownIcon = createIcon(
	"CrownIcon",
	() => (
		<>
			<path d="M4.2 15.5L3.25 8.3C3.15 7.55 4 7.1 4.55 7.58L8.45 10.75L11.35 5.45C11.64 4.92 12.36 4.92 12.65 5.45L15.55 10.75L19.45 7.58C20 7.1 20.85 7.55 20.75 8.3L19.8 15.5A1.5 1.5 0 0 1 18.3 16.8H5.7A1.5 1.5 0 0 1 4.2 15.5Z" />
			<path d="M5.5 20H18.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M12.75 5.15C12.42 4.55 11.58 4.55 11.25 5.15L8.25 10.55L4.35 7.45C3.72 6.95 2.82 7.48 2.95 8.28L4.12 15.65C4.24 16.42 4.9 17 5.68 17H18.32C19.1 17 19.76 16.42 19.88 15.65L21.05 8.28C21.18 7.48 20.28 6.95 19.65 7.45L15.75 10.55L12.75 5.15Z"
			/>
			<rect
				fill="currentColor"
				stroke="none"
				x="5"
				y="18.75"
				width="14"
				height="2"
				rx="1"
			/>
		</>
	),
);

export const SparklesIcon = createIcon(
	"SparklesIcon",
	() => (
		<>
			<path d="M10.5 3.5L12.1 7.9L16.5 9.5L12.1 11.1L10.5 15.5L8.9 11.1L4.5 9.5L8.9 7.9L10.5 3.5Z" />
			<path d="M17.5 14.5L18.3 16.7L20.5 17.5L18.3 18.3L17.5 20.5L16.7 18.3L14.5 17.5L16.7 16.7L17.5 14.5Z" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M10.5 2.5C10.85 2.5 11.15 2.75 11.25 3.1L12.75 7.25L16.9 8.75C17.6 9 17.6 10 16.9 10.25L12.75 11.75L11.25 15.9C11 16.6 10 16.6 9.75 15.9L8.25 11.75L4.1 10.25C3.4 10 3.4 9 4.1 8.75L8.25 7.25L9.75 3.1C9.85 2.75 10.15 2.5 10.5 2.5Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M17.5 13.75C17.75 13.75 17.95 13.9 18.02 14.15L18.85 16.15L20.85 16.98C21.35 17.18 21.35 17.82 20.85 18.02L18.85 18.85L18.02 20.85C17.82 21.35 17.18 21.35 16.98 20.85L16.15 18.85L14.15 18.02C13.65 17.82 13.65 17.18 14.15 16.98L16.15 16.15L16.98 14.15C17.05 13.9 17.25 13.75 17.5 13.75Z"
			/>
		</>
	),
);

export const LanguagesIcon = createIcon("LanguagesIcon", () => (
	<>
		<path d="M4 6H12" />
		<path d="M8 4V6" />
		<path d="M10.5 6C10.1 9.1 8.3 11.7 5 13.2" />
		<path d="M6.2 8.8C7.4 10.6 9.1 12.1 11.2 13" />
		<path d="M13 20L16.2 12.5C16.35 12.15 16.85 12.15 17 12.5L20.2 20" />
		<path d="M14.2 17.5H19" />
	</>
));

export const WholeWordIcon = createIcon("WholeWordIcon", () => (
	<>
		<circle cx="7.25" cy="11" r="2.75" />
		<path d="M10 8.25V13.75" />
		<circle cx="16.75" cy="11" r="2.75" />
		<path d="M14 6V13.75" />
		<path d="M21 17V18A1.5 1.5 0 0 1 19.5 19.5H4.5A1.5 1.5 0 0 1 3 18V17" />
	</>
));

export const GlobeIcon = createIcon("GlobeIcon", () => (
	<>
		<circle cx="12" cy="12" r="9" />
		<path d="M3 12H21" />
		<ellipse cx="12" cy="12" rx="3.75" ry="9" />
	</>
));

export const GraduationCapIcon = createIcon(
	"GraduationCapIcon",
	() => (
		<>
			<path d="M2.8 9.4L11.2 5.4A1.8 1.8 0 0 1 12.8 5.4L21.2 9.4C21.8 9.7 21.8 10.5 21.2 10.8L12.8 14.8A1.8 1.8 0 0 1 11.2 14.8L2.8 10.8C2.2 10.5 2.2 9.7 2.8 9.4Z" />
			<path d="M6.5 12.6V16.8C6.5 17.9 9 19.5 12 19.5C15 19.5 17.5 17.9 17.5 16.8V12.6" />
			<path d="M21 10.5V16" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M2.3 8.95L11.1 4.75A2 2 0 0 1 12.9 4.75L21.7 8.95C22.4 9.3 22.4 10.3 21.7 10.65L12.9 14.85A2 2 0 0 1 11.1 14.85L2.3 10.65C1.6 10.3 1.6 9.3 2.3 8.95Z"
			/>
			<path
				fill="currentColor"
				stroke="none"
				d="M6 13.7L11.1 16.15A2 2 0 0 0 12.9 16.15L18 13.7V16.8C18 18.4 15.2 20 12 20C8.8 20 6 18.4 6 16.8V13.7Z"
			/>
			<path d="M21 10.5V16" />
		</>
	),
);

export const TargetIcon = createIcon("TargetIcon", () => (
	<>
		<circle cx="12" cy="12" r="9" />
		<circle cx="12" cy="12" r="5" />
		<circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
	</>
));

export const ClockIcon = createIcon(
	"ClockIcon",
	() => (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 7.5V12L15 14" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M12 2.5A9.5 9.5 0 1 0 12 21.5A9.5 9.5 0 1 0 12 2.5ZM12 7A1 1 0 0 1 13 8V11.46L15.55 13.17A1 1 0 1 1 14.45 14.83L11.45 12.83A1 1 0 0 1 11 12V8A1 1 0 0 1 12 7Z"
		/>
	),
);

export const CalendarClockIcon = createIcon("CalendarClockIcon", () => (
	<>
		<path d="M8 3V6" />
		<path d="M16 3V6" />
		<path d="M4 9.5H20" />
		<path d="M11 20H6A2 2 0 0 1 4 18V7.5A2 2 0 0 1 6 5.5H18A2 2 0 0 1 20 7.5V10.5" />
		<circle cx="16.5" cy="16.5" r="4.5" />
		<path d="M16.5 14.5V16.5L18 17.5" />
	</>
));

export const CalendarPlusIcon = createIcon("CalendarPlusIcon", () => (
	<>
		<path d="M8 3V6" />
		<path d="M16 3V6" />
		<path d="M4 9.5H20" />
		<path d="M12 20H6A2 2 0 0 1 4 18V7.5A2 2 0 0 1 6 5.5H18A2 2 0 0 1 20 7.5V12" />
		<path d="M17.5 14.5V20.5" />
		<path d="M14.5 17.5H20.5" />
	</>
));

export const HistoryIcon = createIcon("HistoryIcon", () => (
	<>
		<path d="M4 12A8 8 0 1 0 6.5 6.2L4 8.5" />
		<path d="M4 4.5V8.5H8" />
		<path d="M12 8V12L14.75 13.75" />
	</>
));

export const LightbulbIcon = createIcon(
	"LightbulbIcon",
	() => (
		<>
			<path d="M9.5 17.5H14.5" />
			<path d="M10.5 20.5H13.5" />
			<path d="M9.5 17.5V15.2C7.4 14.1 6 11.9 6 9.3A6 6 0 1 1 18 9.3C18 11.9 16.6 14.1 14.5 15.2V17.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M12 2.5A6.5 6.5 0 0 0 8.5 14.55V16.25A1.5 1.5 0 0 0 10 17.75H14A1.5 1.5 0 0 0 15.5 16.25V14.55A6.5 6.5 0 0 0 12 2.5Z"
			/>
			<rect
				x="9.5"
				y="19.25"
				width="5"
				height="2"
				rx="1"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const UserIcon = createIcon(
	"UserIcon",
	() => (
		<>
			<circle cx="12" cy="8" r="3.75" />
			<path d="M5 19.5A7 7 0 0 1 19 19.5" />
		</>
	),
	() => (
		<>
			<circle cx="12" cy="8" r="4" fill="currentColor" stroke="none" />
			<path
				fill="currentColor"
				stroke="none"
				d="M4.25 18.75C4.25 15.2 7.5 13.5 12 13.5C16.5 13.5 19.75 15.2 19.75 18.75A1.75 1.75 0 0 1 18 20.5H6A1.75 1.75 0 0 1 4.25 18.75Z"
			/>
		</>
	),
);

export const UsersIcon = createIcon(
	"UsersIcon",
	() => (
		<>
			<circle cx="9.5" cy="8" r="3.5" />
			<path d="M3.5 19.5A6 6 0 0 1 15.5 19.5" />
			<path d="M15.5 4.8A3.2 3.2 0 0 1 15.5 11.2" />
			<path d="M18 14.5A4.8 4.8 0 0 1 21 19.5" />
		</>
	),
	() => (
		<>
			<circle cx="9.25" cy="8" r="3.75" fill="currentColor" stroke="none" />
			<path
				fill="currentColor"
				stroke="none"
				d="M2.5 18.5C2.5 15.3 5.4 13.5 9.25 13.5C13.1 13.5 16 15.3 16 18.5A1.5 1.5 0 0 1 14.5 20H4A1.5 1.5 0 0 1 2.5 18.5Z"
			/>
			<circle cx="16.25" cy="8.5" r="2.75" fill="currentColor" stroke="none" />
			<path
				fill="currentColor"
				stroke="none"
				d="M16.25 13.5C19 13.5 21.5 15 21.5 18A1.5 1.5 0 0 1 20 19.5H17.3A3.5 3.5 0 0 0 17.5 18.5C17.5 16.4 16.5 14.7 14.8 13.65C15.25 13.55 15.75 13.5 16.25 13.5Z"
			/>
		</>
	),
);

export const FileTextIcon = createIcon(
	"FileTextIcon",
	() => (
		<>
			<path d="M6 3H14L19 8V19A2 2 0 0 1 17 21H6A2 2 0 0 1 4 19V5A2 2 0 0 1 6 3Z" />
			<path d="M14 3V7A1 1 0 0 0 15 8H19" />
			<path d="M8.5 13H15.5" />
			<path d="M8.5 17H13" />
		</>
	),
	() => (
		<path
			fill="currentColor"
			fillRule="evenodd"
			clipRule="evenodd"
			stroke="none"
			d="M6 2.5H13.5V7.5A1.5 1.5 0 0 0 15 9H19.5V19.5A2 2 0 0 1 17.5 21.5H6A2 2 0 0 1 4 19.5V4.5A2 2 0 0 1 6 2.5ZM15.5 2.75L19.25 6.5H15.5V2.75ZM8.5 12A1 1 0 0 0 8.5 14H15.5A1 1 0 0 0 15.5 12H8.5ZM8.5 16A1 1 0 0 0 8.5 18H13A1 1 0 0 0 13 16H8.5Z"
		/>
	),
);

export const CreditCardIcon = createIcon(
	"CreditCardIcon",
	() => (
		<>
			<rect x="3" y="5" width="18" height="14" rx="2" />
			<path d="M3 10H21" />
			<path d="M7 15H10.5" />
		</>
	),
	() => (
		<>
			<path
				fill="currentColor"
				stroke="none"
				d="M4.5 4.5H19.5A2 2 0 0 1 21.5 6.5V9H2.5V6.5A2 2 0 0 1 4.5 4.5Z"
			/>
			<path
				fill="currentColor"
				fillRule="evenodd"
				clipRule="evenodd"
				stroke="none"
				d="M2.5 11H21.5V17.5A2 2 0 0 1 19.5 19.5H4.5A2 2 0 0 1 2.5 17.5V11ZM6.5 14.25A1 1 0 0 0 6.5 16.25H10.5A1 1 0 0 0 10.5 14.25H6.5Z"
			/>
		</>
	),
);

export const LifeBuoyIcon = createIcon("LifeBuoyIcon", () => (
	<>
		<circle cx="12" cy="12" r="9" />
		<circle cx="12" cy="12" r="3.75" />
		<path d="M5.6 5.6L9.3 9.3" />
		<path d="M14.7 14.7L18.4 18.4" />
		<path d="M18.4 5.6L14.7 9.3" />
		<path d="M9.3 14.7L5.6 18.4" />
	</>
));

export const BarChartIcon = createIcon(
	"BarChartIcon",
	() => (
		<>
			<rect x="4" y="12" width="3.5" height="8" rx="1.25" />
			<rect x="10.25" y="4" width="3.5" height="16" rx="1.25" />
			<rect x="16.5" y="8.5" width="3.5" height="11.5" rx="1.25" />
		</>
	),
	() => (
		<>
			<rect
				x="3.5"
				y="11.5"
				width="4.25"
				height="9"
				rx="1.5"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="9.875"
				y="3.5"
				width="4.25"
				height="17"
				rx="1.5"
				fill="currentColor"
				stroke="none"
			/>
			<rect
				x="16.25"
				y="8"
				width="4.25"
				height="12.5"
				rx="1.5"
				fill="currentColor"
				stroke="none"
			/>
		</>
	),
);

export const PlugIcon = createIcon(
	"PlugIcon",
	() => (
		<>
			<path d="M9 3V7" />
			<path d="M15 3V7" />
			<path d="M6 7H18V11A6 6 0 0 1 6 11V7Z" />
			<path d="M12 17V21" />
		</>
	),
	() => (
		<>
			<path d="M9 3V7.5" />
			<path d="M15 3V7.5" />
			<path
				fill="currentColor"
				stroke="none"
				d="M5.5 7.5A1.5 1.5 0 0 1 7 6H17A1.5 1.5 0 0 1 18.5 7.5V11A6.5 6.5 0 0 1 5.5 11V7.5Z"
			/>
			<path d="M12 17V21" />
		</>
	),
);
