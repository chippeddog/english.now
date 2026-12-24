import { useCallback, useEffect, useRef, useState } from "react";
import type { ReviewSkill } from "@/types/conversation-review";
import type { Place } from "./report-context";

/**
 * Scrolls to a linked place. The place can be in the view that isn't on the
 * page yet, or in a report that is still loading, so this tries after each
 * render until it is there.
 */
export function useReportScroll(view: Place["view"], linked: Place) {
	const root = useRef<HTMLDivElement>(null);
	const wanted = useRef<(Place & { smooth?: boolean }) | null>(
		linked.id ? linked : null,
	);
	const settle = useCallback(() => {
		const place = wanted.current;
		if (!place || place.view !== view) return;
		const element = place.id ? document.getElementById(place.id) : root.current;
		if (!element) return;
		wanted.current = null;
		if (place.id) element.focus({ preventScroll: true });
		element.scrollIntoView({
			block: place.id?.startsWith("turn-") ? "center" : "start",
			behavior:
				place.smooth &&
				!window.matchMedia("(prefers-reduced-motion: reduce)").matches
					? "smooth"
					: "instant",
		});
	}, [view]);
	useEffect(settle);
	const goTo = useCallback(
		(place: Place) => {
			wanted.current = { ...place, smooth: place.view === view };
			settle();
		},
		[view, settle],
	);
	return { root, goTo };
}

/** Where a section has to reach to count as the one being read. */
const READING_LINE = 180;

export function useSkillInView(
	skills: ReviewSkill[],
	{ enabled, hash }: { enabled: boolean; hash: string },
) {
	const [inView, setInView] = useState<ReviewSkill>();
	// The list is new on every render, but its content rarely changes.
	const ids = skills.join(" ");
	useEffect(() => {
		if (!enabled) return setInView(undefined);
		const names = ids.split(" ") as ReviewSkill[];
		let frame = 0;
		function update() {
			frame = 0;
			const top = (id: string) =>
				document.getElementById(id)?.getBoundingClientRect().top ??
				Number.POSITIVE_INFINITY;
			const read = names.filter((id) => top(id) <= READING_LINE);
			const scroller = document.querySelector("main");
			const atEnd =
				scroller &&
				scroller.scrollTop > 0 &&
				scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
			// The last sections can be too short to ever reach the line.
			setInView(
				atEnd
					? (names.find((id) => id === hash && !read.includes(id)) ??
							names.at(-1))
					: (read.at(-1) ?? names[0]),
			);
		}
		function schedule() {
			if (!frame) frame = requestAnimationFrame(update);
		}
		update();
		// Scroll events don't bubble, so catch the ones inside <main> on the way.
		document.addEventListener("scroll", schedule, {
			capture: true,
			passive: true,
		});
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener("scroll", schedule, { capture: true });
		};
	}, [ids, enabled, hash]);
	return inView;
}
