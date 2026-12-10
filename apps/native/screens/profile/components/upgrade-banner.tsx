import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useNativeBillingAvailable } from "@/lib/revenuecat";
import { liftedShadow } from "@/lib/theme";

export function UpgradeBanner() {
	const router = useRouter();
	const available = useNativeBillingAvailable();
	if (!available) return null;
	return (
		<Pressable
			onPress={() => router.push("/upgrade")}
			accessibilityRole="button"
			accessibilityLabel="Upgrade to Pro"
			className="overflow-hidden rounded-3xl bg-[#007AFF] px-5 py-4 active:opacity-90"
			style={liftedShadow}
		>
			<View className="-top-10 -right-6 absolute size-32 rounded-full bg-white/10" />
			<View className="-bottom-12 absolute right-20 size-24 rounded-full bg-white/10" />
			<View className="flex-row items-center gap-3">
				<View className="flex-1">
					<View className="flex-row items-center gap-1.5">
						<Ionicons name="flash" size={16} color="#FFFFFF" />
						<Text className="font-bold text-lg text-white">Get Pro</Text>
					</View>
					<Text className="mt-0.5 text-sm text-white/80">
						Unlimited lessons, practice and reviews
					</Text>
				</View>
				<View className="rounded-full border border-white/40 bg-white/20 px-4 py-2">
					<Text className="font-semibold text-white">Upgrade</Text>
				</View>
			</View>
		</Pressable>
	);
}
