import { Ionicons } from "@expo/vector-icons";
import { type ComponentProps, type ReactNode, useState } from "react";
import {
	Pressable,
	Text,
	TextInput,
	type TextInputProps,
	View,
} from "react-native";
import { useThemeColors } from "@/lib/theme";

type AuthInputProps = TextInputProps & {
	label: string;
	trailing?: ReactNode;
	canToggleSecure?: boolean;
	ref?: ComponentProps<typeof TextInput>["ref"];
};

export function AuthInput({
	label,
	trailing,
	canToggleSecure = false,
	secureTextEntry,
	onFocus,
	onBlur,
	ref,
	...props
}: AuthInputProps) {
	const colors = useThemeColors();
	const [isFocused, setIsFocused] = useState(false);
	const [isHidden, setIsHidden] = useState(true);
	const isSecure = canToggleSecure ? isHidden : secureTextEntry;

	return (
		<View className="mb-4">
			<View className="mb-2 flex-row items-center justify-between px-1">
				<Text className="font-medium text-[13px] text-ink-muted">{label}</Text>
				{trailing}
			</View>
			<View
				className={`h-[52px] flex-row items-center rounded-2xl border bg-surface ${
					isFocused ? "border-[#007AFF]" : "border-line"
				}`}
				style={{
					borderCurve: "continuous",
					boxShadow: isFocused
						? "0 0 0 3px rgba(0, 122, 255, 0.15)"
						: "0 1px 2px rgba(0, 0, 0, 0.04)",
				}}
			>
				<TextInput
					ref={ref}
					accessibilityLabel={label}
					className="h-full flex-1 px-4 text-[17px] text-ink"
					placeholderTextColor={colors.inkFaint}
					secureTextEntry={isSecure}
					onFocus={(event) => {
						setIsFocused(true);
						onFocus?.(event);
					}}
					onBlur={(event) => {
						setIsFocused(false);
						onBlur?.(event);
					}}
					{...props}
				/>
				{canToggleSecure ? (
					<Pressable
						onPress={() => setIsHidden((hidden) => !hidden)}
						accessibilityRole="button"
						accessibilityLabel={isHidden ? "Show password" : "Hide password"}
						hitSlop={8}
						className="h-full w-12 items-center justify-center"
					>
						<Ionicons
							name={isHidden ? "eye-off-outline" : "eye-outline"}
							size={20}
							color={colors.inkMuted}
						/>
					</Pressable>
				) : null}
			</View>
		</View>
	);
}
