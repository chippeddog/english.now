/**
 * Shared surface recipes for Dialog, AlertDialog and Drawer, so every modal in
 * the app reads as the same object: crisp white paper over a soft Night scrim,
 * with Ink-tinted elevation (never grey) and no glass.
 */

/** Night-tinted scrim with a whisper of blur to separate the modal from the page. */
export const modalOverlayClassName =
	"fixed inset-0 z-50 bg-[rgb(11_17_29/0.36)] backdrop-blur-[2px] duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:duration-150 dark:bg-[rgb(0_0_0/0.6)]";

/** White paper, hairline Ink rule, deep Ink-tinted shadow. */
export const modalSurfaceClassName =
	"border border-[rgb(23_32_51/0.08)] bg-white text-ink shadow-[0_1px_2px_rgb(23_32_51/0.04),0_12px_24px_-12px_rgb(23_32_51/0.12),0_32px_64px_-24px_rgb(23_32_51/0.24)] dark:border-white/8 dark:bg-[#121A2B] dark:text-[#F1F5F9] dark:shadow-[0_32px_64px_-24px_rgb(0_0_0/0.7)]";

/** Centered modal: rises 8px and settles from 97% scale; exits faster than it enters. */
export const modalCenteredMotionClassName =
	"duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-98 data-[state=open]:zoom-in-97 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:duration-150 data-[state=closed]:ease-in motion-reduce:data-[state=open]:zoom-in-100 motion-reduce:data-[state=open]:slide-in-from-bottom-0";

/** Round close control used in the top-end corner of dialogs. */
export const modalCloseButtonClassName =
	"absolute end-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#F5F7FA] text-[#5B6478] outline-none transition-[background-color,color,scale] duration-150 hover:bg-[#EEF1F5] hover:text-ink focus-visible:ring-[3px] focus-visible:ring-signal/40 motion-safe:active:scale-95 disabled:pointer-events-none dark:bg-white/6 dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-[#F1F5F9] [&_svg]:size-4";

export const modalDescriptionClassName =
	"text-pretty text-[#5B6478] text-sm leading-relaxed dark:text-[#94A3B8]";
