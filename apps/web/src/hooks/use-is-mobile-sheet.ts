import { useEffect, useState } from "react";

/**
 * True on phone widths, where dialogs open as bottom sheets. Pass `open` to
 * keep the answer while the dialog is showing: swapping it for a sheet when the
 * phone rotates would remount it and lose its state.
 */
export function useIsMobileSheet(open = false) {
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		if (open) return;
		const media = window.matchMedia("(max-width: 639px)");
		const update = () => setIsMobile(media.matches);
		update();
		media.addEventListener("change", update);
		return () => media.removeEventListener("change", update);
	}, [open]);

	return isMobile;
}
