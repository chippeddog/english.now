import {
	Circle,
	Defs,
	Ellipse,
	G,
	LinearGradient,
	Path,
	RadialGradient,
	Stop,
	Svg,
} from "react-native-svg";

type LogoProps = {
	variant?: "bg" | "none";
	size?: number;
	className?: string;
};

const PLAIN_WIDTH = 50;
const PLAIN_HEIGHT = 59;

function DarkStrokeGradient({
	id,
	gradientTransform,
}: {
	id: string;
	gradientTransform: string;
}) {
	return (
		<RadialGradient
			id={id}
			cx="0"
			cy="0"
			r="1"
			gradientUnits="userSpaceOnUse"
			gradientTransform={gradientTransform}
		>
			<Stop stopColor="#201F3D" />
			<Stop offset="0.6562" stopColor="#201F3D" />
			<Stop offset="1" stopColor="#201F3D" stopOpacity={0} />
		</RadialGradient>
	);
}

function PlainLogo({ size, className }: { size: number; className?: string }) {
	return (
		<Svg
			width={size}
			height={(size * PLAIN_HEIGHT) / PLAIN_WIDTH}
			viewBox="0 0 50 59"
			fill="none"
			accessible={false}
			className={className}
		>
			<Defs>
				<RadialGradient
					id="paint0_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(24.3222 54.2395) rotate(90) scale(3.83549 22.373)"
				>
					<Stop stopColor="#041A52" />
					<Stop offset="0.526" stopColor="#054191" stopOpacity={0.74} />
					<Stop offset="1" stopColor="#1B8AF7" stopOpacity={0} />
				</RadialGradient>
				<RadialGradient
					id="paint1_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(29.723 20.0756) rotate(107.5) scale(36.564 30.0276)"
				>
					<Stop stopColor="#424262" />
					<Stop offset="0.362" stopColor="#1E1C3A" />
					<Stop offset="0.6904" stopColor="#181633" />
					<Stop offset="0.8883" stopColor="#20264F" />
					<Stop offset="1" stopColor="#3479D7" />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint2_radial_1967_278"
					gradientTransform="translate(35.5412 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<LinearGradient
					id="paint3_linear_1967_278"
					x1="48.6413"
					y1="17.8028"
					x2="44.6594"
					y2="19.521"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.6} />
					<Stop offset="0.4427" stopColor="#4193FF" stopOpacity={0.55} />
					<Stop offset="1" stopColor="#2458D3" stopOpacity={0} />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint4_radial_1967_278"
					gradientTransform="translate(35.5411 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<LinearGradient
					id="paint5_linear_1967_278"
					x1="28.277"
					y1="0.457226"
					x2="24.1224"
					y2="1.43905"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.6} />
					<Stop offset="0.4427" stopColor="#418BFF" stopOpacity={0.55} />
					<Stop offset="1" stopColor="#2454D0" stopOpacity={0} />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint6_radial_1967_278"
					gradientTransform="translate(35.5407 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<LinearGradient
					id="paint7_linear_1967_278"
					x1="18.6045"
					y1="4.28454"
					x2="15.9136"
					y2="2.02997"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0} />
					<Stop offset="0.4844" stopColor="#96B0FF" stopOpacity={0.6} />
					<Stop offset="1" stopColor="#2873E7" stopOpacity={0} />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint8_radial_1967_278"
					gradientTransform="translate(35.5411 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<LinearGradient
					id="paint9_linear_1967_278"
					x1="8.46689"
					y1="15.6028"
					x2="6.33959"
					y2="16.6483"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0} />
					<Stop offset="0.4427" stopColor="#5485FF" stopOpacity={0.55} />
					<Stop offset="1" stopColor="#2657CE" stopOpacity={0} />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint10_radial_1967_278"
					gradientTransform="translate(35.5399 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<LinearGradient
					id="paint11_linear_1967_278"
					x1="3.7855"
					y1="20.112"
					x2="0.976376"
					y2="19.1119"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0} />
					<Stop offset="0.4427" stopColor="#73A0FF" stopOpacity={0.55} />
					<Stop offset="1" stopColor="#2763D5" stopOpacity={0} />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint12_radial_1967_278"
					gradientTransform="translate(35.5404 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<RadialGradient
					id="paint13_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(4.43925 35.403) rotate(78.55) scale(3.92368 1.50456)"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.35} />
					<Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint14_radial_1967_278"
					gradientTransform="translate(35.5396 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<RadialGradient
					id="paint15_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(29.4935 18.2941) rotate(163.599) scale(3.86269 1.11544)"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.25} />
					<Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint16_radial_1967_278"
					gradientTransform="translate(23.1165 37.2281) rotate(126.199) scale(5.11359 5.68176)"
				/>
				<RadialGradient
					id="paint17_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(26.9856 6.0209) rotate(123.7) scale(6.59188 1.96184)"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.4} />
					<Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint18_radial_1967_278"
					gradientTransform="translate(35.5402 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<RadialGradient
					id="paint19_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(39.167 12.5482) rotate(71.12) scale(6.9028 2.62184)"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.45} />
					<Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint20_radial_1967_278"
					gradientTransform="translate(35.5397 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<RadialGradient
					id="paint21_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(8.73156 19.2483) rotate(65.15) scale(3.83913 1.46001)"
				>
					<Stop stopColor="#FFFFFF" stopOpacity={0.5} />
					<Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint22_radial_1967_278"
					gradientTransform="translate(35.5409 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<RadialGradient
					id="paint23_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(14.8577 37.3394) rotate(90) scale(5.11369 5.68188)"
				>
					<Stop stopColor="#201F3D" />
					<Stop offset="0.6562" stopColor="#201F3D" />
					<Stop offset="1" stopColor="#201F3D" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint24_radial_1967_278"
					gradientTransform="translate(35.5397 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<RadialGradient
					id="paint25_radial_1967_278"
					cx="0"
					cy="0"
					r="1"
					gradientUnits="userSpaceOnUse"
					gradientTransform="translate(35.5393 37.3394) rotate(90) scale(5.11369 5.68188)"
				>
					<Stop stopColor="#201F3D" />
					<Stop offset="0.6562" stopColor="#201F3D" />
					<Stop offset="1" stopColor="#201F3D" stopOpacity={0} />
				</RadialGradient>
				<DarkStrokeGradient
					id="paint26_radial_1967_278"
					gradientTransform="translate(35.5393 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<LinearGradient
					id="paint27_linear_1967_278"
					x1="14.7116"
					y1="33.5484"
					x2="11.8297"
					y2="41.1031"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#D8E5FA" />
					<Stop offset="0.24" stopColor="#FFFFFF" />
					<Stop offset="0.52" stopColor="#FCFEFF" />
					<Stop offset="0.8" stopColor="#E3EDFC" />
					<Stop offset="1" stopColor="#B5CAEB" />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint28_radial_1967_278"
					gradientTransform="translate(35.539 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<LinearGradient
					id="paint29_linear_1967_278"
					x1="35.9848"
					y1="33.5484"
					x2="38.8667"
					y2="41.1031"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#D8E5FA" />
					<Stop offset="0.24" stopColor="#FFFFFF" />
					<Stop offset="0.52" stopColor="#FCFEFF" />
					<Stop offset="0.8" stopColor="#E3EDFC" />
					<Stop offset="1" stopColor="#B5CAEB" />
				</LinearGradient>
				<DarkStrokeGradient
					id="paint30_radial_1967_278"
					gradientTransform="translate(35.5393 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<DarkStrokeGradient
					id="paint31_radial_1967_278"
					gradientTransform="translate(35.5393 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<DarkStrokeGradient
					id="paint32_radial_1967_278"
					gradientTransform="translate(35.5405 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<DarkStrokeGradient
					id="paint33_radial_1967_278"
					gradientTransform="translate(35.5401 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
				<DarkStrokeGradient
					id="paint34_radial_1967_278"
					gradientTransform="translate(35.5404 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<DarkStrokeGradient
					id="paint35_radial_1967_278"
					gradientTransform="translate(35.54 37.3394) rotate(90) scale(5.11369 5.68188)"
				/>
				<DarkStrokeGradient
					id="paint36_radial_1967_278"
					gradientTransform="translate(35.5406 37.3394) rotate(90) scale(5.11369 5.68187)"
				/>
			</Defs>
			<Path
				d="M24.3222 58.075C36.6784 58.075 46.6951 56.3578 46.6951 54.2395C46.6951 52.1213 36.6784 50.4041 24.3222 50.4041C11.9659 50.4041 1.94922 52.1213 1.94922 54.2395C1.94922 56.3578 11.9659 58.075 24.3222 58.075Z"
				fill="url(#paint0_radial_1967_278)"
			/>
			<Path
				d="M24.5593 55.7487C7.50458 55.7487 0.486328 44.0304 0.486328 33.9576C0.486328 24.5029 4.82273 17.1483 6.07729 15.9028C6.43184 15.5483 6.78639 15.5392 7.21367 15.8028C8.21368 16.4483 9.74096 18.2574 10.5137 19.3574C12.6046 10.9846 20.3411 4.83001 23.6775 1.05724C24.2593 0.420872 24.732 0.31178 25.3502 0.802694C27.7502 2.87544 30.1866 6.10275 31.1321 9.15732C31.7139 11.1028 31.9048 13.4937 31.9139 14.8483C33.6685 11.9392 36.6321 9.15732 37.9958 8.46641C38.4867 8.22095 38.8503 8.28459 39.2413 8.64823C42.7049 12.2937 48.6686 22.712 48.6686 33.3303C48.6686 44.8304 41.3231 55.7487 24.5593 55.7487Z"
				fill="url(#paint1_radial_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint2_radial_1967_278)"
			/>
			<Path
				d="M38.5957 8.3573C38.8775 8.2573 39.1775 8.40275 39.4048 8.63003C43.5776 13.0392 48.6413 23.4029 48.6413 33.0666L47.5685 33.3303C47.5685 22.812 41.9412 12.4028 38.5957 8.3573Z"
				fill="url(#paint3_linear_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint4_radial_1967_278)"
			/>
			<Path
				d="M24.377 0.49359C24.677 0.384498 25.0406 0.520864 25.3224 0.748139C28.277 3.28453 30.4225 6.4482 31.1952 9.28459L30.5043 9.73914C29.3315 6.20274 26.4861 2.59361 24.377 0.49359Z"
				fill="url(#paint5_linear_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint6_radial_1967_278)"
			/>
			<Path
				d="M24.0409 0.657227L24.5137 0.957229C20.6591 6.20274 12.8317 12.0392 10.9135 19.712L10.459 19.2847C12.159 11.2392 20.2318 4.87545 24.0409 0.657227Z"
				fill="url(#paint7_linear_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint8_radial_1967_278)"
			/>
			<Path
				d="M6.49414 15.6483C6.76687 15.5392 7.11233 15.6574 7.39415 15.8483C8.63053 16.7756 9.94872 18.3847 10.6396 19.4756L10.4033 21.1665C9.32144 19.112 7.75779 17.0119 6.49414 15.6483Z"
				fill="url(#paint9_linear_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint10_radial_1967_278)"
			/>
			<Path
				d="M6.18552 15.8665L6.6037 16.1119C3.90368 20.6938 1.23092 27.1848 1.23092 33.9575H0.458189C0.330915 25.7484 4.14004 18.1665 6.18552 15.8665Z"
				fill="url(#paint11_linear_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint12_radial_1967_278)"
			/>
			<Path
				opacity={0.7}
				d="M4.43925 39.4512C5.20392 39.4512 5.82381 37.6388 5.82381 35.403C5.82381 33.1673 5.20392 31.3548 4.43925 31.3548C3.67457 31.3548 3.05469 33.1673 3.05469 35.403C3.05469 37.6388 3.67457 39.4512 4.43925 39.4512Z"
				fill="url(#paint13_radial_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint14_radial_1967_278)"
			/>
			<Path
				opacity={0.5}
				d="M27.173 21.4648C27.6656 21.8253 29.1039 20.6981 30.3855 18.947C31.6671 17.1959 32.3066 15.4841 31.8139 15.1235C31.3213 14.7629 29.883 15.8902 28.6014 17.6413C27.3198 19.3923 26.6803 21.1042 27.173 21.4648Z"
				fill="url(#paint15_radial_1967_278)"
				strokeWidth={0.909082}
				stroke="url(#paint16_radial_1967_278)"
			/>
			<Path
				opacity={0.6}
				d="M24.7492 1.4754C27.4129 3.78452 29.3947 6.93 30.2401 9.93912L27.431 12.1028C25.3856 8.79366 24.5855 4.88453 24.7492 1.4754Z"
				fill="url(#paint17_radial_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint18_radial_1967_278)"
			/>
			<Path
				opacity={0.6}
				d="M38.4488 8.83911C42.5216 13.4028 45.0671 19.9847 45.6216 25.6484L38.8125 24.8665C36.667 19.4392 37.1852 13.6846 38.4488 8.83911Z"
				fill="url(#paint19_radial_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint20_radial_1967_278)"
			/>
			<Path
				opacity={0.6}
				d="M6.64062 16.1301C8.15882 17.3392 9.8952 19.2302 10.7952 20.9393L9.55884 23.5575C7.85882 21.2665 6.83154 18.4665 6.64062 16.1301Z"
				fill="url(#paint21_radial_1967_278)"
				strokeWidth={0.9091}
				stroke="url(#paint22_radial_1967_278)"
			/>
			<Path
				d="M14.8577 43.0213C17.9957 43.0213 20.5395 40.4774 20.5395 37.3394C20.5395 34.2014 17.9957 31.6575 14.8577 31.6575C11.7196 31.6575 9.17578 34.2014 9.17578 37.3394C9.17578 40.4774 11.7196 43.0213 14.8577 43.0213Z"
				fill="url(#paint23_radial_1967_278)"
				fillOpacity={0.5}
				strokeWidth={0.9091}
				stroke="url(#paint24_radial_1967_278)"
			/>
			<Path
				d="M35.5393 43.0213C38.6773 43.0213 41.2212 40.4774 41.2212 37.3394C41.2212 34.2014 38.6773 31.6575 35.5393 31.6575C32.4013 31.6575 29.8574 34.2014 29.8574 37.3394C29.8574 40.4774 32.4013 43.0213 35.5393 43.0213Z"
				fill="url(#paint25_radial_1967_278)"
				fillOpacity={0.5}
				strokeWidth={0.9091}
				stroke="url(#paint26_radial_1967_278)"
			/>
			<Path
				d="M19.8571 38.4212L10.3661 32.4666C10.0024 32.2575 9.71151 32.3848 9.61151 32.7484C9.45696 33.3212 9.42969 34.0121 9.42969 34.7485C9.42969 39.1667 12.6752 41.8031 15.5388 41.8031C17.8116 41.8031 19.548 40.2394 20.0025 39.0212C20.1025 38.7849 20.0298 38.5485 19.8571 38.4212Z"
				fill="url(#paint27_linear_1967_278)"
				strokeWidth={0.227275}
				stroke="url(#paint28_radial_1967_278)"
			/>
			<Path
				d="M30.6029 38.4212L40.1849 32.4393C40.5394 32.2211 40.8394 32.3302 40.9303 32.703C41.0758 33.2939 41.1121 33.9575 41.1121 34.6666C41.1121 39.1576 37.8212 41.8031 35.0121 41.8031C32.6939 41.8031 30.9393 40.194 30.4575 39.0212C30.3575 38.7758 30.4302 38.5394 30.6029 38.4212Z"
				fill="url(#paint29_linear_1967_278)"
				strokeWidth={0.227275}
				stroke="url(#paint30_radial_1967_278)"
			/>
			<Path
				opacity={0.85}
				d="M10.7754 33.2303L19.1755 38.5031"
				strokeWidth={0.290912}
				strokeLinecap="round"
				stroke="url(#paint31_radial_1967_278)"
			/>
			<Path
				opacity={0.85}
				d="M39.9314 33.1848L31.3223 38.5212"
				strokeWidth={0.290912}
				strokeLinecap="round"
				stroke="url(#paint32_radial_1967_278)"
			/>
			<Path
				opacity={0.8}
				d="M10.0035 33.2939C9.63982 36.0212 10.8126 38.703 12.7126 40.1394"
				strokeWidth={0.381822}
				strokeLinecap="round"
				stroke="url(#paint33_radial_1967_278)"
			/>
			<Path
				opacity={0.8}
				d="M40.5313 33.2939C40.8677 36.0212 39.6949 38.703 37.7949 40.1394"
				strokeWidth={0.381822}
				strokeLinecap="round"
				stroke="url(#paint34_radial_1967_278)"
			/>
			<Path
				opacity={0.38}
				d="M12.0488 40.0394C14.2761 41.694 17.2671 41.5758 18.9398 39.4758"
				strokeWidth={0.409095}
				strokeLinecap="round"
				stroke="url(#paint35_radial_1967_278)"
			/>
			<Path
				opacity={0.38}
				d="M38.5043 40.0394C36.277 41.694 33.286 41.5758 31.6133 39.4758"
				strokeWidth={0.409095}
				strokeLinecap="round"
				stroke="url(#paint36_radial_1967_278)"
			/>
		</Svg>
	);
}

export function Logo({ variant = "bg", size = 80, className }: LogoProps) {
	if (variant === "none") {
		return <PlainLogo className={className} size={size} />;
	}

	const withBackground = variant === "bg";

	return (
		<Svg
			width={size}
			height={size}
			viewBox="0 0 80 80"
			fill="none"
			accessible={false}
			className={className}
		>
			<Defs>
				<LinearGradient
					id="paint0_linear_4032_8319"
					x1="44"
					x2="44"
					y2="88"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#28A4FE" offset="0" />
					<Stop stopColor="#1D92FB" offset="1" />
				</LinearGradient>
				<RadialGradient
					id="paint1_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(44 69.19) rotate(90) scale(4.219 24.61)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#041A52" offset="0" />
					<Stop stopColor="#054191" stopOpacity={0.74} offset="0.526" />
					<Stop stopColor="#1B8AF7" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint2_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(49.94 31.61) rotate(107.5) scale(40.22 33.03)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#424262" offset="0" />
					<Stop stopColor="#1E1C3A" offset="0.362" />
					<Stop stopColor="#181633" offset="0.6904" />
					<Stop stopColor="#20264F" offset="0.8883" />
					<Stop stopColor="#3479D7" offset="1" />
				</RadialGradient>
				<LinearGradient
					id="paint3_linear_4032_8319"
					x1="70.75"
					x2="66.37"
					y1="29.11"
					y2="31"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.6} offset="0" />
					<Stop stopColor="#4193FF" stopOpacity={0.55} offset="0.4427" />
					<Stop stopColor="#2458D3" stopOpacity={0} offset="1" />
				</LinearGradient>
				<LinearGradient
					id="paint4_linear_4032_8319"
					x1="48.35"
					x2="43.78"
					y1="10.03"
					y2="11.11"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.6} offset="0" />
					<Stop stopColor="#418BFF" stopOpacity={0.55} offset="0.4427" />
					<Stop stopColor="#2454D0" stopOpacity={0} offset="1" />
				</LinearGradient>
				<LinearGradient
					id="paint5_linear_4032_8319"
					x1="37.71"
					x2="34.75"
					y1="14.24"
					y2="11.76"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0} offset="0" />
					<Stop stopColor="#96B0FF" stopOpacity={0.6} offset="0.4844" />
					<Stop stopColor="#2873E7" stopOpacity={0} offset="1" />
				</LinearGradient>
				<LinearGradient
					id="paint6_linear_4032_8319"
					x1="26.56"
					x2="24.22"
					y1="26.69"
					y2="27.84"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0} offset="0" />
					<Stop stopColor="#5485FF" stopOpacity={0.55} offset="0.4427" />
					<Stop stopColor="#2657CE" stopOpacity={0} offset="1" />
				</LinearGradient>
				<LinearGradient
					id="paint7_linear_4032_8319"
					x1="21.41"
					x2="18.32"
					y1="31.65"
					y2="30.55"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0} offset="0" />
					<Stop stopColor="#73A0FF" stopOpacity={0.55} offset="0.4427" />
					<Stop stopColor="#2763D5" stopOpacity={0} offset="1" />
				</LinearGradient>
				<RadialGradient
					id="paint8_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(22.13 48.47) rotate(78.55) scale(4.316 1.655)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.35} offset="0" />
					<Stop stopColor="#fff" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint9_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(49.7 29.65) rotate(127.4) scale(4.249 1.227)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.25} offset="0" />
					<Stop stopColor="#fff" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint10_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(46.93 16.15) rotate(123.7) scale(7.251 2.158)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.4} offset="0" />
					<Stop stopColor="#fff" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint11_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(60.33 23.33) rotate(71.12) scale(7.593 2.884)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.45} offset="0" />
					<Stop stopColor="#fff" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint12_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(26.85 30.7) rotate(65.15) scale(4.223 1.606)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#fff" stopOpacity={0.5} offset="0" />
					<Stop stopColor="#fff" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint13_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(33.59 50.6) rotate(90) scale(5.625 6.25)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#201F3D" offset="0" />
					<Stop stopColor="#201F3D" offset="0.6562" />
					<Stop stopColor="#201F3D" stopOpacity={0} offset="1" />
				</RadialGradient>
				<RadialGradient
					id="paint14_radial_4032_8319"
					cx="0"
					cy="0"
					r="1"
					gradientTransform="translate(56.34 50.6) rotate(90) scale(5.625 6.25)"
					gradientUnits="userSpaceOnUse"
				>
					<Stop stopColor="#201F3D" offset="0" />
					<Stop stopColor="#201F3D" offset="0.6562" />
					<Stop stopColor="#201F3D" stopOpacity={0} offset="1" />
				</RadialGradient>
				<LinearGradient
					id="pearl-left-eye"
					x1="33.43"
					y1="46.43"
					x2="30.26"
					y2="54.74"
					gradientUnits="userSpaceOnUse"
				>
					<Stop offset="0%" stopColor="#D8E5FA" />
					<Stop offset="24%" stopColor="#FFFFFF" />
					<Stop offset="52%" stopColor="#FCFEFF" />
					<Stop offset="80%" stopColor="#E3EDFC" />
					<Stop offset="100%" stopColor="#B5CAEB" />
				</LinearGradient>
				<LinearGradient
					id="pearl-right-eye"
					x1="56.83"
					y1="46.43"
					x2="60"
					y2="54.74"
					gradientUnits="userSpaceOnUse"
				>
					<Stop offset="0%" stopColor="#D8E5FA" />
					<Stop offset="24%" stopColor="#FFFFFF" />
					<Stop offset="52%" stopColor="#FCFEFF" />
					<Stop offset="80%" stopColor="#E3EDFC" />
					<Stop offset="100%" stopColor="#B5CAEB" />
				</LinearGradient>
			</Defs>
			{withBackground ? (
				<Path
					transform="scale(.9091)"
					d="M 20 0 L 68 0 C 79.0457 0 88 8.9543 88 20 L 88 68 C 88 79.0457 79.0457 88 68 88 L 20 88 C 8.9543 88 0 79.0457 0 68 L 0 20 C 0 8.9543 8.9543 0 20 0 Z"
					fill="url(#paint0_linear_4032_8319)"
				/>
			) : null}
			<Ellipse
				transform="scale(.9091)"
				cx="44"
				cy="69.19"
				rx="24.61"
				ry="4.219"
				fill="url(#paint1_radial_4032_8319)"
			/>
			<G
				transform={
					withBackground
						? "matrix(1.3757278442382812 0 0 1.3757278442382812 -15.061774553571425 -4.200535365513392)"
						: undefined
				}
			>
				<Path
					transform="scale(.9091)"
					d="m44.26 70.85c-18.76 0-26.48-12.89-26.48-23.97 0-10.4 4.77-18.49 6.15-19.86 0.39-0.39 0.78-0.4 1.25-0.11 1.1 0.71 2.78 2.7 3.63 3.91 2.3-9.21 10.81-15.98 14.48-20.13 0.64-0.7 1.16-0.82 1.84-0.28 2.64 2.28 5.32 5.83 6.36 9.19 0.64 2.14 0.85 4.77 0.86 6.26 1.93-3.2 5.19-6.26 6.69-7.02 0.54-0.27 0.94-0.2 1.37 0.2 3.81 4.01 10.37 15.47 10.37 27.15 0 12.65-8.08 24.66-26.52 24.66z"
					fill="url(#paint2_radial_4032_8319)"
				/>
				<Path
					transform="scale(.9091)"
					d="m59.7 18.72c0.31-0.11 0.64 0.05 0.89 0.3 4.59 4.85 10.16 16.25 10.16 26.88l-1.18 0.29c0-11.57-6.19-23.02-9.87-27.47z"
					fill="url(#paint3_linear_4032_8319)"
				/>
				<Path
					transform="scale(.9091)"
					d="m44.06 10.07c0.33-0.12 0.73 0.03 1.04 0.28 3.25 2.79 5.61 6.27 6.46 9.39l-0.76 0.5c-1.29-3.89-4.42-7.86-6.74-10.17z"
					fill="url(#paint4_linear_4032_8319)"
				/>
				<Path
					transform="scale(.9091)"
					d="m43.69 10.25 0.52 0.33c-4.24 5.77-12.85 12.19-14.96 20.63l-0.5-0.47c1.87-8.85 10.75-15.85 14.94-20.49z"
					fill="url(#paint5_linear_4032_8319)"
				/>
				<Path
					transform="scale(.9091)"
					d="m24.39 26.74c0.3-0.12 0.68 0.01 0.99 0.22 1.36 1.02 2.81 2.79 3.57 3.99l-0.26 1.86c-1.19-2.26-2.91-4.57-4.3-6.07z"
					fill="url(#paint6_linear_4032_8319)"
				/>
				<Path
					transform="scale(.9091)"
					d="m24.05 26.98 0.46 0.27c-2.97 5.04-5.91 12.18-5.91 19.63h-0.85c-0.14-9.03 4.05-17.37 6.3-19.9z"
					fill="url(#paint7_linear_4032_8319)"
				/>
				<Ellipse
					transform="scale(.9091)"
					cx="22.13"
					cy="48.47"
					rx="1.523"
					ry="4.453"
					fill="url(#paint8_radial_4032_8319)"
					opacity={0.7}
				/>
				<Ellipse
					transform="matrix(.7336 .5369 -.5369 .7336 24.63 -21.48)"
					cx="49.7"
					cy="29.65"
					rx="1.216"
					ry="4.322"
					fill="url(#paint9_radial_4032_8319)"
					opacity={0.5}
				/>
				<Path
					transform="scale(.9091)"
					d="m44.47 11.15c2.93 2.54 5.11 6 6.04 9.31l-3.09 2.38c-2.25-3.64-3.13-7.94-2.95-11.69z"
					fill="url(#paint10_radial_4032_8319)"
					opacity={0.6}
				/>
				<Path
					transform="scale(.9091)"
					d="m59.54 19.25c4.48 5.02 7.28 12.26 7.89 18.49l-7.49-0.86c-2.36-5.97-1.79-12.3-0.4-17.63z"
					fill="url(#paint11_radial_4032_8319)"
					opacity={0.6}
				/>
				<Path
					transform="scale(.9091)"
					d="m24.55 27.27c1.67 1.33 3.58 3.41 4.57 5.29l-1.36 2.88c-1.87-2.52-3-5.6-3.21-8.17z"
					fill="url(#paint12_radial_4032_8319)"
					opacity={0.6}
				/>
				<G>
					<Circle
						transform="scale(.9091)"
						cx="33.59"
						cy="50.6"
						r="6.25"
						fill="url(#paint13_radial_4032_8319)"
						fillOpacity={0.5}
					/>
					<Circle
						transform="scale(.9091)"
						cx="56.34"
						cy="50.6"
						r="6.25"
						fill="url(#paint14_radial_4032_8319)"
						fillOpacity={0.5}
					/>
					<Path
						transform="scale(.9091)"
						d="m39.09 51.79-10.44-6.55c-0.4-0.23-0.72-0.09-0.83 0.31-0.17 0.63-0.2 1.39-0.2 2.2 0 4.86 3.57 7.76 6.72 7.76 2.5 0 4.41-1.72 4.91-3.06 0.11-0.26 0.03-0.52-0.16-0.66z"
						fill="url(#pearl-left-eye)"
						stroke="#2D2D4F"
						strokeWidth={0.25}
					/>
					<Path
						transform="scale(.9091)"
						d="m50.91 51.79 10.54-6.58c0.39-0.24 0.72-0.12 0.82 0.29 0.16 0.65 0.2 1.38 0.2 2.16 0 4.94-3.62 7.85-6.71 7.85-2.55 0-4.48-1.77-5.01-3.06-0.11-0.27-0.03-0.53 0.16-0.66z"
						fill="url(#pearl-right-eye)"
						stroke="#2D2D4F"
						strokeWidth={0.25}
					/>
					<G transform="scale(.9091)" fill="none" strokeLinecap="round">
						<Path
							d="M29.10 46.08 L38.34 51.88"
							stroke="#FFFFFF"
							strokeWidth={0.32}
							opacity={0.85}
						/>
						<Path
							d="M61.17 46.03 L51.70 51.90"
							stroke="#FFFFFF"
							strokeWidth={0.32}
							opacity={0.85}
						/>
						<Path
							d="M28.25 46.15 C27.85 49.15 29.14 52.10 31.23 53.68"
							stroke="#FFFFFF"
							strokeWidth={0.42}
							opacity={0.8}
						/>
						<Path
							d="M61.83 46.15 C62.20 49.15 60.91 52.10 58.82 53.68"
							stroke="#FFFFFF"
							strokeWidth={0.42}
							opacity={0.8}
						/>
						<Path
							d="M30.50 53.57 C32.95 55.39 36.24 55.26 38.08 52.95"
							stroke="#829CCA"
							strokeWidth={0.45}
							opacity={0.38}
						/>
						<Path
							d="M59.60 53.57 C57.15 55.39 53.86 55.26 52.02 52.95"
							stroke="#829CCA"
							strokeWidth={0.45}
							opacity={0.38}
						/>
					</G>
				</G>
			</G>
		</Svg>
	);
}
