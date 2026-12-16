import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import { AccountOptions } from "./account-options";
import { AuthAction, AuthField, AuthHeading, authLink } from "./auth-ui";
export default function SignInForm() {
	const { t } = useTranslation("common");

	const posthog = usePostHog();
	const navigate = useNavigate({
		from: "/",
	});
	const signInSchema = useMemo(
		() =>
			z.object({
				email: z.email(t("auth.validation.invalidEmail")),
				password: z.string().min(8, t("auth.validation.passwordMin")),
			}),
		[t],
	);
	const form = useForm({
		defaultValues: {
			email: "",
			password: "",
		},
		onSubmit: async ({ value }) => {
			await authClient.signIn.email(
				{
					email: value.email,
					password: value.password,
				},
				{
					onSuccess: (ctx) => {
						posthog.identify(ctx.data.user.id, {
							email: ctx.data.user.email,
							name: ctx.data.user.name,
						});
						posthog.capture("user_logged_in", {
							method: "email",
						});
						navigate({
							to: "/dashboard",
						});
						toast.success(t("auth.toast.signInSuccess"));
					},
					onError: (error) => {
						if (error.error.status === 403) {
							authClient.sendVerificationEmail({
								email: value.email,
								callbackURL: `${window.location.origin}/dashboard`,
							});
							navigate({
								to: "/verify",
								search: {
									email: value.email,
								},
							});
							return;
						}
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		},
		validators: {
			onSubmit: signInSchema,
		},
	});
	return (
		<>
			<AuthHeading centered title={t("auth.welcomeBack")}>
				{t("auth.dontHaveAccount")}{" "}
				<Link to="/signup" className={authLink}>
					{t("auth.submitSignUp")}
				</Link>
			</AuthHeading>
			<AccountOptions onSubmit={() => form.handleSubmit()}>
				<form.Field name="email">
					{(field) => <AuthField field={field} login />}
				</form.Field>
				<form.Field name="password">
					{(field) => <AuthField field={field} login />}
				</form.Field>
				<form.Subscribe>
					{(state) => (
						<AuthAction busy={state.isSubmitting}>
							{t("auth.submitSignIn")}
						</AuthAction>
					)}
				</form.Subscribe>
			</AccountOptions>
		</>
	);
}
