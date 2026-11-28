import { View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import { IconButton, type IconButtonProps } from "@/components/ui/icon-button";

export type OnboardingHeaderAction = Pick<
	IconButtonProps,
	"icon" | "label" | "onPress" | "disabled"
>;

type OnboardingHeaderProps = {
	progress?: number;
	onBack?: () => void;
	action?: OnboardingHeaderAction;
};

const PROGRESS_EASING = cubicBezier(0.77, 0, 0.175, 1);

export function OnboardingHeader({
	progress,
	onBack,
	action,
}: OnboardingHeaderProps) {
	return (
		<View>
			<View className="h-1 overflow-hidden bg-track">
				{progress !== undefined ? (
					<Animated.View
						className="absolute inset-y-0 left-0 bg-[#C6F64D]"
						style={{
							width: `${Math.round(progress * 100)}%`,
							transitionProperty: "width",
							transitionDuration: 300,
							transitionTimingFunction: PROGRESS_EASING,
						}}
					/>
				) : null}
			</View>
			<View className="flex-row items-center justify-between px-4 py-3">
				{onBack ? (
					<IconButton icon="chevron-back" label="Back" onPress={onBack} />
				) : (
					<View className="size-11" />
				)}
				{action ? <IconButton {...action} /> : <View className="size-11" />}
			</View>
		</View>
	);
}
