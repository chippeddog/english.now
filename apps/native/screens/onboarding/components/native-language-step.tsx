import { Ionicons } from "@expo/vector-icons";
import { GlassView } from "expo-glass-effect";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { canUseLiquidGlass } from "@/lib/glass";
import { LANGUAGES } from "@/lib/onboarding-options";
import { useThemeColors } from "@/lib/theme";
import {
	OptionList,
	OptionTile,
} from "@/screens/onboarding/components/option-tile";
import { StepLayout } from "@/screens/onboarding/components/step-layout";

type NativeLanguageStepProps = {
	selected: string;
	onSelect: (id: string) => void;
};

function SearchField({
	value,
	onChangeText,
}: {
	value: string;
	onChangeText: (text: string) => void;
}) {
	const colors = useThemeColors();
	const field = (
		<View className="h-12 flex-row items-center gap-2 px-4">
			<Ionicons name="search" size={18} color={colors.inkFaint} />
			<TextInput
				value={value}
				onChangeText={onChangeText}
				placeholder="Search language"
				placeholderTextColor={colors.inkFaint}
				autoCorrect={false}
				autoCapitalize="none"
				clearButtonMode="while-editing"
				returnKeyType="search"
				accessibilityLabel="Search language"
				className="h-full flex-1 text-[17px] text-ink"
			/>
		</View>
	);

	if (canUseLiquidGlass) {
		return (
			<GlassView
				isInteractive
				glassEffectStyle="clear"
				style={{ borderRadius: 24, overflow: "hidden" }}
			>
				{field}
			</GlassView>
		);
	}

	return (
		<View className="rounded-full border border-line bg-surface">{field}</View>
	);
}

export function NativeLanguageStep({
	selected,
	onSelect,
}: NativeLanguageStepProps) {
	const [search, setSearch] = useState("");
	const filtered = LANGUAGES.filter((lang) =>
		lang.name.toLowerCase().includes(search.trim().toLowerCase()),
	);

	return (
		<StepLayout
			title="What's your native language?"
			subtitle="We'll use this to personalize translations and explanations"
		>
			<View className="mb-4">
				<SearchField value={search} onChangeText={setSearch} />
			</View>

			<OptionList>
				{filtered.map((lang) => (
					<OptionTile
						key={lang.id}
						name={lang.name}
						flag={lang.flag}
						fullWidth
						isSelected={selected === lang.id}
						onPress={() => onSelect(lang.id)}
					/>
				))}
			</OptionList>

			{filtered.length === 0 ? (
				<Text className="mt-4 text-center text-ink-muted text-sm">
					No languages found
				</Text>
			) : null}
		</StepLayout>
	);
}
