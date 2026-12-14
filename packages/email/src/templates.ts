export interface AuthEmailTemplateData {
	name?: string | null;
	url: string;
}

export interface RenderedEmail {
	subject: string;
	html: string;
	text: string;
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function formatGreeting(name?: string | null): string {
	const trimmed = name?.trim();
	return trimmed ? `Hi ${trimmed},` : "Hi there,";
}

function renderEmailLayout(params: {
	preview: string;
	heading: string;
	greeting: string;
	body: string;
	ctaLabel: string;
	ctaUrl: string;
	footerNote: string;
}): string {
	const preview = escapeHtml(params.preview);
	const heading = escapeHtml(params.heading);
	const greeting = escapeHtml(params.greeting);
	const body = escapeHtml(params.body);
	const ctaLabel = escapeHtml(params.ctaLabel);
	const ctaUrl = escapeHtml(params.ctaUrl);
	const footerNote = escapeHtml(params.footerNote);

	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171717;">
	<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preview}</div>
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f5f7fa;padding:32px 16px;">
		<tr>
			<td align="center">
				<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid #e5e7eb;overflow:hidden;">
					<tr>
						<td style="padding:32px 32px 24px 32px;">
							<div style="font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#171717;margin-bottom:24px;">english.now</div>
							<h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:700;color:#171717;">${heading}</h1>
							<p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;color:#404040;">${greeting}</p>
							<p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#404040;">${body}</p>
							<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
								<tr>
									<td style="border-radius:10px;background-color:#2AA3FD;">
										<a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${ctaLabel}</a>
									</td>
								</tr>
							</table>
							<p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#737373;">If the button doesn&apos;t work, copy and paste this link into your browser:</p>
							<p style="margin:0 0 24px 0;font-size:13px;line-height:1.5;word-break:break-all;">
								<a href="${ctaUrl}" target="_blank" rel="noopener noreferrer" style="color:#2AA3FD;text-decoration:underline;">${ctaUrl}</a>
							</p>
							<hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 16px 0;" />
							<p style="margin:0;font-size:12px;line-height:1.5;color:#737373;">${footerNote}</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>`;
}

export function buildVerificationEmail(
	data: AuthEmailTemplateData,
): RenderedEmail {
	const greeting = formatGreeting(data.name);
	const subject = "Verify your email for English Now";
	const body =
		"Thanks for signing up for English Now. Please confirm your email address to activate your account.";
	const footerNote =
		"If you didn't create an English Now account, you can safely ignore this email.";

	return {
		subject,
		html: renderEmailLayout({
			preview: "Confirm your email address to get started with English Now.",
			heading: "Verify your email address",
			greeting,
			body,
			ctaLabel: "Verify email",
			ctaUrl: data.url,
			footerNote,
		}),
		text: [
			greeting,
			"",
			body,
			"",
			`Verify your email: ${data.url}`,
			"",
			footerNote,
		].join("\n"),
	};
}

export function buildResetPasswordEmail(
	data: AuthEmailTemplateData,
): RenderedEmail {
	const greeting = formatGreeting(data.name);
	const subject = "Reset your English Now password";
	const body =
		"We received a request to reset the password for your English Now account. Click the button below to choose a new password.";
	const footerNote =
		"If you didn't request a password reset, you can safely ignore this email. Your password won't change.";

	return {
		subject,
		html: renderEmailLayout({
			preview: "Use this link to reset your English Now password.",
			heading: "Reset your password",
			greeting,
			body,
			ctaLabel: "Reset password",
			ctaUrl: data.url,
			footerNote,
		}),
		text: [
			greeting,
			"",
			body,
			"",
			`Reset your password: ${data.url}`,
			"",
			footerNote,
		].join("\n"),
	};
}
