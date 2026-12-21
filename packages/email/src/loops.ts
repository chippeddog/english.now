import { env } from "@english.now/env/server";
import {
	APIError,
	type ContactProperties,
	type ContactSuccessResponse,
	LoopsClient,
	type MailingLists,
	RateLimitExceededError,
	type TransactionalVariables,
} from "loops";

export type {
	ContactProperties,
	ContactSuccessResponse,
	MailingLists,
	TransactionalVariables,
};

// Loops v1 contact, event, and transactional string fields are limited to 500 characters.
const LOOPS_MAX_STRING_LENGTH = 500;

export interface SendLoopsTransactionalEmailOptions {
	transactionalId: string | undefined;
	email: string;
	dataVariables?: TransactionalVariables;
	addToAudience?: boolean;
}

export interface UpsertLoopsContactOptions {
	email: string;
	userId?: string;
	name?: string | null;
	firstName?: string | null;
	lastName?: string | null;
	source?: string;
	userGroup?: string;
	/**
	 * Omit by default so new contacts default to subscribed in Loops while
	 * existing unsubscribed contacts are never silently re-subscribed.
	 */
	subscribed?: boolean;
	mailingLists?: MailingLists;
	properties?: ContactProperties;
}

export type DeleteLoopsContactOptions =
	| { userId: string; email?: never }
	| { email: string; userId?: never };

export interface LoopsRetryOptions {
	maxAttempts?: number;
	baseDelayMs?: number;
	sleep?: (ms: number) => Promise<void>;
	random?: () => number;
}

export interface SplitContactNameResult {
	firstName?: string;
	lastName?: string | null;
}

let cachedLoopsClient: { apiKey: string; client: LoopsClient } | null = null;

function getLoopsClient(): LoopsClient | null {
	const apiKey = env.LOOPS_API_KEY;
	if (!apiKey) {
		return null;
	}

	if (!cachedLoopsClient || cachedLoopsClient.apiKey !== apiKey) {
		cachedLoopsClient = {
			apiKey,
			client: new LoopsClient(apiKey),
		};
	}

	return cachedLoopsClient.client;
}

function truncateLoopsString(value: string): string {
	return value.length > LOOPS_MAX_STRING_LENGTH
		? value.slice(0, LOOPS_MAX_STRING_LENGTH)
		: value;
}

function defaultSleep(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function isRetryableLoopsError(error: unknown): boolean {
	if (error instanceof RateLimitExceededError) {
		return true;
	}

	if (error instanceof APIError) {
		return error.statusCode >= 500;
	}

	// `fetch` rejects with a TypeError on transient network/DNS failures.
	return error instanceof TypeError;
}

export async function withLoopsRetry<T>(
	operation: () => Promise<T>,
	options: LoopsRetryOptions = {},
): Promise<T> {
	const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
	const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
	const sleep = options.sleep ?? defaultSleep;
	const random = options.random ?? Math.random;

	let lastError: unknown;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			return await operation();
		} catch (error) {
			lastError = error;

			if (attempt >= maxAttempts || !isRetryableLoopsError(error)) {
				throw error;
			}

			const exponentialDelay = baseDelayMs * 2 ** (attempt - 1);
			const jitter = Math.floor(random() * baseDelayMs);
			await sleep(exponentialDelay + jitter);
		}
	}

	throw lastError;
}

export function splitContactName(
	name: string | null | undefined,
	options?: { clearMissingLastName?: boolean },
): SplitContactNameResult {
	const normalized = name?.trim().replace(/\s+/g, " ");
	if (!normalized) {
		return {};
	}

	const firstSpace = normalized.indexOf(" ");
	if (firstSpace === -1) {
		return {
			firstName: truncateLoopsString(normalized),
			...(options?.clearMissingLastName ? { lastName: null } : {}),
		};
	}

	return {
		firstName: truncateLoopsString(normalized.slice(0, firstSpace)),
		lastName: truncateLoopsString(normalized.slice(firstSpace + 1)),
	};
}

export function parseLoopsMailingListIds(
	raw: string | undefined,
): MailingLists | undefined {
	if (!raw) {
		return undefined;
	}

	const ids = raw
		.split(",")
		.map((id) => id.trim())
		.filter((id) => id.length > 0);

	if (ids.length === 0) {
		return undefined;
	}

	return Object.fromEntries(ids.map((id) => [id, true]));
}

export async function upsertLoopsContact(
	{
		email,
		userId,
		name,
		firstName,
		lastName,
		source,
		userGroup,
		subscribed,
		mailingLists,
		properties,
	}: UpsertLoopsContactOptions,
	retryOptions?: LoopsRetryOptions,
): Promise<ContactSuccessResponse | null> {
	const loops = getLoopsClient();
	const normalizedEmail = email.trim().toLowerCase();

	if (!loops) {
		console.info(
			`[email] Loops is not configured. Would upsert contact ${normalizedEmail}${userId ? ` (${userId})` : ""}.`,
		);
		return null;
	}

	const parsedName = splitContactName(name);
	const resolvedFirstName =
		firstName !== undefined
			? typeof firstName === "string"
				? truncateLoopsString(firstName.trim()) || undefined
				: firstName
			: parsedName.firstName;
	const resolvedLastName =
		lastName !== undefined
			? typeof lastName === "string"
				? truncateLoopsString(lastName.trim()) || undefined
				: lastName
			: parsedName.lastName;

	const contactProperties: ContactProperties = {
		...properties,
		...(resolvedFirstName !== undefined
			? { firstName: resolvedFirstName }
			: {}),
		...(resolvedLastName !== undefined ? { lastName: resolvedLastName } : {}),
		...(source?.trim() ? { source: truncateLoopsString(source.trim()) } : {}),
		...(userGroup?.trim()
			? { userGroup: truncateLoopsString(userGroup.trim()) }
			: {}),
		...(subscribed !== undefined ? { subscribed } : {}),
	};

	const hasProperties = Object.keys(contactProperties).length > 0;
	const hasMailingLists =
		mailingLists !== undefined && Object.keys(mailingLists).length > 0;

	try {
		return await withLoopsRetry(
			() =>
				loops.updateContact({
					email: normalizedEmail,
					userId,
					properties: hasProperties ? contactProperties : undefined,
					mailingLists: hasMailingLists ? mailingLists : undefined,
				}),
			retryOptions,
		);
	} catch (error) {
		if (error instanceof APIError) {
			throw new Error(error.message || "Failed to upsert Loops contact", {
				cause: error,
			});
		}
		throw error;
	}
}

export async function deleteLoopsContact(
	options: DeleteLoopsContactOptions,
	retryOptions?: LoopsRetryOptions,
): Promise<boolean> {
	const loops = getLoopsClient();

	if (!loops) {
		const target =
			options.userId !== undefined ? options.userId : options.email;
		console.info(
			`[email] Loops is not configured. Would delete contact ${target}.`,
		);
		return false;
	}

	const payload =
		options.userId !== undefined
			? { userId: options.userId }
			: { email: options.email.trim().toLowerCase() };

	try {
		await withLoopsRetry(() => loops.deleteContact(payload), retryOptions);
		return true;
	} catch (error) {
		// Contact may never have been synced (e.g. unverified or pre-existing user).
		if (error instanceof APIError && error.statusCode === 404) {
			return false;
		}
		if (error instanceof APIError) {
			throw new Error(error.message || "Failed to delete Loops contact", {
				cause: error,
			});
		}
		throw error;
	}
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
