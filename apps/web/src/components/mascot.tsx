import {
	AnimatePresence,
	motion,
	useAnimate,
	useMotionValue,
	useReducedMotion,
	useSpring,
} from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type MascotMood = "celebrate" | "curious" | "encourage";

interface MascotProps {
	mood?: MascotMood;
	/** Increment to trigger a reaction choreography (e.g. when advancing dialogue). */
	pulseKey?: number;
	/** Horizontal glance direction toward the active speech bubble (-1 left, 0 center, 1 right). */
	gazeBiasX?: -1 | 0 | 1;
	/** Increment externally (e.g. clicking the speech bubble) to trigger a happy hop. */
	interactKey?: number;
	/** Optional interactive click handler in addition to the built-in happy hop. */
	onInteract?: () => void;
	/** Accessible label for the interactive mascot button. */
	ariaLabel?: string;
	className?: string;
}

interface SparkleSpec {
	id: string;
	x: number;
	y: number;
	size: number;
	color: string;
	delay: number;
	rotate: number;
}

const SPARKLES: readonly SparkleSpec[] = [
	{
		id: "top-left",
		x: -48,
		y: -52,
		size: 13,
		color: "#28A4FE",
		delay: 0.04,
		rotate: -18,
	},
	{
		id: "top-right",
		x: 48,
		y: -48,
		size: 15,
		color: "#5BBEFF",
		delay: 0.1,
		rotate: 22,
	},
	{
		id: "crown",
		x: 6,
		y: -68,
		size: 11,
		color: "#FBBF24",
		delay: 0.14,
		rotate: 12,
	},
	{
		id: "side-left",
		x: -58,
		y: -12,
		size: 9,
		color: "#93D5FF",
		delay: 0.17,
		rotate: -28,
	},
	{
		id: "side-right",
		x: 58,
		y: -8,
		size: 10,
		color: "#3479D7",
		delay: 0.12,
		rotate: 30,
	},
];

function FourPointStar({ size, color }: { size: number; color: string }) {
	return (
		<svg
			aria-hidden="true"
			width={size}
			height={size}
			viewBox="0 0 16 16"
			fill="none"
		>
			<path
				d="M8 0.5C8.55 4.9 11.1 7.45 15.5 8C11.1 8.55 8.55 11.1 8 15.5C7.45 11.1 4.9 8.55 0.5 8C4.9 7.45 7.45 4.9 8 0.5Z"
				fill={color}
			/>
		</svg>
	);
}

/**
 * Animated full-body English.now mascot derived from rabbit-logo(2).svg.
 * Combines organic idle breathing & sway, randomized blinking, pointer-aware
 * eye gaze, choreographed dialogue-beat reactions, and tap-to-hop interactivity.
 */
export function Mascot({
	mood = "celebrate",
	pulseKey = 0,
	gazeBiasX = 0,
	interactKey = 0,
	onInteract,
	ariaLabel = "English Now mascot",
	className,
}: MascotProps) {
	const uid = `mascot${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const id = (name: string) => `${uid}-${name}`;
	const reduceMotion = useReducedMotion();

	const containerRef = useRef<HTMLButtonElement | null>(null);
	const [bodyScope, animateBody] = useAnimate();
	const [shadowScope, animateShadow] = useAnimate();
	const isFirstRender = useRef(true);

	const [isBlinking, setIsBlinking] = useState(false);
	const [isHappySquint, setIsHappySquint] = useState(false);
	const [sparkleBurst, setSparkleBurst] = useState(1);

	// Smooth eye-gaze tracking (in pre-scale 88x88 SVG units)
	const targetGazeX = useMotionValue(0);
	const targetGazeY = useMotionValue(0);
	const gazeX = useSpring(targetGazeX, { stiffness: 150, damping: 20 });
	const gazeY = useSpring(targetGazeY, { stiffness: 150, damping: 20 });

	const glanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const squintTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const quickBlinkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);

	// Clean up ad-hoc timers on unmount
	useEffect(() => {
		return () => {
			if (glanceTimeoutRef.current) clearTimeout(glanceTimeoutRef.current);
			if (squintTimeoutRef.current) clearTimeout(squintTimeoutRef.current);
			if (quickBlinkTimeoutRef.current)
				clearTimeout(quickBlinkTimeoutRef.current);
		};
	}, []);

	// Organic randomized blinking loop (with occasional double-blink)
	useEffect(() => {
		if (reduceMotion) return;
		let timeoutId: ReturnType<typeof setTimeout>;
		let clearBlinkId: ReturnType<typeof setTimeout>;
		let secondBlinkId: ReturnType<typeof setTimeout>;

		const scheduleNextBlink = () => {
			const delay = 2600 + Math.random() * 2800;
			timeoutId = setTimeout(() => {
				const isDouble = Math.random() < 0.28;
				setIsBlinking(true);

				clearBlinkId = setTimeout(() => {
					setIsBlinking(false);
					if (isDouble) {
						secondBlinkId = setTimeout(() => {
							setIsBlinking(true);
							clearBlinkId = setTimeout(() => {
								setIsBlinking(false);
								scheduleNextBlink();
							}, 145);
						}, 130);
					} else {
						scheduleNextBlink();
					}
				}, 155);
			}, delay);
		};

		scheduleNextBlink();
		return () => {
			clearTimeout(timeoutId);
			clearTimeout(clearBlinkId);
			clearTimeout(secondBlinkId);
		};
	}, [reduceMotion]);

	// Gentle pointer-following gaze across the viewport
	useEffect(() => {
		if (reduceMotion) return;

		const handlePointerMove = (event: PointerEvent) => {
			const el = containerRef.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const cx = rect.left + rect.width / 2;
			const cy = rect.top + rect.height * 0.56;
			const dx = event.clientX - cx;
			const dy = event.clientY - cy;
			const distance = Math.hypot(dx, dy) || 1;
			const strength = Math.min(distance / 260, 1);

			targetGazeX.set((dx / distance) * 2.5 * strength);
			targetGazeY.set((dy / distance) * 1.6 * strength);
		};

		const handlePointerLeave = () => {
			targetGazeX.set(0);
			targetGazeY.set(0);
		};

		window.addEventListener("pointermove", handlePointerMove, {
			passive: true,
		});
		window.addEventListener("pointerleave", handlePointerLeave);
		return () => {
			window.removeEventListener("pointermove", handlePointerMove);
			window.removeEventListener("pointerleave", handlePointerLeave);
		};
	}, [reduceMotion, targetGazeX, targetGazeY]);

	// Choreograph body hop, shadow compression, eye glance & sparkles on beat change
	useEffect(() => {
		if (reduceMotion) return;
		const first = isFirstRender.current;
		isFirstRender.current = false;

		if (glanceTimeoutRef.current) clearTimeout(glanceTimeoutRef.current);
		if (squintTimeoutRef.current) clearTimeout(squintTimeoutRef.current);
		if (quickBlinkTimeoutRef.current)
			clearTimeout(quickBlinkTimeoutRef.current);

		// Glance briefly up toward whichever side the speech bubble popped out on
		targetGazeX.set(
			gazeBiasX !== 0 ? gazeBiasX * 2.1 : mood === "curious" ? -1.4 : 0,
		);
		targetGazeY.set(-2.1);
		glanceTimeoutRef.current = setTimeout(() => {
			targetGazeX.set(0);
			targetGazeY.set(0);
		}, 620);

		if (bodyScope.current && shadowScope.current) {
			if (mood === "celebrate") {
				void animateBody(
					bodyScope.current,
					first
						? {
								y: [0, -15, 2, -5, 0],
								scaleX: [0.92, 0.91, 1.12, 0.96, 1],
								scaleY: [1.08, 1.1, 0.88, 1.04, 1],
								rotate: [0, -3.5, 3, -1, 0],
							}
						: {
								y: [0, -15, 2, -5, 0],
								scaleX: [1, 0.91, 1.11, 0.97, 1],
								scaleY: [1, 1.1, 0.89, 1.03, 1],
								rotate: [0, -4, 3, -1, 0],
							},
					{ duration: 0.76, ease: [0.22, 1, 0.36, 1] },
				);
				void animateShadow(
					shadowScope.current,
					{
						scaleX: [0.7, 0.72, 1.12, 0.94, 1],
						opacity: [0.4, 0.48, 0.95, 0.78, 0.88],
					},
					{ duration: 0.76, ease: [0.22, 1, 0.36, 1] },
				);
			} else if (mood === "curious") {
				void animateBody(
					bodyScope.current,
					{
						y: [0, -7, 1, 0],
						scaleX: [1, 0.96, 1.04, 1],
						scaleY: [1, 1.05, 0.96, 1],
						rotate: [0, -6.5, 2.5, 0],
					},
					{ duration: 0.62, ease: [0.22, 1, 0.36, 1] },
				);
				void animateShadow(
					shadowScope.current,
					{
						scaleX: [1, 0.86, 1.04, 1],
						opacity: [0.88, 0.65, 0.92, 0.88],
					},
					{ duration: 0.62, ease: [0.22, 1, 0.36, 1] },
				);
			} else {
				// "encourage" — energetic cheering double-hop
				void animateBody(
					bodyScope.current,
					{
						y: [0, -16, 2, -9, 1, 0],
						scaleX: [1, 0.9, 1.11, 0.94, 1.05, 1],
						scaleY: [1, 1.11, 0.89, 1.07, 0.96, 1],
						rotate: [0, -4, 4, -2, 0.5, 0],
					},
					{ duration: 0.8, ease: [0.22, 1, 0.36, 1] },
				);
				void animateShadow(
					shadowScope.current,
					{
						scaleX: [1, 0.72, 1.12, 0.82, 1.04, 1],
						opacity: [0.88, 0.48, 0.96, 0.62, 0.92, 0.88],
					},
					{ duration: 0.8, ease: [0.22, 1, 0.36, 1] },
				);
			}
		}

		if (mood === "celebrate" || mood === "encourage") {
			setSparkleBurst((k) => k + 1);
			setIsHappySquint(true);
			squintTimeoutRef.current = setTimeout(() => {
				setIsHappySquint(false);
			}, 420);
		} else {
			setIsBlinking(true);
			quickBlinkTimeoutRef.current = setTimeout(() => {
				setIsBlinking(false);
			}, 165);
		}
	}, [
		animateBody,
		animateShadow,
		bodyScope,
		gazeBiasX,
		mood,
		pulseKey,
		reduceMotion,
		shadowScope,
		targetGazeX,
		targetGazeY,
	]);

	// Interactive playful hop + wiggle + sparkle puff on tap/click
	const playTapHop = useCallback(() => {
		if (reduceMotion) return;

		setSparkleBurst((k) => k + 1);
		setIsHappySquint(true);
		if (squintTimeoutRef.current) clearTimeout(squintTimeoutRef.current);
		squintTimeoutRef.current = setTimeout(() => {
			setIsHappySquint(false);
		}, 380);

		if (bodyScope.current && shadowScope.current) {
			void animateBody(
				bodyScope.current,
				{
					y: [0, -18, 2, -6, 0],
					scaleX: [1, 0.89, 1.13, 0.96, 1],
					scaleY: [1, 1.13, 0.87, 1.05, 1],
					rotate: [0, -5.5, 5, -2, 0],
				},
				{ duration: 0.68, ease: [0.22, 1, 0.36, 1] },
			);
			void animateShadow(
				shadowScope.current,
				{
					scaleX: [1, 0.7, 1.14, 0.92, 1],
					opacity: [0.88, 0.45, 0.98, 0.76, 0.88],
				},
				{ duration: 0.68, ease: [0.22, 1, 0.36, 1] },
			);
		}
	}, [animateBody, animateShadow, bodyScope, reduceMotion, shadowScope]);

	useEffect(() => {
		if (interactKey === 0) return;
		playTapHop();
	}, [interactKey, playTapHop]);

	const handleTap = useCallback(() => {
		onInteract?.();
		playTapHop();
	}, [onInteract, playTapHop]);

	const eyeScaleY = isBlinking ? 0.08 : isHappySquint ? 0.76 : 1;
	const eyeOffsetY = isHappySquint ? -0.9 : 0;

	return (
		<button
			ref={containerRef}
			type="button"
			onClick={handleTap}
			aria-label={ariaLabel}
			className={cn(
				"group relative flex size-44 cursor-pointer select-none items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/50 focus-visible:ring-offset-4 sm:size-48",
				className,
			)}
		>
			{/* Whisper-soft brand-blue ambient halo behind the mascot */}
			<motion.span
				aria-hidden="true"
				key={`halo-${sparkleBurst}`}
				initial={reduceMotion ? false : { scale: 0.9, opacity: 0.5 }}
				animate={
					reduceMotion
						? { scale: 1, opacity: 0.65 }
						: { scale: [0.92, 1.08, 0.98], opacity: [0.55, 0.92, 0.65] }
				}
				transition={{ duration: 0.85, ease: "easeOut" }}
				className="pointer-events-none absolute inset-3 rounded-full bg-[radial-gradient(circle_at_50%_55%,rgba(40,164,254,0.16)_0%,rgba(40,164,254,0.05)_48%,rgba(40,164,254,0)_74%)]"
			/>

			{/* Celebration sparkles bursting around the crown */}
			{!reduceMotion ? (
				<AnimatePresence>
					<span
						key={sparkleBurst}
						aria-hidden="true"
						className="pointer-events-none absolute inset-0 flex items-center justify-center"
					>
						{SPARKLES.map((sparkle) => (
							<motion.span
								key={`${sparkleBurst}-${sparkle.id}`}
								className="absolute"
								initial={{
									x: sparkle.x * 0.35,
									y: sparkle.y * 0.35,
									scale: 0,
									opacity: 0,
									rotate: 0,
								}}
								animate={{
									x: [sparkle.x * 0.45, sparkle.x, sparkle.x * 1.12],
									y: [sparkle.y * 0.45, sparkle.y, sparkle.y - 8],
									scale: [0, 1.15, 0],
									opacity: [0, 1, 0],
									rotate: [0, sparkle.rotate, sparkle.rotate * 1.5],
								}}
								transition={{
									duration: 0.85,
									delay: sparkle.delay,
									ease: [0.22, 1, 0.36, 1],
								}}
							>
								<FourPointStar size={sparkle.size} color={sparkle.color} />
							</motion.span>
						))}
					</span>
				</AnimatePresence>
			) : null}

			{/* Anchored ground shadow: breathes & compresses inversely with mascot lift */}
			<div
				ref={shadowScope}
				aria-hidden="true"
				className="pointer-events-none absolute right-[20%] bottom-[5%] left-[20%] h-[10%]"
			>
				<motion.div
					animate={
						reduceMotion
							? undefined
							: {
									scaleX: [1.03, 0.84, 1.03],
									opacity: [0.95, 0.56, 0.95],
								}
					}
					transition={{
						duration: 3.2,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
					className="size-full rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(24,22,51,0.22)_0%,rgba(29,53,107,0.1)_55%,rgba(27,138,247,0)_100%)]"
				/>
			</div>

			{/* Mascot body motion stack: mount fade -> hover lift -> imperative reaction hop -> continuous idle breath & sway */}
			<motion.div
				initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.92 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				whileHover={reduceMotion ? undefined : { y: -4, scale: 1.03 }}
				whileTap={reduceMotion ? undefined : { scaleX: 1.07, scaleY: 0.92 }}
				transition={{ type: "spring", stiffness: 420, damping: 24 }}
				className="relative size-full"
				style={{ transformOrigin: "50% 85%" }}
			>
				<div
					ref={bodyScope}
					className="size-full"
					style={{ transformOrigin: "50% 85%" }}
				>
					<motion.div
						animate={
							reduceMotion
								? undefined
								: {
										y: [0, -6.5, 0],
										scaleX: [1.014, 0.986, 1.014],
										scaleY: [0.986, 1.018, 0.986],
									}
						}
						transition={{
							duration: 3.2,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
						className="size-full"
						style={{ transformOrigin: "50% 84%" }}
					>
						<motion.div
							animate={
								reduceMotion
									? undefined
									: {
											rotate: [-1.8, 2.1, -1.8],
										}
							}
							transition={{
								duration: 5.4,
								repeat: Number.POSITIVE_INFINITY,
								ease: "easeInOut",
							}}
							className="size-full"
							style={{ transformOrigin: "50% 82%" }}
						>
							<svg
								aria-hidden="true"
								xmlns="http://www.w3.org/2000/svg"
								viewBox="4 0 72 74"
								fill="none"
								className="size-full overflow-visible drop-shadow-[0_10px_18px_rgba(24,22,51,0.12)]"
							>
								<defs>
									<radialGradient
										id={id("body")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(49.94 31.61) rotate(107.5) scale(40.22 33.03)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#424262" offset="0" />
										<stop stopColor="#1E1C3A" offset=".362" />
										<stop stopColor="#181633" offset=".6904" />
										<stop stopColor="#20264F" offset=".8883" />
										<stop stopColor="#3479D7" offset="1" />
									</radialGradient>
									<linearGradient
										id={id("rightRim")}
										x1="70.75"
										x2="66.37"
										y1="29.11"
										y2="31"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".6" offset="0" />
										<stop
											stopColor="#4193FF"
											stopOpacity=".55"
											offset=".4427"
										/>
										<stop stopColor="#2458D3" stopOpacity="0" offset="1" />
									</linearGradient>
									<linearGradient
										id={id("topRim")}
										x1="48.35"
										x2="43.78"
										y1="10.03"
										y2="11.11"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".6" offset="0" />
										<stop
											stopColor="#418BFF"
											stopOpacity=".55"
											offset=".4427"
										/>
										<stop stopColor="#2454D0" stopOpacity="0" offset="1" />
									</linearGradient>
									<linearGradient
										id={id("leftCrownRim")}
										x1="37.71"
										x2="34.75"
										y1="14.24"
										y2="11.76"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity="0" offset="0" />
										<stop stopColor="#96B0FF" stopOpacity=".6" offset=".4844" />
										<stop stopColor="#2873E7" stopOpacity="0" offset="1" />
									</linearGradient>
									<linearGradient
										id={id("smallTipRim")}
										x1="26.56"
										x2="24.22"
										y1="26.69"
										y2="27.84"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity="0" offset="0" />
										<stop
											stopColor="#5485FF"
											stopOpacity=".55"
											offset=".4427"
										/>
										<stop stopColor="#2657CE" stopOpacity="0" offset="1" />
									</linearGradient>
									<linearGradient
										id={id("leftRim")}
										x1="21.41"
										x2="18.32"
										y1="31.65"
										y2="30.55"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity="0" offset="0" />
										<stop
											stopColor="#73A0FF"
											stopOpacity=".55"
											offset=".4427"
										/>
										<stop stopColor="#2763D5" stopOpacity="0" offset="1" />
									</linearGradient>
									<radialGradient
										id={id("sideGlint")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(22.13 48.47) rotate(78.55) scale(4.316 1.655)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".35" offset="0" />
										<stop stopColor="#fff" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("midGlint")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(49.7 29.65) rotate(127.4) scale(4.249 1.227)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".25" offset="0" />
										<stop stopColor="#fff" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("topGlint")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(46.93 16.15) rotate(123.7) scale(7.251 2.158)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".4" offset="0" />
										<stop stopColor="#fff" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("rightGlint")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(60.33 23.33) rotate(71.12) scale(7.593 2.884)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".45" offset="0" />
										<stop stopColor="#fff" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("smallTipGlint")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(26.85 30.7) rotate(65.15) scale(4.223 1.606)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#fff" stopOpacity=".5" offset="0" />
										<stop stopColor="#fff" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("leftSocket")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(33.59 50.6) rotate(90) scale(5.625 6.25)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#201F3D" offset="0" />
										<stop stopColor="#201F3D" offset=".6562" />
										<stop stopColor="#201F3D" stopOpacity="0" offset="1" />
									</radialGradient>
									<radialGradient
										id={id("rightSocket")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(56.34 50.6) rotate(90) scale(5.625 6.25)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#201F3D" offset="0" />
										<stop stopColor="#201F3D" offset=".6562" />
										<stop stopColor="#201F3D" stopOpacity="0" offset="1" />
									</radialGradient>
									<linearGradient
										id={id("pearlLeftEye")}
										x1="33.43"
										y1="46.43"
										x2="30.26"
										y2="54.74"
										gradientUnits="userSpaceOnUse"
									>
										<stop offset="0%" stopColor="#D8E5FA" />
										<stop offset="24%" stopColor="#FFFFFF" />
										<stop offset="52%" stopColor="#FCFEFF" />
										<stop offset="80%" stopColor="#E3EDFC" />
										<stop offset="100%" stopColor="#B5CAEB" />
									</linearGradient>
									<linearGradient
										id={id("pearlRightEye")}
										x1="56.83"
										y1="46.43"
										x2="60"
										y2="54.74"
										gradientUnits="userSpaceOnUse"
									>
										<stop offset="0%" stopColor="#D8E5FA" />
										<stop offset="24%" stopColor="#FFFFFF" />
										<stop offset="52%" stopColor="#FCFEFF" />
										<stop offset="80%" stopColor="#E3EDFC" />
										<stop offset="100%" stopColor="#B5CAEB" />
									</linearGradient>
								</defs>

								<g>
									{/* Core silhouette */}
									<path
										transform="scale(.9091)"
										d="m44.26 70.85c-18.76 0-26.48-12.89-26.48-23.97 0-10.4 4.77-18.49 6.15-19.86 0.39-0.39 0.78-0.4 1.25-0.11 1.1 0.71 2.78 2.7 3.63 3.91 2.3-9.21 10.81-15.98 14.48-20.13 0.64-0.7 1.16-0.82 1.84-0.28 2.64 2.28 5.32 5.83 6.36 9.19 0.64 2.14 0.85 4.77 0.86 6.26 1.93-3.2 5.19-6.26 6.69-7.02 0.54-0.27 0.94-0.2 1.37 0.2 3.81 4.01 10.37 15.47 10.37 27.15 0 12.65-8.08 24.66-26.52 24.66z"
										fill={`url(#${id("body")})`}
									/>

									{/* Subtle living rim-light shimmer */}
									<g
										className={reduceMotion ? undefined : "mascot-rim-shimmer"}
									>
										<path
											transform="scale(.9091)"
											d="m59.7 18.72c0.31-0.11 0.64 0.05 0.89 0.3 4.59 4.85 10.16 16.25 10.16 26.88l-1.18 0.29c0-11.57-6.19-23.02-9.87-27.47z"
											fill={`url(#${id("rightRim")})`}
										/>
										<path
											transform="scale(.9091)"
											d="m44.06 10.07c0.33-0.12 0.73 0.03 1.04 0.28 3.25 2.79 5.61 6.27 6.46 9.39l-0.76 0.5c-1.29-3.89-4.42-7.86-6.74-10.17z"
											fill={`url(#${id("topRim")})`}
										/>
										<path
											transform="scale(.9091)"
											d="m43.69 10.25 0.52 0.33c-4.24 5.77-12.85 12.19-14.96 20.63l-0.5-0.47c1.87-8.85 10.75-15.85 14.94-20.49z"
											fill={`url(#${id("leftCrownRim")})`}
										/>
										<path
											transform="scale(.9091)"
											d="m24.39 26.74c0.3-0.12 0.68 0.01 0.99 0.22 1.36 1.02 2.81 2.79 3.57 3.99l-0.26 1.86c-1.19-2.26-2.91-4.57-4.3-6.07z"
											fill={`url(#${id("smallTipRim")})`}
										/>
										<path
											transform="scale(.9091)"
											d="m24.05 26.98 0.46 0.27c-2.97 5.04-5.91 12.18-5.91 19.63h-0.85c-0.14-9.03 4.05-17.37 6.3-19.9z"
											fill={`url(#${id("leftRim")})`}
										/>
										<ellipse
											transform="scale(.9091)"
											cx="22.13"
											cy="48.47"
											rx="1.523"
											ry="4.453"
											fill={`url(#${id("sideGlint")})`}
											opacity=".7"
										/>
										<ellipse
											transform="matrix(.7336 .5369 -.5369 .7336 24.63 -21.48)"
											cx="49.7"
											cy="29.65"
											rx="1.216"
											ry="4.322"
											fill={`url(#${id("midGlint")})`}
											opacity=".5"
										/>
										<path
											transform="scale(.9091)"
											d="m44.47 11.15c2.93 2.54 5.11 6 6.04 9.31l-3.09 2.38c-2.25-3.64-3.13-7.94-2.95-11.69z"
											fill={`url(#${id("topGlint")})`}
											opacity=".6"
										/>
										<path
											transform="scale(.9091)"
											d="m59.54 19.25c4.48 5.02 7.28 12.26 7.89 18.49l-7.49-0.86c-2.36-5.97-1.79-12.3-0.4-17.63z"
											fill={`url(#${id("rightGlint")})`}
											opacity=".6"
										/>
										<path
											transform="scale(.9091)"
											d="m24.55 27.27c1.67 1.33 3.58 3.41 4.57 5.29l-1.36 2.88c-1.87-2.52-3-5.6-3.21-8.17z"
											fill={`url(#${id("smallTipGlint")})`}
											opacity=".6"
										/>
									</g>

									{/* Expressive eyes: gaze translation + independent organic blinking */}
									<g transform="scale(.9091)">
										<motion.g style={{ x: gazeX, y: gazeY }}>
											<circle
												cx="33.59"
												cy="50.6"
												r="6.25"
												fill={`url(#${id("leftSocket")})`}
												fillOpacity=".5"
											/>
											<circle
												cx="56.34"
												cy="50.6"
												r="6.25"
												fill={`url(#${id("rightSocket")})`}
												fillOpacity=".5"
											/>

											{/* Left pearl eye + matching highlights */}
											<g
												style={{
													transformBox: "fill-box",
													transformOrigin: "50% 62%",
													transform: `translateY(${eyeOffsetY}px) scaleY(${eyeScaleY})`,
													transition: reduceMotion
														? "none"
														: "transform 115ms cubic-bezier(0.22, 1, 0.36, 1)",
												}}
											>
												<path
													d="m39.09 51.79-10.44-6.55c-0.4-0.23-0.72-0.09-0.83 0.31-0.17 0.63-0.2 1.39-0.2 2.2 0 4.86 3.57 7.76 6.72 7.76 2.5 0 4.41-1.72 4.91-3.06 0.11-0.26 0.03-0.52-0.16-0.66z"
													fill={`url(#${id("pearlLeftEye")})`}
													stroke="#2D2D4F"
													strokeWidth=".25"
												/>
												<g fill="none" strokeLinecap="round">
													<path
														d="M29.10 46.08 L38.34 51.88"
														stroke="#FFFFFF"
														strokeWidth="0.32"
														opacity="0.85"
													/>
													<path
														d="M28.25 46.15 C27.85 49.15 29.14 52.10 31.23 53.68"
														stroke="#FFFFFF"
														strokeWidth="0.42"
														opacity="0.8"
													/>
													<path
														d="M30.50 53.57 C32.95 55.39 36.24 55.26 38.08 52.95"
														stroke="#829CCA"
														strokeWidth="0.45"
														opacity="0.38"
													/>
												</g>
											</g>

											{/* Right pearl eye + matching highlights (35ms organic blink lag) */}
											<g
												style={{
													transformBox: "fill-box",
													transformOrigin: "50% 62%",
													transform: `translateY(${eyeOffsetY}px) scaleY(${eyeScaleY})`,
													transition: reduceMotion
														? "none"
														: "transform 115ms cubic-bezier(0.22, 1, 0.36, 1) 35ms",
												}}
											>
												<path
													d="m50.91 51.79 10.54-6.58c0.39-0.24 0.72-0.12 0.82 0.29 0.16 0.65 0.2 1.38 0.2 2.16 0 4.94-3.62 7.85-6.71 7.85-2.55 0-4.48-1.77-5.01-3.06-0.11-0.27-0.03-0.53 0.16-0.66z"
													fill={`url(#${id("pearlRightEye")})`}
													stroke="#2D2D4F"
													strokeWidth=".25"
												/>
												<g fill="none" strokeLinecap="round">
													<path
														d="M61.17 46.03 L51.70 51.90"
														stroke="#FFFFFF"
														strokeWidth="0.32"
														opacity="0.85"
													/>
													<path
														d="M61.83 46.15 C62.20 49.15 60.91 52.10 58.82 53.68"
														stroke="#FFFFFF"
														strokeWidth="0.42"
														opacity="0.8"
													/>
													<path
														d="M59.60 53.57 C57.15 55.39 53.86 55.26 52.02 52.95"
														stroke="#829CCA"
														strokeWidth="0.45"
														opacity="0.38"
													/>
												</g>
											</g>
										</motion.g>
									</g>
								</g>
							</svg>
						</motion.div>
					</motion.div>
				</div>
			</motion.div>
		</button>
	);
}
