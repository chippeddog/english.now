import { useColorScheme as useNativewindColorScheme } from "nativewind";

export function useColorScheme() {
	const { colorScheme } = useNativewindColorScheme();
	const resolved = colorScheme === "dark" ? "dark" : "light";
	return {
		colorScheme: resolved,
		isDarkColorScheme: resolved === "dark",
	} as const;
}
