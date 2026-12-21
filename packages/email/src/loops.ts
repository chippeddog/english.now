import { env } from "@english.now/env/server";
import { APIError, LoopsClient, type TransactionalVariables } from "loops";

export type { TransactionalVariables };

export interface SendLoopsTransactionalEmailOptions {
	transactionalId: string | undefined;
	email: string;
	dataVariables?: TransactionalVariables;
	addToAudience?: boolean;
}

let loopsClient: LoopsClient | null = null;

function getLoopsClient(): LoopsClient | null {
	if (!env.LOOPS_API_KEY) {
		return null;
	}

	if (!loopsClient) {
		loopsClient = new LoopsClient(env.LOOPS_API_KEY);
	}

	return loopsClient;
}

export async function sendLoopsTransactionalEmail({
	transactionalId,
	email,
	dataVariables,
	addToAudience,
}: SendLoopsTransactionalEmailOptions): Promise<void> {
	const loops = getLoopsClient();

	if (!loops || !transactionalId) {
		console.info(
			`[email] Loops email delivery is not configured. Would send transactional email (${transactionalId ?? "missing template ID"}) to ${email}:`,
			dataVariables ?? {},
		);
		return;
	}

	try {
		await loops.sendTransactionalEmail({
			transactionalId,
			email,
			dataVariables,
			addToAudience,
		});
	} catch (error) {
		if (error instanceof APIError) {
			throw new Error(
				error.message || "Failed to send Loops transactional email",
				{ cause: error },
			);
		}
		throw error;
	}
}
