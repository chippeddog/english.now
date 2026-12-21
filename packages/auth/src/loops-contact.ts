import {
	deleteLoopsContact,
	parseLoopsMailingListIds,
	splitContactName,
	upsertLoopsContact,
} from "@english.now/email";
import { env } from "@english.now/env/server";

export interface LoopsAuthUser {
	id: string;
	email: string;
	name?: string | null;
	emailVerified?: boolean;
}

export interface LoopsAuthHookContext {
	path?: string;
	body?: unknown;
	context?: {
		runInBackground?: (promise: Promise<unknown>) => void;
	};
}

export const LOOPS_SIGNUP_SOURCE = "signup";

/**
 * Only defer Loops contact sync on email/password sign-up when email
 * verification is required: Loops API contact endpoints bypass form double
 * opt-in, so waiting for verification protects list hygiene and sender
 * reputation while OAuth sign-ups (already verified) and setups without email
 * verification sync immediately.
 */
export function shouldSyncLoopsContactOnUserCreate({
	emailVerified,
	requireEmailVerification,
	path,
}: {
	emailVerified: boolean;
	requireEmailVerification: boolean;
	path?: string;
}): boolean {
	if (requireEmailVerification && !emailVerified && path === "/sign-up/email") {
		return false;
	}

	return true;
}

/**
 * Sync name changes from `/update-user` only after the user is eligible to be
 * in the Loops audience. Avatar-only updates and email verification updates are
 * ignored to avoid duplicate or unnecessary Loops API calls.
 */
export function shouldSyncLoopsContactOnUserUpdate({
	emailVerified,
	requireEmailVerification,
	path,
	body,
}: {
	emailVerified: boolean;
	requireEmailVerification: boolean;
	path?: string;
	body?: unknown;
}): boolean {
	if (path !== "/update-user") {
		return false;
	}

	if (!emailVerified && requireEmailVerification) {
		return false;
	}

	return (
		typeof body === "object" &&
		body !== null &&
		"name" in body &&
		typeof (body as { name?: unknown }).name === "string"
	);
}

export function shouldDeleteLoopsContactOnUserDelete({
	emailVerified,
	requireEmailVerification,
}: {
	emailVerified: boolean;
	requireEmailVerification: boolean;
}): boolean {
	return emailVerified || !requireEmailVerification;
}

export function runAuthBackgroundTask(
	promise: Promise<unknown>,
	label: string,
	context?: LoopsAuthHookContext | null,
): void {
	const safePromise = promise.catch((error) => {
		console.error(`[auth] ${label}:`, error);
	});

	if (context?.context?.runInBackground) {
		context.context.runInBackground(safePromise);
	} else {
		void safePromise;
	}
}

export function syncSignupContactToLoops(
	user: LoopsAuthUser,
	context?: LoopsAuthHookContext | null,
): void {
	const mailingLists = parseLoopsMailingListIds(
		env.LOOPS_SIGNUP_MAILING_LIST_ID,
	);

	runAuthBackgroundTask(
		upsertLoopsContact({
			email: user.email,
			userId: user.id,
			name: user.name,
			source: LOOPS_SIGNUP_SOURCE,
			mailingLists,
		}),
		`Failed to sync signup contact (${user.id}) to Loops`,
		context,
	);
}

export function syncUpdatedNameToLoops(
	user: LoopsAuthUser,
	context?: LoopsAuthHookContext | null,
): void {
	const nameParts = splitContactName(user.name, {
		clearMissingLastName: true,
	});

	if (nameParts.firstName === undefined && nameParts.lastName === undefined) {
		return;
	}

	// Intentionally omit `source`, `mailingLists`, and `subscribed` so updating a
	// display name never overwrites the contact's marketing preferences.
	runAuthBackgroundTask(
		upsertLoopsContact({
			email: user.email,
			userId: user.id,
			...nameParts,
		}),
		`Failed to sync updated contact name (${user.id}) to Loops`,
		context,
	);
}

export function removeDeletedUserFromLoops(user: LoopsAuthUser): void {
	runAuthBackgroundTask(
		deleteLoopsContact({ userId: user.id }),
		`Failed to delete contact (${user.id}) from Loops`,
	);
}
