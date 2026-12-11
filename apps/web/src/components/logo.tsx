import { Link } from "@tanstack/react-router";
import type * as React from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";

type LogoMarkVariant = "lime" | "neutral";

interface LogoMarkProps {
	className?: string;
	variant?: LogoMarkVariant;
}

interface LogoProps extends LogoMarkProps {
	link?: string;
	linkClassName?: string;
	onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

export function LogoMark({ className }: LogoMarkProps) {
	const uid = `logo${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const id = (name: string) => `${uid}-${name}`;

	return (
		<div className={cn("logo-mark relative size-8.5", className)}>
			<svg
				aria-hidden="true"
				xmlns="http://www.w3.org/2000/svg"
				className="size-full rounded-xl"
				fill="none"
				viewBox="0 0 80 80"
			>
				<defs>
					<linearGradient
						id={id("background")}
						x1="40"
						y1="0"
						x2="40"
						y2="80"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#28A4FE" />
						<stop offset="1" stopColor="#1D92FB" />
					</linearGradient>
					<radialGradient
						id={id("backgroundLight")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(31 17) rotate(72) scale(63 57)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#76D9FF" stopOpacity=".32" />
						<stop offset=".58" stopColor="#50BCFF" stopOpacity=".09" />
						<stop offset="1" stopColor="#1682EC" stopOpacity=".16" />
					</radialGradient>
					<linearGradient
						id={id("iconRim")}
						x1="23"
						y1="0"
						x2="56"
						y2="80"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#B9EDFF" stopOpacity=".65" />
						<stop offset=".35" stopColor="#7ACFFF" stopOpacity=".12" />
						<stop offset=".75" stopColor="#116CDA" stopOpacity=".08" />
						<stop offset="1" stopColor="#106DCE" stopOpacity=".38" />
					</linearGradient>
					<radialGradient
						id={id("body")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(49.94 31.61) rotate(107.5) scale(40.22 33.03)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#424262" />
						<stop offset=".362" stopColor="#1E1C3A" />
						<stop offset=".6904" stopColor="#181633" />
						<stop offset=".8883" stopColor="#20264F" />
						<stop offset="1" stopColor="#3479D7" />
					</radialGradient>
					<radialGradient
						id={id("upperSheen")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(38 25) rotate(118) scale(19 13)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#88A8DF" stopOpacity=".11" />
						<stop offset="1" stopColor="#6982CF" stopOpacity="0" />
					</radialGradient>
					<linearGradient
						id={id("rightRim")}
						x1="70.75"
						y1="29.11"
						x2="66.37"
						y2="31"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity=".6" />
						<stop offset=".4427" stopColor="#4193FF" stopOpacity=".55" />
						<stop offset="1" stopColor="#2458D3" stopOpacity="0" />
					</linearGradient>
					<linearGradient
						id={id("topRim")}
						x1="48.35"
						y1="10.03"
						x2="43.78"
						y2="11.11"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity=".6" />
						<stop offset=".4427" stopColor="#418BFF" stopOpacity=".55" />
						<stop offset="1" stopColor="#2454D0" stopOpacity="0" />
					</linearGradient>
					<linearGradient
						id={id("leftCrownRim")}
						x1="37.71"
						y1="14.24"
						x2="34.75"
						y2="11.76"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity="0" />
						<stop offset=".4844" stopColor="#96B0FF" stopOpacity=".6" />
						<stop offset="1" stopColor="#2873E7" stopOpacity="0" />
					</linearGradient>
					<linearGradient
						id={id("smallTipRim")}
						x1="26.56"
						y1="26.69"
						x2="24.22"
						y2="27.84"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity="0" />
						<stop offset=".4427" stopColor="#5485FF" stopOpacity=".55" />
						<stop offset="1" stopColor="#2657CE" stopOpacity="0" />
					</linearGradient>
					<linearGradient
						id={id("leftRim")}
						x1="21.41"
						y1="31.65"
						x2="18.32"
						y2="30.55"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity="0" />
						<stop offset=".4427" stopColor="#73A0FF" stopOpacity=".55" />
						<stop offset="1" stopColor="#2763D5" stopOpacity="0" />
					</linearGradient>
					<radialGradient
						id={id("sideGlint")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(21.6 46.6) rotate(82) scale(7.2 1.8)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#B6D4FF" stopOpacity=".28" />
						<stop offset="1" stopColor="#89B9FF" stopOpacity="0" />
					</radialGradient>
					<radialGradient
						id={id("topGlint")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(46.93 16.15) rotate(123.7) scale(7.251 2.158)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity=".4" />
						<stop offset="1" stopColor="#fff" stopOpacity="0" />
					</radialGradient>
					<radialGradient
						id={id("rightGlint")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(60.33 23.33) rotate(71.12) scale(7.593 2.884)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity=".45" />
						<stop offset="1" stopColor="#fff" stopOpacity="0" />
					</radialGradient>
					<radialGradient
						id={id("smallTipGlint")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(26.85 30.7) rotate(65.15) scale(4.223 1.606)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#fff" stopOpacity=".5" />
						<stop offset="1" stopColor="#fff" stopOpacity="0" />
					</radialGradient>
					<linearGradient
						id={id("crownFold")}
						x1="49.4"
						y1="23"
						x2="43"
						y2="37"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#7C94C9" stopOpacity="0" />
						<stop offset=".4" stopColor="#8B9CCB" stopOpacity=".18" />
						<stop offset="1" stopColor="#545D94" stopOpacity="0" />
					</linearGradient>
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
						id={id("lowerRim")}
						x1="29"
						y1="62"
						x2="56"
						y2="71"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#74B6FF" stopOpacity="0" />
						<stop offset=".35" stopColor="#84C1FF" stopOpacity=".3" />
						<stop offset=".72" stopColor="#65A9FC" stopOpacity=".23" />
						<stop offset="1" stopColor="#4A8BE8" stopOpacity="0" />
					</linearGradient>
					<radialGradient
						id={id("leftSocket")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(50 41) scale(6.1 8.4)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#111027" stopOpacity=".55" />
						<stop offset=".7" stopColor="#14132D" stopOpacity=".3" />
						<stop offset="1" stopColor="#201F3D" stopOpacity="0" />
					</radialGradient>
					<radialGradient
						id={id("rightSocket")}
						cx="0"
						cy="0"
						r="1"
						gradientTransform="translate(64 41) scale(5.1 8)"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#111027" stopOpacity=".55" />
						<stop offset=".7" stopColor="#14132D" stopOpacity=".3" />
						<stop offset="1" stopColor="#201F3D" stopOpacity="0" />
					</radialGradient>
					<linearGradient
						id={id("pearlLeft")}
						x1="48.5"
						y1="34.1"
						x2="52"
						y2="47.9"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#FFFFFF" />
						<stop offset=".48" stopColor="#FCFEFF" />
						<stop offset=".82" stopColor="#E9F2FF" />
						<stop offset="1" stopColor="#C4D6F0" />
					</linearGradient>
					<linearGradient
						id={id("pearlRight")}
						x1="62.5"
						y1="34.5"
						x2="66"
						y2="47.5"
						gradientUnits="userSpaceOnUse"
					>
						<stop stopColor="#FFFFFF" />
						<stop offset=".48" stopColor="#FCFEFF" />
						<stop offset=".82" stopColor="#E9F2FF" />
						<stop offset="1" stopColor="#C4D6F0" />
					</linearGradient>
					<path
						id={id("iconShape")}
						d="M27 0h26c9.4 0 14.1 0 18.1 2.4a18 18 0 0 1 6.5 6.5C80 12.9 80 17.6 80 27v26c0 9.4 0 14.1-2.4 18.1a18 18 0 0 1-6.5 6.5C67.1 80 62.4 80 53 80H27c-9.4 0-14.1 0-18.1-2.4a18 18 0 0 1-6.5-6.5C0 67.1 0 62.4 0 53V27c0-9.4 0-14.1 2.4-18.1a18 18 0 0 1 6.5-6.5C12.9 0 17.6 0 27 0Z"
					/>
					<path
						id={id("silhouette")}
						d="M44.26 70.85c-18.76 0-26.48-12.89-26.48-23.97 0-10.4 4.77-18.49 6.15-19.86.39-.39.78-.4 1.25-.11 1.1.71 2.78 2.7 3.63 3.91 2.3-9.21 10.81-15.98 14.48-20.13.64-.7 1.16-.82 1.84-.28 2.64 2.28 5.32 5.83 6.36 9.19.64 2.14.85 4.77.86 6.26 1.93-3.2 5.19-6.26 6.69-7.02.54-.27.94-.2 1.37.2 3.81 4.01 10.37 15.47 10.37 27.15 0 12.65-8.08 24.66-26.52 24.66Z"
					/>
					<clipPath id={id("iconClip")}>
						<use href={`#${id("iconShape")}`} />
					</clipPath>
					<clipPath id={id("bodyClip")}>
						<use href={`#${id("silhouette")}`} />
					</clipPath>
				</defs>

				<g clipPath={`url(#${id("iconClip")})`}>
					<use
						href={`#${id("iconShape")}`}
						fill={`url(#${id("background")})`}
					/>
					<use
						href={`#${id("iconShape")}`}
						fill={`url(#${id("backgroundLight")})`}
					/>

					<g transform="matrix(1.2943547758261065 -0.6035675308680357 0.6035675308680357 1.2943547758261065 -45.33302294002729 22.6236776465406)">
						<use href={`#${id("silhouette")}`} fill={`url(#${id("body")})`} />
						<g clipPath={`url(#${id("bodyClip")})`}>
							<ellipse
								cx="38"
								cy="25"
								rx="22"
								ry="22"
								fill={`url(#${id("upperSheen")})`}
							/>
							<ellipse
								cx="42"
								cy="65"
								rx="28"
								ry="13"
								fill={`url(#${id("lowerBounce")})`}
							/>
							<ellipse
								cx="21.6"
								cy="46.6"
								rx="2.4"
								ry="8"
								fill={`url(#${id("sideGlint")})`}
							/>
						</g>

						<path
							d="M59.7 18.72c.31-.11.64.05.89.3 4.59 4.85 10.16 16.25 10.16 26.88l-1.18.29c0-11.57-6.19-23.02-9.87-27.47Z"
							fill={`url(#${id("rightRim")})`}
						/>
						<path
							d="M44.06 10.07c.33-.12.73.03 1.04.28 3.25 2.79 5.61 6.27 6.46 9.39l-.76.5c-1.29-3.89-4.42-7.86-6.74-10.17Z"
							fill={`url(#${id("topRim")})`}
						/>
						<path
							d="m43.69 10.25.52.33c-4.24 5.77-12.85 12.19-14.96 20.63l-.5-.47c1.87-8.85 10.75-15.85 14.94-20.49Z"
							fill={`url(#${id("leftCrownRim")})`}
						/>
						<path
							d="M24.39 26.74c.3-.12.68.01.99.22 1.36 1.02 2.81 2.79 3.57 3.99l-.26 1.86c-1.19-2.26-2.91-4.57-4.3-6.07Z"
							fill={`url(#${id("smallTipRim")})`}
						/>
						<path
							d="m24.05 26.98.46.27c-2.97 5.04-5.91 12.18-5.91 19.63h-.85c-.14-9.03 4.05-17.37 6.3-19.9Z"
							fill={`url(#${id("leftRim")})`}
						/>
						<path
							d="M44.47 11.15c2.93 2.54 5.11 6 6.04 9.31l-3.09 2.38c-2.25-3.64-3.13-7.94-2.95-11.69Z"
							fill={`url(#${id("topGlint")})`}
							opacity=".67"
						/>
						<path
							d="M59.54 19.25c4.48 5.02 7.28 12.26 7.89 18.49l-7.49-.86c-2.36-5.97-1.79-12.3-.4-17.63Z"
							fill={`url(#${id("rightGlint")})`}
							opacity=".64"
						/>
						<path
							d="M24.55 27.27c1.67 1.33 3.58 3.41 4.57 5.29l-1.36 2.88c-1.87-2.52-3-5.6-3.21-8.17Z"
							fill={`url(#${id("smallTipGlint")})`}
							opacity=".6"
						/>
						<path
							d="M50.9 21.6c.1 4.4-1.5 7.3-4.4 10.2-1.8 1.8-3 3.4-3.6 5.3 2.2-3.5 5.2-4.5 7.5-7.3 1.2-1.5 1.5-2.5 1.7-3.4-.1-1.9-.4-3.5-1.2-4.8Z"
							fill={`url(#${id("crownFold")})`}
						/>
						<path
							d="M24.7 59.6c4.6 6.5 11.1 9.6 19.6 9.6 9.1 0 15.4-3.1 19.7-8.8"
							stroke={`url(#${id("lowerRim")})`}
							strokeWidth=".7"
							strokeLinecap="round"
						/>

						<g>
							<ellipse
								cx="50"
								cy="41"
								rx="6.1"
								ry="8.4"
								fill={`url(#${id("leftSocket")})`}
							/>
							<ellipse
								cx="64"
								cy="41"
								rx="5.1"
								ry="8"
								fill={`url(#${id("rightSocket")})`}
							/>
							<g className="logo-eye">
								<ellipse
									cx="50"
									cy="41"
									rx="4.25"
									ry="6.9"
									fill={`url(#${id("pearlLeft")})`}
									stroke="#2D2D4F"
									strokeWidth=".2"
								/>
								<path
									d="M47.05 37.35c.6-1.68 1.6-2.68 2.85-2.78"
									stroke="#fff"
									strokeWidth=".35"
									strokeLinecap="round"
									opacity=".8"
								/>
							</g>
							<g className="logo-eye logo-eye-lag">
								<ellipse
									cx="64"
									cy="41"
									rx="3.45"
									ry="6.5"
									fill={`url(#${id("pearlRight")})`}
									stroke="#2D2D4F"
									strokeWidth=".2"
								/>
								<path
									d="M61.75 37.5c.43-1.45 1.16-2.28 2.1-2.47"
									stroke="#fff"
									strokeWidth=".35"
									strokeLinecap="round"
									opacity=".8"
								/>
							</g>
						</g>
					</g>
				</g>
				<path
					d="M27 .5h26c9.3 0 14 0 17.84 2.33a17.5 17.5 0 0 1 6.33 6.33C79.5 13 79.5 17.7 79.5 27v26c0 9.3 0 14-2.33 17.84a17.5 17.5 0 0 1-6.33 6.33C67 79.5 62.3 79.5 53 79.5H27c-9.3 0-14 0-17.84-2.33a17.5 17.5 0 0 1-6.33-6.33C.5 67 .5 62.3 .5 53V27c0-9.3 0-14 2.33-17.84a17.5 17.5 0 0 1 6.33-6.33C13 .5 17.7 .5 27 .5Z"
					stroke={`url(#${id("iconRim")})`}
					strokeWidth=".65"
				/>
			</svg>
		</div>
	);
}

export default function Logo({
	link = "/",
	linkClassName,
	onClick,
	...logoMarkProps
}: LogoProps) {
	return (
		<Link
			to={link}
			onClick={onClick}
			className={cn("inline-flex items-center gap-1", linkClassName)}
		>
			<LogoMark {...logoMarkProps} />
		</Link>
	);
}
