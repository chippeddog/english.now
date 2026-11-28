import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { IconName } from "@/lib/onboarding-options";
import { useThemeColors } from "@/lib/theme";

export type SelectOption = {
	id: string;
	label: string;
	icon?: IconName;
	flag?: string;
};

type SelectSheetProps = {
	visible: boolean;
	title: string;
	options: SelectOption[];
	selected: string[];
	multiple?: boolean;
	onClose: () => void;
	onSubmit: (selected: string[]) => void;
};

export function SelectSheet({
	visible,
	title,
	options,
	selected,
	multiple = false,
	onClose,
	onSubmit,
}: SelectSheetProps) {
	const colors = useThemeColors();
	const [draft, setDraft] = useState(selected);

	useEffect(() => {
		if (visible) {
			setDraft(selected);
		}
	}, [visible, selected]);

	const handlePress = (id: string) => {
		if (!multiple) {
			onSubmit([id]);
			onClose();
			return;
		}
		setDraft((prev) =>
			prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
		);
	};

	return (
		<Modal
			visible={visible}
			animationType="slide"
			presentationStyle="pageSheet"
			onRequestClose={onClose}
		>
			<SafeAreaView className="flex-1 bg-canvas" edges={["bottom"]}>
				<View className="flex-row items-center justify-between border-line border-b bg-surface px-4 py-3">
					<Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
						<Text className="text-base text-ink-muted">Cancel</Text>
					</Pressable>
					<Text className="font-semibold text-base text-ink">{title}</Text>
					{multiple ? (
						<Pressable
							onPress={() => {
								onSubmit(draft);
								onClose();
							}}
							hitSlop={8}
							accessibilityRole="button"
						>
							<Text className="font-semibold text-base text-lime-700 dark:text-lime-400">
								Done
							</Text>
						</Pressable>
					) : (
						<View className="w-12" />
					)}
				</View>
				<ScrollView contentContainerClassName="p-4 gap-2">
					{options.map((option) => {
						const isSelected = draft.includes(option.id);
						return (
							<Pressable
								key={option.id}
								onPress={() => handlePress(option.id)}
								accessibilityRole={multiple ? "checkbox" : "radio"}
								accessibilityState={
									multiple ? { checked: isSelected } : { selected: isSelected }
								}
								className={`flex-row items-center gap-3 rounded-2xl border px-4 py-3.5 ${isSelected ? "border-lime-400 bg-lime-50 dark:bg-lime-400/10" : "border-line bg-surface"}`}
							>
								{option.flag ? (
									<Text className="text-xl">{option.flag}</Text>
								) : option.icon ? (
									<Ionicons
										name={option.icon}
										size={20}
										color={colors.inkMuted}
									/>
								) : null}
								<Text className="flex-1 text-base text-ink">
									{option.label}
								</Text>
								{isSelected ? (
									<Ionicons
										name="checkmark-circle"
										size={22}
										color={colors.lime}
									/>
								) : null}
							</Pressable>
						);
					})}
				</ScrollView>
			</SafeAreaView>
		</Modal>
	);
}

export function SelectField({
	label,
	value,
	placeholder,
	disabled = false,
	onPress,
}: {
	label: string;
	value?: string;
	placeholder: string;
	disabled?: boolean;
	onPress: () => void;
}) {
	const colors = useThemeColors();

	return (
		<View>
			<Text className="mb-1.5 font-medium text-ink-muted text-sm">{label}</Text>
			<Pressable
				onPress={onPress}
				disabled={disabled}
				accessibilityRole="button"
				className={`min-h-12 flex-row items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 active:opacity-70 ${disabled ? "opacity-50" : ""}`}
			>
				<Text
					className={`flex-1 text-base ${value ? "text-ink" : "text-ink-faint"}`}
					numberOfLines={2}
				>
					{value || placeholder}
				</Text>
				<Ionicons name="chevron-down" size={18} color={colors.inkFaint} />
			</Pressable>
		</View>
	);
}
