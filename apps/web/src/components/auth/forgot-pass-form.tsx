import { useTranslation } from "@english.now/i18n";
import { useForm } from "@tanstack/react-form";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import { AuthAction, AuthField, AuthHeading, BackToLogin } from "./auth-ui";

export default function ForgotPassForm() {
	const { t } = useTranslation("common");
	const [sentTo, setSentTo] = useState("");
	const forgotSchema = useMemo(
		() =>
			z.object({
				email: z.email(t("auth.validation.invalidEmail")),
			}),
		[t],
	);
	const form = useForm({
		defaultValues: {
			email: "",
		},
		onSubmit: async ({ value }) => {
			await authClient.requestPasswordReset(
				{
					email: value.email,
					redirectTo: `${window.location.origin}/reset-password`,
				},
				{
					onSuccess: () => {
						setSentTo(value.email);
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: forgotSchema,
		},
	});
	return (
		<>
			<AuthHeading title={t("auth.forgot.title")}>
				{t("auth.forgot.description")}
			</AuthHeading>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					form.handleSubmit();
				}}
				className="space-y-5"
			>
				<form.Field name="email">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Subscribe>
					{(state) => (
						<AuthAction busy={state.isSubmitting}>
							{t("auth.forgot.sendResetLink")}
						</AuthAction>
					)}
				</form.Subscribe>
			</form>
			{sentTo && (
				<output className="mt-4 block rounded-xl bg-[#EEF7FF] p-4 text-sm">
					{t("auth.toast.passwordResetSent")}
					<bdi className="block break-all font-medium">{sentTo}</bdi>
				</output>
			)}
			<BackToLogin />
		</>
	);
}
