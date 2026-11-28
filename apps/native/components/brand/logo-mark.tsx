import { Image, type ImageStyle, type StyleProp } from "react-native";

const LOGO_MARK = require("../../assets/images/logo-mark.png");

export function LogoMark({
	size = 40,
	style,
}: {
	size?: number;
	style?: StyleProp<ImageStyle>;
}) {
	return (
		<Image
			source={LOGO_MARK}
			accessibilityIgnoresInvertColors
			accessible={false}
			style={[{ width: size, height: size }, style]}
			resizeMode="contain"
		/>
	);
}
