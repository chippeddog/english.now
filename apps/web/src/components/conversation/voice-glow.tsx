import { memo, type RefObject, useEffect, useRef } from "react";

export type GlowMode = "off" | "listen" | "think";

/** How far the light travels to either side while the tutor thinks. */
const SWEEP_PX = 72;

/**
 * A small light behind the microphone. It rises with the learner's voice and
 * moves from side to side while the tutor prepares a reply. Purely decorative:
 * the controls show every state in text too.
 */
export const VoiceGlow = memo(function VoiceGlow({
	mode,
	level,
}: {
	mode: GlowMode;
	/** Read on every frame, so speech never re-renders the page. */
	level: RefObject<number>;
}) {
	const light = useRef<HTMLDivElement>(null);
	const now = useRef({ height: 0, opacity: 0, sweep: 0, phase: 0 });

	useEffect(() => {
		const still = window.matchMedia("(prefers-reduced-motion: reduce)");
		let last = performance.now();
		let frame = window.requestAnimationFrame(function tick(time) {
			// The first frame may carry a time from just before the effect ran.
			const dt = Math.min(0.05, Math.max(0, (time - last) / 1000));
			last = time;
			const ease = (value: number, goal: number, seconds: number) =>
				value + (goal - value) * (1 - Math.exp(-dt / seconds));

			const state = now.current;
			const voice = still.matches ? 0.3 : level.current;
			const height =
				mode === "listen" ? 0.45 + 0.55 * voice : mode === "think" ? 0.6 : 0.2;
			// Quick to rise and slow to settle, like breath.
			state.height = ease(
				state.height,
				height,
				height > state.height ? 0.09 : 0.25,
			);
			state.opacity = ease(state.opacity, mode === "off" ? 0 : 1, 0.18);
			const thinking = mode === "think" && !still.matches;
			state.sweep = ease(state.sweep, thinking ? 1 : 0, 0.24);
			// Always leaves from the middle, wherever the last sweep ended.
			state.phase = state.sweep < 0.02 ? 0 : state.phase + dt * 3.4;

			const done = mode === "off" && state.opacity < 0.01;
			const x = Math.sin(state.phase) * SWEEP_PX * state.sweep;
			if (light.current) {
				light.current.style.opacity = done ? "0" : state.opacity.toFixed(3);
				light.current.style.transform = `translateX(${x.toFixed(1)}px) scaleY(${state.height.toFixed(3)})`;
			}
			if (!done) frame = window.requestAnimationFrame(tick);
		});
		return () => window.cancelAnimationFrame(frame);
	}, [mode, level]);

	return (
		<div
			aria-hidden="true"
			className="-z-10 pointer-events-none fixed inset-x-0 bottom-0 flex h-36 justify-center overflow-hidden"
		>
			<div
				ref={light}
				className="h-full w-80 origin-bottom bg-radial-[50%_100%_at_50%_100%] from-signal/45 via-50% via-sky-top/18 to-transparent opacity-0"
			/>
		</div>
	);
});
