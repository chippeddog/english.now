import { Trans, useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { useCapabilities } from "@/hooks/use-capabilities";
import { authClient } from "@/lib/auth-client";
import { authLink, secondaryAction } from "./auth-ui";

function focusFirstField(form: HTMLFormElement | null) {
	form?.querySelector("input")?.focus();
}

export function AccountOptions({
	children,
	onSubmit,
}: {
	children: ReactNode;
	onSubmit: () => void;
}) {
	const { t } = useTranslation("common");
	const [showEmail, setShowEmail] = useState(false);
	return (
		<>
			<SocialOptions />
			{showEmail ? (
				<form
					ref={focusFirstField}
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						onSubmit();
					}}
					className="space-y-5"
				>
					{children}
				</form>
			) : (
				<button
					type="button"
					className={secondaryAction}
					onClick={() => setShowEmail(true)}
				>
					<Mail aria-hidden="true" />
					{t("auth.continueWithEmail")}
				</button>
			)}
			<AccountTerms />
		</>
	);
}

function SocialOptions() {
	const { t } = useTranslation("common");
	const { googleAuth, appleAuth } = useCapabilities();
	const [busy, setBusy] = useState(false);
	if (!googleAuth && !appleAuth) return null;
	async function start(provider: "apple" | "google") {
		setBusy(true);
		try {
			await authClient.signIn.social(
				{ provider, callbackURL: `${window.location.origin}/dashboard` },
				{
					onError: ({ error }) => {
						toast.error(error.message || error.statusText);
					},
				},
			);
		} finally {
			setBusy(false);
		}
	}
	return (
		<>
			<div className="grid gap-3">
				{googleAuth && (
					<button
						type="button"
						disabled={busy}
						className={secondaryAction}
						onClick={() => start("google")}
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="16"
							height="16"
							viewBox="0 0 16 16"
							aria-hidden="true"
						>
							<g fill="none" fillRule="evenodd" clipRule="evenodd">
								<path
									fill="#f44336"
									d="M7.209 1.061c.725-.081 1.154-.081 1.933 0a6.57 6.57 0 0 1 3.65 1.82a100 100 0 0 0-1.986 1.93q-1.876-1.59-4.188-.734q-1.696.78-2.362 2.528a78 78 0 0 1-2.148-1.658a.26.26 0 0 0-.16-.027q1.683-3.245 5.26-3.86"
									opacity="0.987"
								/>
								<path
									fill="#ffc107"
									d="M1.946 4.92q.085-.013.161.027a78 78 0 0 0 2.148 1.658A7.6 7.6 0 0 0 4.04 7.99q.037.678.215 1.331L2 11.116Q.527 8.038 1.946 4.92"
									opacity="0.997"
								/>
								<path
									fill="#448aff"
									d="M12.685 13.29a26 26 0 0 0-2.202-1.74q1.15-.812 1.396-2.228H8.122V6.713q3.25-.027 6.497.055q.616 3.345-1.423 6.032a7 7 0 0 1-.51.49"
									opacity="0.999"
								/>
								<path
									fill="#43a047"
									d="M4.255 9.322q1.23 3.057 4.51 2.854a3.94 3.94 0 0 0 1.718-.626q1.148.812 2.202 1.74a6.62 6.62 0 0 1-4.027 1.684a6.4 6.4 0 0 1-1.02 0Q3.82 14.524 2 11.116z"
									opacity="0.993"
								/>
							</g>
						</svg>
						{t("auth.continueWithGoogle")}
					</button>
				)}
				{appleAuth && (
					<button
						type="button"
						disabled={busy}
						className={secondaryAction}
						onClick={() => start("apple")}
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="256"
							height="315"
							viewBox="0 0 256 315"
							aria-hidden="true"
						>
							<path d="M213.803 167.03c.442 47.58 41.74 63.413 42.197 63.615c-.35 1.116-6.599 22.563-21.757 44.716c-13.104 19.153-26.705 38.235-48.13 38.63c-21.05.388-27.82-12.483-51.888-12.483c-24.061 0-31.582 12.088-51.51 12.871c-20.68.783-36.428-20.71-49.64-39.793c-27-39.033-47.633-110.3-19.928-158.406c13.763-23.89 38.36-39.017 65.056-39.405c20.307-.387 39.475 13.662 51.889 13.662c12.406 0 35.699-16.895 60.186-14.414c10.25.427 39.026 4.14 57.503 31.186c-1.49.923-34.335 20.044-33.978 59.822M174.24 50.199c10.98-13.29 18.369-31.79 16.353-50.199c-15.826.636-34.962 10.546-46.314 23.828c-10.173 11.763-19.082 30.589-16.678 48.633c17.64 1.365 35.66-8.964 46.64-22.262" />
						</svg>
						{t("auth.continueWithApple")}
					</button>
				)}
			</div>

			<div className="my-5 flex items-center gap-4 text-[#5B6478] text-xs uppercase before:h-px before:flex-1 before:bg-[#E3E8F0] after:h-px after:flex-1 after:bg-[#E3E8F0]">
				{t("auth.or")}
			</div>
		</>
	);
}
function AccountTerms() {
	return (
		<p className="mt-5 text-center text-[#5B6478] text-xs leading-relaxed">
			<Trans
				i18nKey="auth.legal"
				ns="common"
				components={{
					br: <br />,
					terms: <Link to="/terms" target="_blank" className={authLink} />,
					privacy: <Link to="/privacy" target="_blank" className={authLink} />,
				}}
			/>
		</p>
	);
}
