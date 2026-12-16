import { useTranslation } from "@english.now/i18n";
import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import { AuthAction, AuthField, AuthHeading, BackToLogin } from "./auth-ui";

type ResetPassFormProps = {
	token: string;
};

export default function ResetPassForm({ token }: ResetPassFormProps) {
	const { t } = useTranslation("common");
	const navigate = useNavigate();
	const resetSchema = useMemo(
		() =>
			z
				.object({
					password: z.string().min(8, t("auth.validation.passwordMin")),
					confirmPassword: z.string().min(8, t("auth.validation.passwordMin")),
				})
				.refine((v) => v.password === v.confirmPassword, {
					path: ["confirmPassword"],
					message: t("auth.validation.mismatch"),
				}),
		[t],
	);
	const form = useForm({
		defaultValues: {
			password: "",
			confirmPassword: "",
		},
		onSubmit: async ({ value }) => {
			await authClient.resetPassword(
				{
					newPassword: value.password,
					token: token,
				},
				{
					onSuccess: () => {
						toast.success(t("auth.toast.passwordUpdated"));
						navigate({
							to: "/login",
						});
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: resetSchema,
		},
	});
	return (
		<>
			<AuthHeading title={t("auth.reset.title")}>
				{t("auth.reset.description")}
			</AuthHeading>
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					form.handleSubmit();
				}}
				className="space-y-5"
			>
				<form.Field name="password">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Field name="confirmPassword">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Subscribe>
					{(state) => (
						<AuthAction busy={state.isSubmitting}>
							{t("auth.reset.updatePassword")}
						</AuthAction>
					)}
				</form.Subscribe>
			</form>
			<BackToLogin />
		</>
	);
}
