import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/utils/trpc";

export function useUpdateProfile() {
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const { t } = useTranslation("app");
	return useMutation(
		trpc.profile.updateProfile.mutationOptions({
			onSuccess: async (_data, variables) => {
				await queryClient.invalidateQueries({
					queryKey: trpc.profile.get.queryKey(),
				});
				if (variables.timezone !== undefined) {
					toast.success(t("settings.profile.toasts.timezoneUpdated"));
				} else {
					toast.success(t("settings.personalizationSection.toasts.updated"));
				}
			},
			onError: (error, variables) => {
				if (variables.preferredTutorId !== undefined) {
					toast.error(t("call.tutorSaveError"));
				} else if (variables.timezone !== undefined) {
					toast.error(
						error.message || t("settings.profile.toasts.timezoneUpdateError"),
					);
				} else {
					toast.error(t("settings.personalizationSection.toasts.updateError"));
				}
			},
		}),
	);
}
