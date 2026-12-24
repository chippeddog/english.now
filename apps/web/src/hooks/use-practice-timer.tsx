import { useCallback, useEffect, useRef } from "react";

/** Counts visible practice time. Reading it never re-renders the page. */
export function usePracticeTimer(running = true) {
	const startTimeRef = useRef<number | null>(null);
	const accumulatedMsRef = useRef(0);

	useEffect(() => {
		if (!running) return;
		const pause = () => {
			if (startTimeRef.current === null) return;
			accumulatedMsRef.current += performance.now() - startTimeRef.current;
			startTimeRef.current = null;
		};
		const update = () => {
			if (document.hidden) pause();
			else startTimeRef.current ??= performance.now();
		};
		update();
		document.addEventListener("visibilitychange", update);
		return () => {
			pause();
			document.removeEventListener("visibilitychange", update);
		};
	}, [running]);

	const getElapsedSeconds = useCallback(() => {
		const current =
			startTimeRef.current === null
				? 0
				: performance.now() - startTimeRef.current;
		return Math.floor((accumulatedMsRef.current + current) / 1000);
	}, []);

	return { getElapsedSeconds };
}
