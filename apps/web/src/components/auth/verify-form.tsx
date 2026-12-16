import { useTranslation } from "@english.now/i18n";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { AuthAction, AuthHeading, secondaryAction } from "./auth-ui";

type VerifyFormProps = {
	email: string;
};

export default function VerifyForm({ email }: VerifyFormProps) {
	const { t } = useTranslation("common");
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const [sent, setSent] = useState(false);
	const [isResending, setIsResending] = useState(false);

	const handleResend = async () => {
		setIsResending(true);
		setSent(false);

		try {
			await authClient.sendVerificationEmail(
				{
					email,
					callbackURL: `${window.location.origin}/dashboard`,
				},
				{
					onSuccess: () => {
						setSent(true);
					},
					onError: (error) => {
						toast.error(error.error.message || error.error.statusText);
					},
				},
			);
		} finally {
			setIsResending(false);
		}
	};

	const handleChangeEmail = () => {
		if (canGoBack) {
			router.history.back();
			return;
		}

		router.navigate({ to: "/login" });
	};

	return (
		<>
			<AuthHeading title={t("auth.verify.title")}>
				{t("auth.verify.sentTo")}{" "}
				<bdi className="block break-all font-medium text-[#172033]">
					{email}
				</bdi>
			</AuthHeading>
			<div className="grid gap-3">
				<AuthAction type="button" onClick={handleResend} busy={isResending}>
					{t(isResending ? "auth.verify.sending" : "auth.verify.resend")}
				</AuthAction>
				<button
					className={secondaryAction}
					type="button"
					onClick={handleChangeEmail}
				>
					{t("auth.verify.changeEmail")}
				</button>
			</div>
			<output className="mt-5 block rounded-xl bg-[#EEF7FF] p-4 text-sm leading-relaxed">
				{t(sent ? "auth.toast.verificationSent" : "auth.verify.spamHint")}
			</output>
		</>
	);
}
