import { capabilities, env } from "@english.now/env/server";
import {
	type AuthEmailTemplateData,
	buildResetPasswordEmail,
	buildVerificationEmail,
} from "./templates";

export type { AuthEmailTemplateData, RenderedEmail } from "./templates";
export { buildResetPasswordEmail, buildVerificationEmail } from "./templates";

export interface SendTransactionalEmailOptions {
	to: string | string[];
	subject: string;
	text?: string;
	html?: string;
	replyTo?: { email: string; name?: string };
}

export interface SendAuthEmailOptions extends AuthEmailTemplateData {
	to: string;
}

interface CloudflareEmailApiResponse {
	success?: boolean;
	errors?: Array<{ code?: number; message?: string }>;
}

const CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4";

function formatRecipients(to: string | string[]): string {
	return Array.isArray(to) ? to.join(", ") : to;
}

export async function sendTransactionalEmail(
	options: SendTransactionalEmailOptions,
): Promise<void> {
	if (
		!capabilities.email ||
		!env.CLOUDFLARE_ACCOUNT_ID ||
		!env.CLOUDFLARE_EMAIL_API_TOKEN
	) {
		console.info(
			`[email] Email delivery is not configured. Would send "${options.subject}" to ${formatRecipients(options.to)}:\n${options.text ?? options.html ?? ""}`,
		);
		return;
	}

	const body: Record<string, unknown> = {
		to: options.to,
		from: {
			address: env.EMAIL_FROM,
			name: "English Now",
		},
		subject: options.subject,
	};

	if (options.text) {
		body.text = options.text;
	}

	if (options.html) {
		body.html = options.html;
	}

	if (options.replyTo) {
		body.reply_to = {
			address: options.replyTo.email,
			...(options.replyTo.name ? { name: options.replyTo.name } : {}),
		};
	}

	const endpoint = `${CLOUDFLARE_API_BASE}/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID)}/email/sending/send`;

	const response = await fetch(endpoint, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${env.CLOUDFLARE_EMAIL_API_TOKEN}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify(body),
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error("Failed to send email via Cloudflare:", errorText);
		throw new Error(
			`Cloudflare Email Sending responded with ${response.status}`,
		);
	}

	const payload = (await response
		.json()
		.catch(() => null)) as CloudflareEmailApiResponse | null;

	if (payload && payload.success === false) {
		console.error("Cloudflare Email Sending rejected request:", payload.errors);
		throw new Error("Cloudflare Email Sending rejected the email request");
	}
}

export async function sendVerificationEmail(
	options: SendAuthEmailOptions,
): Promise<void> {
	const email = buildVerificationEmail({
		name: options.name,
		url: options.url,
	});

	try {
		await sendTransactionalEmail({
			to: options.to,
			subject: email.subject,
			html: email.html,
			text: email.text,
		});
	} catch (error) {
		console.error("Failed to send verification email:", error);
	}
}

export async function sendResetPasswordEmail(
	options: SendAuthEmailOptions,
): Promise<void> {
	const email = buildResetPasswordEmail({
		name: options.name,
		url: options.url,
	});

	try {
		await sendTransactionalEmail({
			to: options.to,
			subject: email.subject,
			html: email.html,
			text: email.text,
		});
	} catch (error) {
		console.error("Failed to send password reset email:", error);
	}
}
