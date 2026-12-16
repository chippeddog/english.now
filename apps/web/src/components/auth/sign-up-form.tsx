import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import z from "zod";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { AccountOptions } from "./account-options";
import { AuthAction, AuthField, AuthHeading, authLink } from "./auth-ui";

export default function SignUpForm() {
	const { t } = useTranslation("common");
	const capabilities = useCapabilities();
	const posthog = usePostHog();
	const navigate = useNavigate({
		from: "/",
	});
	const signUpSchema = useMemo(
		() =>
			z.object({
				name: z.string().min(2, t("auth.validation.nameMin")),
				email: z.email(t("auth.validation.invalidEmail")),
				password: z.string().min(8, t("auth.validation.passwordMin")),
			}),
		[t],
	);
	const form = useForm({
		defaultValues: {
			email: "",
			password: "",
			name: "",
		},
		onSubmit: async ({ value }) => {
			await authClient.signUp.email(
				{
					email: value.email,
					password: value.password,
					name: value.name,
					callbackURL: `${window.location.origin}/dashboard`,
				},
				{
					onSuccess: (ctx) => {
						posthog.identify(ctx.data.user.id, {
							email: ctx.data.user.email,
							name: ctx.data.user.name,
						});
						posthog.capture("user_signed_up", {
							method: "email",
						});
						if (capabilities.emailVerification) {
							navigate({
								to: "/verify",
								search: {
									email: value.email,
								},
							});
						} else {
							navigate({ to: "/dashboard" });
						}
						toast.success(t("auth.toast.signUpSuccess"));
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: signUpSchema,
		},
	});
	return (
		<>
			<AuthHeading centered title={t("auth.createAccountTitle")}>
				{t("auth.alreadyHaveAccountPrompt")}{" "}
				<Link to="/login" className={authLink}>
					{t("auth.submitSignIn")}
				</Link>
			</AuthHeading>
			<AccountOptions onSubmit={() => form.handleSubmit()}>
				<form.Field name="name">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Field name="email">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Field name="password">
					{(field) => <AuthField field={field} />}
				</form.Field>
				<form.Subscribe>
					{(state) => (
						<AuthAction busy={state.isSubmitting}>
							{t("auth.submitSignUp")}
						</AuthAction>
					)}
				</form.Subscribe>
			</AccountOptions>
		</>
	);
}
