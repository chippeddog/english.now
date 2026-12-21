import {
	CALL_TUTORS,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { SelectSheet } from "@/components/ui/select-sheet";
import { panelShadow, useThemeColors } from "@/lib/theme";
import { showMessage } from "@/lib/toast";
import { queryClient, trpc } from "@/lib/trpc";

const PORTRAITS = {
	emma: require("../../../../web/public/images/home/tutor-emma.jpg"),
	jack: require("../../../../web/public/images/home/tutor-jack.jpg"),
	priya: require("../../../../web/public/images/home/tutor-priya.jpg"),
	leo: require("../../../../web/public/images/home/tutor-leo.jpg"),
};

const TUTOR_OPTIONS = CALL_TUTORS.map((tutor) => ({
	id: tutor.id,
	label: tutor.name,
	description: tutor.description,
	image: PORTRAITS[tutor.id],
}));

export function TutorPreference({
	preferredTutorId,
}: {
	preferredTutorId: string | null | undefined;
}) {
	const colors = useThemeColors();
	const [open, setOpen] = useState(false);
	const tutor = getCallTutor(preferredTutorId);
	const update = useMutation(
		trpc.profile.updateProfile.mutationOptions({
			onSuccess: () =>
				queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				}),
			onError: () =>
				showMessage("Couldn't change your tutor. Please try again."),
		}),
	);

	return (
		<>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`My tutor, ${tutor.name}, ${tutor.tagline}`}
				accessibilityHint="Choose your tutor for new sessions"
				disabled={update.isPending}
				accessibilityState={{ busy: update.isPending }}
				onPress={() => setOpen(true)}
				className="flex-row overflow-hidden rounded-3xl bg-surface active:bg-subtle"
				style={panelShadow}
			>
				<View className="flex-1 justify-between gap-4 p-4">
					<View className="flex-row items-center gap-1">
						<Text className="shrink font-semibold text-base text-ink">
							My tutor
						</Text>
						{update.isPending ? (
							<ActivityIndicator size="small" />
						) : (
							<Ionicons
								name="chevron-forward"
								size={17}
								color={colors.inkMuted}
							/>
						)}
					</View>
					<View>
						<Text className="font-semibold text-ink text-xl">{tutor.name}</Text>
						<Text className="text-ink-muted text-sm">{tutor.tagline}</Text>
					</View>
				</View>
				<View className="my-2 mr-2 w-24">
					<Image
						source={PORTRAITS[tutor.id]}
						className="absolute size-full rounded-2xl"
					/>
				</View>
			</Pressable>
			<SelectSheet
				visible={open}
				title="Choose your tutor"
				description="Your choice applies to new sessions. You can change it anytime."
				options={TUTOR_OPTIONS}
				selected={[tutor.id]}
				onClose={() => setOpen(false)}
				onSubmit={([id]) => {
					const selected = CALL_TUTORS.find((item) => item.id === id);
					if (selected && selected.id !== tutor.id) {
						update.mutate({ preferredTutorId: selected.id });
					}
				}}
			/>
		</>
	);
}
