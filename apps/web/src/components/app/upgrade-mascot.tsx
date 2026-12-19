import {
	AnimatePresence,
	motion,
	useAnimate,
	useMotionValue,
	useReducedMotion,
	useSpring,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface UpgradeMascotProps {
	/** Whether the enclosing upgrade card is hovered or focused. */
	isCardActive: boolean;
	/** Whether the upgrade CTA button is specifically hovered or focused. */
	isButtonActive: boolean;
	/** Normalized pointer offset relative to the mascot (-1..1), or null at rest. */
	pointerOffset: { x: number; y: number } | null;
	/** Increment to trigger an enthusiastic celebratory hop (e.g. on CTA click). */
	burstKey?: number;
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
		id: "left-sky",
		x: 2,
		y: 10,
		size: 8.5,
		color: "#28A4FE",
		delay: 0.03,
		rotate: -20,
	},
	{
		id: "top-ice",
		x: 52,
		y: -4,
		size: 7.5,
		color: "#5BBEFF",
		delay: 0.1,
		rotate: 22,
	},
	{
		id: "cheek-glint",
		x: -8,
		y: 36,
		size: 6,
		color: "#93D5FF",
		delay: 0.15,
		rotate: -26,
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
 * Animated English.now mascot derived from rabbit-logo(2).svg,
 * peeking playfully from the edge of the sidebar Upgrade card.
 *
 * Features quiet living idle motion (breathing, sway, organic blinking)
 * and emerges eagerly when the user hovers or focuses the card or CTA.
 */
export function UpgradeMascot({
	isCardActive,
	isButtonActive,
	pointerOffset,
	burstKey = 0,
	className,
}: UpgradeMascotProps) {
	const uid = `upmascot${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const id = (name: string) => `${uid}-${name}`;
	const reduceMotion = useReducedMotion();

	const [hopScope, animateHop] = useAnimate();

	const [isBlinking, setIsBlinking] = useState(false);
	const [isHappySquint, setIsHappySquint] = useState(false);
	const [sparkleKey, setSparkleKey] = useState(0);

	const squintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const prevCardActiveRef = useRef(false);
	const prevButtonActiveRef = useRef(false);
	const prevBurstKeyRef = useRef(burstKey);

	// Smooth eye-gaze tracking in native 0..88 SVG units
	const targetGazeX = useMotionValue(-1.1);
	const targetGazeY = useMotionValue(0.35);
	const gazeX = useSpring(targetGazeX, { stiffness: 170, damping: 20 });
	const gazeY = useSpring(targetGazeY, { stiffness: 170, damping: 20 });

	useEffect(() => {
		return () => {
			if (squintTimerRef.current) clearTimeout(squintTimerRef.current);
		};
	}, []);

	// Update eye gaze based on pointer offset & button hover state
	useEffect(() => {
		if (reduceMotion) {
			targetGazeX.set(0);
			targetGazeY.set(0);
			return;
		}

		if (pointerOffset) {
			targetGazeX.set(pointerOffset.x * 2.3);
			targetGazeY.set(pointerOffset.y * 1.5 + (isButtonActive ? 0.65 : 0));
			return;
		}

		if (isButtonActive) {
			targetGazeX.set(-1.35);
			targetGazeY.set(1.35);
			return;
		}

		if (isCardActive) {
			targetGazeX.set(-1.6);
			targetGazeY.set(-0.2);
			return;
		}

		// Resting curious glance gently toward the upgrade copy
		targetGazeX.set(-1.1);
		targetGazeY.set(0.35);
	}, [
		isButtonActive,
		isCardActive,
		pointerOffset,
		reduceMotion,
		targetGazeX,
		targetGazeY,
	]);

	// Organic randomized blinking loop (with occasional double-blink)
	useEffect(() => {
		if (reduceMotion) return;
		let nextTimer: ReturnType<typeof setTimeout>;
		let closeTimer: ReturnType<typeof setTimeout>;
		let secondTimer: ReturnType<typeof setTimeout>;

		const scheduleBlink = () => {
			const delay = 3100 + Math.random() * 3200;
			nextTimer = setTimeout(() => {
				const isDouble = Math.random() < 0.25;
				setIsBlinking(true);

				closeTimer = setTimeout(() => {
					setIsBlinking(false);
					if (isDouble) {
						secondTimer = setTimeout(() => {
							setIsBlinking(true);
							closeTimer = setTimeout(() => {
								setIsBlinking(false);
								scheduleBlink();
							}, 135);
						}, 125);
					} else {
						scheduleBlink();
					}
				}, 150);
			}, delay);
		};

		scheduleBlink();
		return () => {
			clearTimeout(nextTimer);
			clearTimeout(closeTimer);
			clearTimeout(secondTimer);
		};
	}, [reduceMotion]);

	// Sparkle puff & happy squint when card becomes active
	useEffect(() => {
		const enteredCard = isCardActive && !prevCardActiveRef.current;
		prevCardActiveRef.current = isCardActive;

		if (reduceMotion || !enteredCard) return;

		setSparkleKey((k) => k + 1);
		setIsHappySquint(true);
		if (squintTimerRef.current) clearTimeout(squintTimerRef.current);
		squintTimerRef.current = setTimeout(() => {
			setIsHappySquint(false);
		}, 360);
	}, [isCardActive, reduceMotion]);

	// Playful micro-hop when pointer enters the "Upgrade to Pro" button
	useEffect(() => {
		const enteredButton = isButtonActive && !prevButtonActiveRef.current;
		prevButtonActiveRef.current = isButtonActive;

		if (reduceMotion || !enteredButton) return;

		if (hopScope.current) {
			void animateHop(
				hopScope.current,
				{
					y: [0, -4.5, 0.8, -1.4, 0],
					scaleX: [1, 0.95, 1.05, 0.99, 1],
					scaleY: [1, 1.06, 0.95, 1.01, 1],
				},
				{ duration: 0.48, ease: [0.22, 1, 0.36, 1] },
			);
		}
	}, [animateHop, hopScope, isButtonActive, reduceMotion]);

	// Celebratory bounce when CTA is clicked
	useEffect(() => {
		if (burstKey === prevBurstKeyRef.current) return;
		prevBurstKeyRef.current = burstKey;
		if (reduceMotion) return;

		setSparkleKey((k) => k + 1);
		setIsHappySquint(true);
		if (squintTimerRef.current) clearTimeout(squintTimerRef.current);
		squintTimerRef.current = setTimeout(() => {
			setIsHappySquint(false);
		}, 420);

		if (hopScope.current) {
			void animateHop(
				hopScope.current,
				{
					y: [0, -7, 1.2, -2.4, 0],
					scaleX: [1, 0.91, 1.09, 0.97, 1],
					scaleY: [1, 1.09, 0.91, 1.03, 1],
				},
				{ duration: 0.6, ease: [0.22, 1, 0.36, 1] },
			);
		}
	}, [animateHop, burstKey, hopScope, reduceMotion]);

	const eyeScaleY = isBlinking ? 0.08 : isHappySquint ? 0.74 : 1;
	const eyeOffsetY = isHappySquint ? -0.85 : 0;

	return (
		<div
			aria-hidden="true"
			className={cn(
				"rtl:-scale-x-100 pointer-events-none relative select-none",
				className,
			)}
		>
			{/* Delicate sparkles bursting around the mascot on hover/click */}
			{!reduceMotion && sparkleKey > 0 ? (
				<AnimatePresence>
					<span
						key={sparkleKey}
						className="pointer-events-none absolute inset-0"
					>
						{SPARKLES.map((sparkle) => (
							<motion.span
								key={`${sparkleKey}-${sparkle.id}`}
								className="absolute"
								style={{
									left: `${sparkle.x}%`,
									top: `${sparkle.y}%`,
								}}
								initial={{
									scale: 0,
									opacity: 0,
									x: 4,
									y: 6,
									rotate: 0,
								}}
								animate={{
									scale: [0, 1.15, 0],
									opacity: [0, 1, 0],
									x: [4, 0, -2],
									y: [6, 0, -5],
									rotate: [0, sparkle.rotate, sparkle.rotate * 1.45],
								}}
								transition={{
									duration: 0.72,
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

			{/* Interactive peek-in layer: tucked into the card edge at rest, emerges on hover/focus */}
			<motion.div
				animate={
					reduceMotion
						? { x: 0, y: 0, rotate: -14, scale: 1 }
						: isCardActive
							? {
									x: isButtonActive ? -7.5 : -5.5,
									y: isButtonActive ? -3 : -2,
									rotate: isButtonActive ? -19 : -17.5,
									scale: isButtonActive ? 1.06 : 1.045,
								}
							: {
									x: 0,
									y: 0,
									rotate: -14,
									scale: 1,
								}
				}
				transition={{
					type: "spring",
					stiffness: 380,
					damping: 22,
					mass: 0.75,
				}}
				className="relative size-full"
				style={{ transformOrigin: "50% 65%" }}
			>
				{/* Imperative micro-hop / celebration bounce container */}
				<div
					ref={hopScope}
					className="size-full"
					style={{ transformOrigin: "50% 78%" }}
				>
					{/* Quiet continuous breathing float */}
					<motion.div
						animate={
							reduceMotion
								? undefined
								: {
										y: [0, -2.2, 0],
										scaleX: [1.012, 0.988, 1.012],
										scaleY: [0.988, 1.016, 0.988],
									}
						}
						transition={{
							duration: 3.4,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
						className="size-full"
						style={{ transformOrigin: "50% 80%" }}
					>
						{/* Gentle living sway */}
						<motion.div
							animate={
								reduceMotion
									? undefined
									: {
											rotate: [-1.5, 1.8, -1.5],
										}
							}
							transition={{
								duration: 5.2,
								repeat: Number.POSITIVE_INFINITY,
								ease: "easeInOut",
							}}
							className="size-full"
							style={{ transformOrigin: "50% 76%" }}
						>
							<svg
								aria-hidden="true"
								xmlns="http://www.w3.org/2000/svg"
								viewBox="14 6 60 68"
								fill="none"
								className="size-full overflow-visible drop-shadow-[0_6px_12px_rgba(24,22,51,0.14)]"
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
									<radialGradient
										id={id("lowerBounce")}
										cx="0"
										cy="0"
										r="1"
										gradientTransform="translate(42 68.8) rotate(90) scale(9.2 25)"
										gradientUnits="userSpaceOnUse"
									>
										<stop stopColor="#4C8FE6" stopOpacity=".24" />
										<stop offset=".55" stopColor="#3471C4" stopOpacity=".1" />
										<stop offset="1" stopColor="#3471C4" stopOpacity="0" />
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
									<path
										id={id("silhouette")}
										d="m44.26 70.85c-18.76 0-26.48-12.89-26.48-23.97 0-10.4 4.77-18.49 6.15-19.86 0.39-0.39 0.78-0.4 1.25-0.11 1.1 0.71 2.78 2.7 3.63 3.91 2.3-9.21 10.81-15.98 14.48-20.13 0.64-0.7 1.16-0.82 1.84-0.28 2.64 2.28 5.32 5.83 6.36 9.19 0.64 2.14 0.85 4.77 0.86 6.26 1.93-3.2 5.19-6.26 6.69-7.02 0.54-0.27 0.94-0.2 1.37 0.2 3.81 4.01 10.37 15.47 10.37 27.15 0 12.65-8.08 24.66-26.52 24.66z"
									/>
									<clipPath id={id("bodyClip")}>
										<use href={`#${id("silhouette")}`} />
									</clipPath>
								</defs>

								{/* Core rabbit-logo(2).svg mascot body */}
								<g>
									<use
										href={`#${id("silhouette")}`}
										fill={`url(#${id("body")})`}
									/>
									<g clipPath={`url(#${id("bodyClip")})`}>
										<ellipse
											cx="42"
											cy="65"
											rx="28"
											ry="13"
											fill={`url(#${id("lowerBounce")})`}
										/>
									</g>

									{/* Living blue rim-light & specular glints */}
									<g
										className={reduceMotion ? undefined : "mascot-rim-shimmer"}
									>
										<path
											d="m59.7 18.72c0.31-0.11 0.64 0.05 0.89 0.3 4.59 4.85 10.16 16.25 10.16 26.88l-1.18 0.29c0-11.57-6.19-23.02-9.87-27.47z"
											fill={`url(#${id("rightRim")})`}
										/>
										<path
											d="m44.06 10.07c0.33-0.12 0.73 0.03 1.04 0.28 3.25 2.79 5.61 6.27 6.46 9.39l-0.76 0.5c-1.29-3.89-4.42-7.86-6.74-10.17z"
											fill={`url(#${id("topRim")})`}
										/>
										<path
											d="m43.69 10.25 0.52 0.33c-4.24 5.77-12.85 12.19-14.96 20.63l-0.5-0.47c1.87-8.85 10.75-15.85 14.94-20.49z"
											fill={`url(#${id("leftCrownRim")})`}
										/>
										<path
											d="m24.39 26.74c0.3-0.12 0.68 0.01 0.99 0.22 1.36 1.02 2.81 2.79 3.57 3.99l-0.26 1.86c-1.19-2.26-2.91-4.57-4.3-6.07z"
											fill={`url(#${id("smallTipRim")})`}
										/>
										<path
											d="m24.05 26.98 0.46 0.27c-2.97 5.04-5.91 12.18-5.91 19.63h-0.85c-0.14-9.03 4.05-17.37 6.3-19.9z"
											fill={`url(#${id("leftRim")})`}
										/>
										<ellipse
											cx="22.13"
											cy="48.47"
											rx="1.523"
											ry="4.453"
											fill={`url(#${id("sideGlint")})`}
											opacity=".7"
										/>
										<ellipse
											transform="rotate(36.2 49.7 29.65)"
											cx="49.7"
											cy="29.65"
											rx="1.216"
											ry="4.322"
											fill={`url(#${id("midGlint")})`}
											opacity=".5"
										/>
										<path
											d="m44.47 11.15c2.93 2.54 5.11 6 6.04 9.31l-3.09 2.38c-2.25-3.64-3.13-7.94-2.95-11.69z"
											fill={`url(#${id("topGlint")})`}
											opacity=".6"
										/>
										<path
											d="m59.54 19.25c4.48 5.02 7.28 12.26 7.89 18.49l-7.49-0.86c-2.36-5.97-1.79-12.3-0.4-17.63z"
											fill={`url(#${id("rightGlint")})`}
											opacity=".6"
										/>
										<path
											d="m24.55 27.27c1.67 1.33 3.58 3.41 4.57 5.29l-1.36 2.88c-1.87-2.52-3-5.6-3.21-8.17z"
											fill={`url(#${id("smallTipGlint")})`}
											opacity=".6"
										/>
									</g>

									{/* Expressive pearl eyes with pointer-aware gaze & organic blinking */}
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

										{/* Left pearl eye */}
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

										{/* Right pearl eye (35ms natural blink lag) */}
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
							</svg>
						</motion.div>
					</motion.div>
				</div>
			</motion.div>
		</div>
	);
}
