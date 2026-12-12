import { motion, useReducedMotion } from "motion/react";

/**
 * Whisper-faint monochrome SVG line details floating behind the welcome mascot.
 * Styled at near-invisible opacity (~5–8%) so they add quiet texture and subtle
 * backdrop refraction behind the Liquid Glass bubble without competing for focus.
 */
export function WelcomeBackdrop() {
	const reduceMotion = useReducedMotion();

	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center"
		>
			<div className="flex items-center justify-center [mask-image:radial-gradient(ellipse_68%_68%_at_50%_52%,black_46%,transparent_100%)]">
				<svg
					aria-hidden="true"
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 640 460"
					fill="none"
					className="h-auto w-[560px] max-w-none text-[#172033] sm:w-[680px]"
				>
					{/* Delicate orbital journey path & soft partial halo arcs behind the mascot */}
					<g
						stroke="currentColor"
						strokeLinecap="round"
						strokeLinejoin="round"
						opacity="0.055"
					>
						<path
							d="M78 332 C164 268 242 232 324 226 C408 220 484 202 562 162"
							strokeWidth="1.2"
							strokeDasharray="3 6"
						/>
						<path
							d="M204 236 A126 126 0 0 1 434 228"
							strokeWidth="1.1"
							strokeDasharray="2 7"
						/>
						<path
							d="M214 352 A124 124 0 0 0 426 352"
							strokeWidth="1"
							strokeDasharray="1.5 6"
						/>
					</g>

					{/* Drift layer A: speech bubble, sound wave, paper plane, globe */}
					<motion.g
						animate={reduceMotion ? undefined : { y: [-3.5, 3.5, -3.5] }}
						transition={{
							duration: 8.5,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
						stroke="currentColor"
						strokeWidth="1.4"
						strokeLinecap="round"
						strokeLinejoin="round"
						opacity="0.07"
					>
						{/* Minimalist speech bubble (top-left) */}
						<g transform="translate(92 98) rotate(-10)">
							<path d="M4 10 C4 5.5 7.5 2 12 2 H28 C32.5 2 36 5.5 36 10 V19 C36 23.5 32.5 27 28 27 H16 L9 32 V27 H12 C7.5 27 4 23.5 4 19 Z" />
							<path d="M12 12 H28" strokeWidth="1.25" />
							<path d="M12 17.5 H22" strokeWidth="1.25" />
						</g>

						{/* Minimalist voice waveform (top-right) */}
						<g transform="translate(508 98) rotate(9)">
							<path d="M4 14 V20" />
							<path d="M10 9 V25" />
							<path d="M16 4 V30" />
							<path d="M22 10 V24" />
							<path d="M28 13 V21" />
						</g>

						{/* Paper plane with dotted trail (lower-left) */}
						<g transform="translate(114 334) rotate(-12)">
							<path d="M2 15 L31 4 L22 27 L15 18 Z" />
							<path d="M31 4 L15 18 V24 L19 20" strokeWidth="1.2" />
							<path
								d="M-12 24 C-7 23 -3 21 0 18"
								strokeWidth="1.15"
								strokeDasharray="2 4"
							/>
						</g>

						{/* Globe outline (mid-right) */}
						<g transform="translate(534 222) rotate(-8)">
							<circle cx="16" cy="16" r="13" />
							<ellipse cx="16" cy="16" rx="6" ry="13" strokeWidth="1.2" />
							<path d="M4 16 H28" strokeWidth="1.2" />
							<path d="M6.5 10.5 Q16 12.5 25.5 10.5" strokeWidth="1.1" />
							<path d="M6.5 21.5 Q16 19.5 25.5 21.5" strokeWidth="1.1" />
						</g>
					</motion.g>

					{/* Drift layer B: open book, microphone, Aa glyph, quotation flourish */}
					<motion.g
						animate={reduceMotion ? undefined : { y: [3, -3.5, 3] }}
						transition={{
							duration: 10.2,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
						stroke="currentColor"
						strokeWidth="1.4"
						strokeLinecap="round"
						strokeLinejoin="round"
						opacity="0.065"
					>
						{/* Open book outline (mid-left) */}
						<g transform="translate(62 214) rotate(8)">
							<path d="M17 7 C13 4.5 7.5 4.5 3 6.5 V25 C7.5 23 13 23 17 25.5" />
							<path d="M17 7 C21 4.5 26.5 4.5 31 6.5 V25 C26.5 23 21 23 17 25.5" />
							<path d="M17 7 V25.5" strokeWidth="1.2" />
						</g>

						{/* Minimalist studio microphone (lower-right) */}
						<g transform="translate(486 330) rotate(11)">
							<rect x="11" y="3" width="10" height="16" rx="5" />
							<path d="M7 14 A9 9 0 0 0 25 14" />
							<path d="M16 23 V29" />
							<path d="M11 29 H21" />
						</g>

						{/* Delicate typographic "Aa" mark (inner-left) */}
						<g transform="translate(158 182) rotate(-7)">
							<path d="M3 20 L9 4 L15 20" />
							<path d="M5.2 14.5 H12.8" strokeWidth="1.2" />
							<circle cx="22.5" cy="15.5" r="4.2" />
							<path d="M26.7 11.3 V19.7" />
						</g>

						{/* Minimalist double quotation curves (inner-right) */}
						<g transform="translate(454 176) rotate(8)">
							<path d="M9 12 C9 7.5 11.5 5 15 4" />
							<circle cx="9.5" cy="14" r="3" />
							<path d="M21 12 C21 7.5 23.5 5 27 4" />
							<circle cx="21.5" cy="14" r="3" />
						</g>
					</motion.g>

					{/* Drift layer C: stars, subtle wave squiggles, micro rings & plus marks */}
					<motion.g
						animate={reduceMotion ? undefined : { y: [-2.5, 2.5, -2.5] }}
						transition={{
							duration: 7.4,
							repeat: Number.POSITIVE_INFINITY,
							ease: "easeInOut",
						}}
						stroke="currentColor"
						strokeWidth="1.3"
						strokeLinecap="round"
						strokeLinejoin="round"
						opacity="0.06"
					>
						{/* 4-point star outline (bottom-left) */}
						<path
							transform="translate(200 374) rotate(6)"
							d="M10 1 C10.8 6.4 13.6 9.2 19 10 C13.6 10.8 10.8 13.6 10 19 C9.2 13.6 6.4 10.8 1 10 C6.4 9.2 9.2 6.4 10 1 Z"
						/>

						{/* Compass star (bottom-right) */}
						<g transform="translate(414 374) rotate(-8)">
							<path d="M9 1 V17" />
							<path d="M1 9 H17" />
							<circle cx="9" cy="9" r="3.2" fill="white" />
						</g>

						{/* Tiny 4-point sparkle (top-center-right) */}
						<path
							transform="translate(432 76)"
							d="M7 1 C7.5 4.8 9.2 6.5 13 7 C9.2 7.5 7.5 9.2 7 13 C6.5 9.2 4.8 7.5 1 7 C4.8 6.5 6.5 4.8 7 1 Z"
						/>

						{/* Delicate intonation squiggles */}
						<path d="M174 282 Q181 275 188 282 T202 282" strokeWidth="1.25" />
						<path d="M446 276 Q453 269 460 276 T474 276" strokeWidth="1.25" />

						{/* Quiet geometric anchors: micro rings & hairline pluses */}
						<circle cx="210" cy="84" r="3.5" />
						<circle cx="116" cy="292" r="4" />
						<circle cx="518" cy="182" r="3.5" />
						<circle cx="468" cy="396" r="3" />

						<path d="M168 136 V144 M164 140 H172" strokeWidth="1.2" />
						<path d="M484 148 V156 M480 152 H488" strokeWidth="1.2" />
						<path d="M162 394 V400 M159 397 H165" strokeWidth="1.2" />
						<path d="M542 296 V304 M538 300 H546" strokeWidth="1.2" />
					</motion.g>
				</svg>
			</div>
		</div>
	);
}
