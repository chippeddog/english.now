import { useId } from "react";
import { cn } from "@/lib/utils";

const STAR_PATH =
	"M0,-1 L0.2245,-0.309 L0.9511,-0.309 L0.3633,0.118 L0.5878,0.809 L0,0.382 L-0.5878,0.809 L-0.3633,0.118 L-0.9511,-0.309 L-0.2245,-0.309 Z";

const CHAKRA_ANGLES = [0, 30, 60, 90, 120, 150] as const;

function FlagArtwork({ code }: { code: string }) {
	switch (code) {
		case "uk":
			return (
				<>
					<rect width="512" height="256" fill="#2374E1" />
					<rect y="256" width="512" height="256" fill="#FFD500" />
				</>
			);
		case "en":
			return (
				<>
					<rect width="512" height="512" fill="#0052B4" />
					<path
						d="M0 0L512 512M512 0L0 512"
						stroke="#FFFFFF"
						strokeWidth="92"
					/>
					<path
						d="M0 0L512 512M512 0L0 512"
						stroke="#D80027"
						strokeWidth="40"
					/>
					<path d="M256 0V512M0 256H512" stroke="#FFFFFF" strokeWidth="128" />
					<path d="M256 0V512M0 256H512" stroke="#D80027" strokeWidth="76" />
				</>
			);
		case "de":
			return (
				<>
					<rect width="512" height="170.7" fill="#1C1C1C" />
					<rect y="170.7" width="512" height="170.7" fill="#D80027" />
					<rect y="341.3" width="512" height="170.7" fill="#FFDA44" />
				</>
			);
		case "fr":
			return (
				<>
					<rect width="170.7" height="512" fill="#0052B4" />
					<rect x="170.7" width="170.7" height="512" fill="#FFFFFF" />
					<rect x="341.3" width="170.7" height="512" fill="#D80027" />
				</>
			);
		case "es":
			return (
				<>
					<rect width="512" height="512" fill="#FFDA44" />
					<rect width="512" height="128" fill="#D80027" />
					<rect y="384" width="512" height="128" fill="#D80027" />
				</>
			);
		case "it":
			return (
				<>
					<rect width="170.7" height="512" fill="#279B48" />
					<rect x="170.7" width="170.7" height="512" fill="#FFFFFF" />
					<rect x="341.3" width="170.7" height="512" fill="#D80027" />
				</>
			);
		case "pl":
			return (
				<>
					<rect width="512" height="256" fill="#FFFFFF" />
					<rect y="256" width="512" height="256" fill="#D80027" />
				</>
			);
		case "pt":
			return (
				<>
					<rect width="512" height="512" fill="#D80027" />
					<rect width="204" height="512" fill="#278B3F" />
					<circle cx="204" cy="256" r="80" fill="#FFDA44" />
					<path
						d="M164 216H244V262C244 287 226 306 204 314C182 306 164 287 164 262V216Z"
						fill="#D80027"
					/>
					<path
						d="M180 232H228V260C228 276 218 289 204 295C190 289 180 276 180 260V232Z"
						fill="#FFFFFF"
					/>
					<circle cx="204" cy="260" r="8" fill="#0052B4" />
					<circle cx="204" cy="242" r="5" fill="#0052B4" />
					<circle cx="204" cy="278" r="5" fill="#0052B4" />
					<circle cx="190" cy="260" r="5" fill="#0052B4" />
					<circle cx="218" cy="260" r="5" fill="#0052B4" />
				</>
			);
		case "ja":
			return (
				<>
					<rect width="512" height="512" fill="#FFFFFF" />
					<circle cx="256" cy="256" r="112" fill="#D80027" />
				</>
			);
		case "ko":
			return (
				<>
					<rect width="512" height="512" fill="#FFFFFF" />
					{/* Taegeuk */}
					<g transform="rotate(-33 256 256)">
						<path
							d="M156 256A100 100 0 0 1 356 256A50 50 0 0 1 256 256A50 50 0 0 0 156 256Z"
							fill="#D80027"
						/>
						<path
							d="M356 256A100 100 0 0 1 156 256A50 50 0 0 1 256 256A50 50 0 0 0 356 256Z"
							fill="#0052B4"
						/>
					</g>
					{/* Top-left trigram (Geon: 3 solid) */}
					<g transform="translate(128 136) rotate(-45)" fill="#1C1C1C">
						<rect x="-42" y="-26" width="84" height="12" rx="2" />
						<rect x="-42" y="-6" width="84" height="12" rx="2" />
						<rect x="-42" y="14" width="84" height="12" rx="2" />
					</g>
					{/* Top-right trigram (Gam: broken, solid, broken) */}
					<g transform="translate(384 136) rotate(45)" fill="#1C1C1C">
						<rect x="-42" y="-26" width="36" height="12" rx="2" />
						<rect x="6" y="-26" width="36" height="12" rx="2" />
						<rect x="-42" y="-6" width="84" height="12" rx="2" />
						<rect x="-42" y="14" width="36" height="12" rx="2" />
						<rect x="6" y="14" width="36" height="12" rx="2" />
					</g>
					{/* Bottom-left trigram (Ri: solid, broken, solid) */}
					<g transform="translate(128 376) rotate(45)" fill="#1C1C1C">
						<rect x="-42" y="-26" width="84" height="12" rx="2" />
						<rect x="-42" y="-6" width="36" height="12" rx="2" />
						<rect x="6" y="-6" width="36" height="12" rx="2" />
						<rect x="-42" y="14" width="84" height="12" rx="2" />
					</g>
					{/* Bottom-right trigram (Gon: 3 broken) */}
					<g transform="translate(384 376) rotate(-45)" fill="#1C1C1C">
						<rect x="-42" y="-26" width="36" height="12" rx="2" />
						<rect x="6" y="-26" width="36" height="12" rx="2" />
						<rect x="-42" y="-6" width="36" height="12" rx="2" />
						<rect x="6" y="-6" width="36" height="12" rx="2" />
						<rect x="-42" y="14" width="36" height="12" rx="2" />
						<rect x="6" y="14" width="36" height="12" rx="2" />
					</g>
				</>
			);
		case "zh":
			return (
				<>
					<rect width="512" height="512" fill="#D80027" />
					<path
						d={STAR_PATH}
						transform="translate(154 188) scale(64)"
						fill="#FFDA44"
					/>
					<path
						d={STAR_PATH}
						transform="translate(248 112) rotate(24) scale(21)"
						fill="#FFDA44"
					/>
					<path
						d={STAR_PATH}
						transform="translate(284 162) rotate(45) scale(21)"
						fill="#FFDA44"
					/>
					<path
						d={STAR_PATH}
						transform="translate(284 226) rotate(70) scale(21)"
						fill="#FFDA44"
					/>
					<path
						d={STAR_PATH}
						transform="translate(248 274) rotate(20) scale(21)"
						fill="#FFDA44"
					/>
				</>
			);
		case "ar":
			return (
				<>
					<rect width="512" height="170.7" fill="#2D9E49" />
					<rect y="170.7" width="512" height="170.7" fill="#FFFFFF" />
					<rect y="341.3" width="512" height="170.7" fill="#1E1E1E" />
					<rect width="152" height="512" fill="#D80027" />
				</>
			);
		case "hi":
			return (
				<>
					<rect width="512" height="170.7" fill="#FF9811" />
					<rect y="170.7" width="512" height="170.7" fill="#FFFFFF" />
					<rect y="341.3" width="512" height="170.7" fill="#138808" />
					<circle
						cx="256"
						cy="256"
						r="62"
						fill="none"
						stroke="#0052B4"
						strokeWidth="12"
					/>
					<circle cx="256" cy="256" r="14" fill="#0052B4" />
					{CHAKRA_ANGLES.map((angle) => (
						<line
							key={angle}
							x1="256"
							y1="198"
							x2="256"
							y2="314"
							stroke="#0052B4"
							strokeWidth="7"
							transform={`rotate(${angle} 256 256)`}
						/>
					))}
				</>
			);
		case "tr":
			return (
				<>
					<rect width="512" height="512" fill="#D80027" />
					<circle cx="222" cy="256" r="108" fill="#FFFFFF" />
					<circle cx="252" cy="256" r="86" fill="#D80027" />
					<path
						d={STAR_PATH}
						transform="translate(332 256) rotate(-18) scale(52)"
						fill="#FFFFFF"
					/>
				</>
			);
		default:
			return <rect width="512" height="512" fill="#E5E7EB" />;
	}
}

export function LanguageFlag({
	code,
	className,
}: {
	code: string;
	className?: string;
}) {
	const clipId = `flag-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

	return (
		<svg
			viewBox="0 0 512 512"
			aria-hidden="true"
			className={cn(
				"shrink-0 rounded-full ring-1 ring-black/[0.08]",
				className ?? "size-8",
			)}
		>
			<defs>
				<clipPath id={clipId}>
					<circle cx="256" cy="256" r="256" />
				</clipPath>
			</defs>
			<g clipPath={`url(#${clipId})`}>
				<FlagArtwork code={code} />
			</g>
		</svg>
	);
}
