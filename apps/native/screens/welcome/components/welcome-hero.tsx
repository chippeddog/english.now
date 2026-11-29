import { BlurView } from "expo-blur";
import type { ReactNode } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
	type CSSAnimationKeyframes,
	cubicBezier,
	useReducedMotion,
} from "react-native-reanimated";
import { useColorScheme } from "@/hooks/use-color-scheme";

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = cubicBezier(0.45, 0, 0.55, 1);

const DROP_IN: CSSAnimationKeyframes = {
	from: { opacity: 0, transform: [{ translateY: -40 }, { scale: 0.96 }] },
	to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

const BACKDROP_RISE: CSSAnimationKeyframes = {
	from: { opacity: 0, transform: [{ translateY: "35%" }] },
	to: { opacity: 1, transform: [{ translateY: 0 }] },
};

const BACKDROP_GRADIENT = {
	light: [
		"radial-gradient(ellipse at 50% 100%, rgba(47, 123, 246, 0.22) 0%, rgba(47, 123, 246, 0) 70%)",
		"linear-gradient(to top, #E4EEFF 0%, rgba(236, 243, 255, 0.96) 45%, rgba(241, 246, 253, 0.6) 72%, rgba(245, 247, 250, 0) 100%)",
	].join(", "),
	dark: [
		"radial-gradient(ellipse at 50% 100%, rgba(47, 123, 246, 0.28) 0%, rgba(47, 123, 246, 0) 70%)",
		"linear-gradient(to top, #15233F 0%, rgba(21, 35, 63, 0.9) 45%, rgba(18, 28, 48, 0.55) 72%, rgba(15, 21, 34, 0) 100%)",
	].join(", "),
};

export const WELCOME_TIMING = {
	bubbleStagger: 110,
	backdropDelay: 550,
	contentDelay: 1050,
	contentStagger: 100,
} as const;

const SLIDE_UP: CSSAnimationKeyframes = {
	from: { opacity: 0, transform: [{ translateY: 12 }] },
	to: { opacity: 1, transform: [{ translateY: 0 }] },
};

const FADE_IN: CSSAnimationKeyframes = {
	from: { opacity: 0 },
	to: { opacity: 1 },
};

const FLOAT: CSSAnimationKeyframes = {
	from: { transform: [{ translateY: 0 }] },
	to: { transform: [{ translateY: -6 }] },
};

type Bubble = {
	text: string;
	background: string;
	color: string;
	side: "left" | "right";
	rotate: string;
	blur: number;
};

const BUBBLES: Bubble[] = [
	{
		text: "Tell me about yourself.",
		background: "#2F7BF6",
		color: "#FFFFFF",
		side: "left",
		rotate: "-3deg",
		blur: 0,
	},
	{
		text: "How was your weekend?",
		background: "#2F7BF6",
		color: "#FFFFFF",
		side: "right",
		rotate: "2.5deg",
		blur: 0,
	},
	{
		text: "What do you do for work?",
		background: "#2F7BF6",
		color: "#FFFFFF",
		side: "left",
		rotate: "-1.5deg",
		blur: 0,
	},
	{
		text: "Could you say that again?",
		background: "#2F7BF6",
		color: "#FFFFFF",
		side: "right",
		rotate: "3deg",
		blur: 0,
	},
];

// Android has no cheap static blur, so depth there comes from opacity alone.
const supportsBlur = Platform.OS === "ios";

function ChatBubble({ bubble, index }: { bubble: Bubble; index: number }) {
	const reduceMotion = useReducedMotion();
	const isBlurred = bubble.blur > 0;
	const isLeft = bubble.side === "left";

	return (
		<Animated.View
			className={isLeft ? "self-start" : "self-end"}
			style={{
				animationName: reduceMotion ? FADE_IN : DROP_IN,
				animationDuration: 650,
				animationDelay: 100 + index * WELCOME_TIMING.bubbleStagger,
				animationTimingFunction: EASE_OUT,
				animationFillMode: "backwards",
			}}
		>
			<Animated.View
				style={
					reduceMotion
						? undefined
						: {
								animationName: FLOAT,
								animationDuration: 2600 + index * 400,
								animationDelay: 900 + index * 150,
								animationDirection: "alternate",
								animationIterationCount: "infinite",
								animationTimingFunction: EASE_IN_OUT,
							}
				}
			>
				<View
					className={`max-w-[290px] overflow-hidden rounded-[26px] px-5 py-3.5 ${isLeft ? "rounded-bl-lg" : "rounded-br-lg"}`}
					style={{
						backgroundColor: bubble.background,
						opacity: isBlurred && !supportsBlur ? 1 - bubble.blur / 50 : 1,
						transform: [{ rotate: bubble.rotate }],
						shadowColor: bubble.background,
						shadowOffset: { width: 0, height: 10 },
						shadowOpacity: isBlurred ? 0.12 : 0.28,
						shadowRadius: 18,
					}}
				>
					<Text
						className="font-medium text-[17px] leading-[22px]"
						style={{ color: bubble.color }}
					>
						{bubble.text}
					</Text>
					{isBlurred && supportsBlur ? (
						<BlurView
							intensity={bubble.blur}
							tint="light"
							style={StyleSheet.absoluteFill}
						/>
					) : null}
				</View>
			</Animated.View>
		</Animated.View>
	);
}

export function WelcomeHero() {
	return (
		<View
			className="w-full max-w-md gap-3 self-center px-2"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			{BUBBLES.map((bubble, index) => (
				<ChatBubble key={bubble.text} bubble={bubble} index={index} />
			))}
		</View>
	);
}

export function WelcomeBackdrop() {
	const reduceMotion = useReducedMotion();
	const { colorScheme } = useColorScheme();

	return (
		<Animated.View
			pointerEvents="none"
			className="absolute inset-x-0 top-[18%] bottom-0"
			style={{
				backgroundImage: BACKDROP_GRADIENT[colorScheme],
				animationName: reduceMotion ? FADE_IN : BACKDROP_RISE,
				animationDuration: 900,
				animationDelay: WELCOME_TIMING.backdropDelay,
				animationTimingFunction: EASE_OUT,
				animationFillMode: "backwards",
			}}
		/>
	);
}

export function WelcomeReveal({
	delay,
	children,
}: {
	delay: number;
	children: ReactNode;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<Animated.View
			style={{
				animationName: reduceMotion ? FADE_IN : SLIDE_UP,
				animationDuration: 600,
				animationDelay: delay,
				animationTimingFunction: EASE_OUT,
				animationFillMode: "backwards",
			}}
		>
			{children}
		</Animated.View>
	);
}
