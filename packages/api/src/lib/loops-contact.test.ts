import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockEnv = vi.hoisted<{
	LOOPS_API_KEY: string | undefined;
	LOOPS_SIGNUP_MAILING_LIST_ID: string | undefined;
}>(() => ({
	LOOPS_API_KEY: undefined,
	LOOPS_SIGNUP_MAILING_LIST_ID: undefined,
}));

vi.mock("@english.now/env/server", () => ({
	env: mockEnv,
}));

import {
	LOOPS_SIGNUP_SOURCE,
	removeDeletedUserFromLoops,
	runAuthBackgroundTask,
	shouldDeleteLoopsContactOnUserDelete,
	shouldSyncLoopsContactOnUserCreate,
	shouldSyncLoopsContactOnUserUpdate,
	syncSignupContactToLoops,
	syncUpdatedNameToLoops,
} from "@english.now/auth/loops-contact";
import {
	deleteLoopsContact,
	parseLoopsMailingListIds,
	splitContactName,
	upsertLoopsContact,
	withLoopsRetry,
} from "@english.now/email";
import { APIError, RateLimitExceededError, ValidationError } from "loops";

function jsonResponse(
	body: unknown,
	status = 200,
	headers?: Record<string, string>,
): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
			...headers,
		},
	});
}

describe("splitContactName", () => {
	it("splits full names and collapses extra whitespace", () => {
		expect(splitContactName("  Alex   Chen  ")).toEqual({
			firstName: "Alex",
			lastName: "Chen",
		});
		expect(splitContactName("Mary Jane Watson")).toEqual({
			firstName: "Mary",
			lastName: "Jane Watson",
		});
	});

	it("omits lastName for single-word names unless clearMissingLastName is set", () => {
		expect(splitContactName("Alex")).toEqual({ firstName: "Alex" });
		expect(splitContactName("Alex", { clearMissingLastName: true })).toEqual({
			firstName: "Alex",
			lastName: null,
		});
	});

	it("returns an empty object for blank or missing names", () => {
		expect(splitContactName("")).toEqual({});
		expect(splitContactName("   ")).toEqual({});
		expect(splitContactName(null)).toEqual({});
		expect(splitContactName(undefined)).toEqual({});
	});

	it("truncates name parts to the 500-character Loops v1 limit", () => {
		const longFirst = "a".repeat(600);
		const longLast = "b".repeat(600);
		const result = splitContactName(`${longFirst} ${longLast}`);
		expect(result.firstName).toHaveLength(500);
		expect(result.lastName).toHaveLength(500);
	});
});

describe("parseLoopsMailingListIds", () => {
	it("returns undefined for empty input", () => {
		expect(parseLoopsMailingListIds(undefined)).toBeUndefined();
		expect(parseLoopsMailingListIds("")).toBeUndefined();
		expect(parseLoopsMailingListIds(" , , ")).toBeUndefined();
	});

	it("parses single and comma-separated mailing list IDs", () => {
		expect(parseLoopsMailingListIds("cm06f5v0e45nf0ml5754o9cix")).toEqual({
			cm06f5v0e45nf0ml5754o9cix: true,
		});
		expect(parseLoopsMailingListIds(" list_a , list_b , ")).toEqual({
			list_a: true,
			list_b: true,
		});
	});
});

describe("withLoopsRetry", () => {
	it("retries on 429 rate-limit and 5xx errors with exponential backoff", async () => {
		const delays: number[] = [];
		let attempts = 0;

		const result = await withLoopsRetry(
			async () => {
				attempts++;
				if (attempts === 1) {
					throw new RateLimitExceededError(10, 0);
				}
				if (attempts === 2) {
					throw new APIError(503, {
						success: false,
						message: "Service unavailable",
					});
				}
				return "ok";
			},
			{
				maxAttempts: 3,
				baseDelayMs: 100,
				random: () => 0,
				sleep: async (ms) => {
					delays.push(ms);
				},
			},
		);

		expect(result).toBe("ok");
		expect(attempts).toBe(3);
		expect(delays).toEqual([100, 200]);
	});

	it("does not retry 4xx client errors or ValidationError", async () => {
		let attempts = 0;

		await expect(
			withLoopsRetry(
				async () => {
					attempts++;
					throw new APIError(400, { success: false, message: "Bad request" });
				},
				{ maxAttempts: 3, baseDelayMs: 0, sleep: async () => {} },
			),
		).rejects.toBeInstanceOf(APIError);
		expect(attempts).toBe(1);

		attempts = 0;
		await expect(
			withLoopsRetry(
				async () => {
					attempts++;
					throw new ValidationError("invalid");
				},
				{ maxAttempts: 3, baseDelayMs: 0, sleep: async () => {} },
			),
		).rejects.toBeInstanceOf(ValidationError);
		expect(attempts).toBe(1);
	});
});

describe("Loops contact API helpers", () => {
	const fetchMock = vi.fn<typeof fetch>();

	beforeEach(() => {
		mockEnv.LOOPS_API_KEY = undefined;
		mockEnv.LOOPS_SIGNUP_MAILING_LIST_ID = undefined;
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("is a graceful no-op when LOOPS_API_KEY is not configured", async () => {
		const res = await upsertLoopsContact({
			email: "alex@example.com",
			userId: "usr_1",
			name: "Alex Chen",
		});

		expect(res).toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("upserts a contact via PUT /v1/contacts/update without forcing subscribed", async () => {
		mockEnv.LOOPS_API_KEY = "loops_test_key";
		fetchMock.mockResolvedValueOnce(
			jsonResponse({ success: true, id: "cct_123" }),
		);

		const result = await upsertLoopsContact(
			{
				email: "  Alex@Example.com ",
				userId: "usr_123",
				name: "Alex Chen",
				source: LOOPS_SIGNUP_SOURCE,
				mailingLists: { list_abc: true },
			},
			{ baseDelayMs: 0, sleep: async () => {} },
		);

		expect(result).toEqual({ success: true, id: "cct_123" });
		expect(fetchMock).toHaveBeenCalledTimes(1);

		const [url, init] = fetchMock.mock.calls[0] ?? [];
		expect(url).toBe("https://app.loops.so/api/v1/contacts/update");
		expect(init?.method).toBe("PUT");
		expect(new Headers(init?.headers).get("Authorization")).toBe(
			"Bearer loops_test_key",
		);

		const body = JSON.parse(String(init?.body));
		expect(body).toEqual({
			email: "alex@example.com",
			userId: "usr_123",
			firstName: "Alex",
			lastName: "Chen",
			source: "signup",
			mailingLists: { list_abc: true },
		});
		expect(body).not.toHaveProperty("subscribed");
	});

	it("retries 429 rate-limit responses when upserting a contact", async () => {
		mockEnv.LOOPS_API_KEY = "loops_test_key";
		fetchMock
			.mockResolvedValueOnce(
				new Response("", {
					status: 429,
					headers: {
						"x-ratelimit-limit": "10",
						"x-ratelimit-remaining": "0",
					},
				}),
			)
			.mockResolvedValueOnce(jsonResponse({ success: true, id: "cct_456" }));

		const result = await upsertLoopsContact(
			{ email: "alex@example.com", userId: "usr_456" },
			{ baseDelayMs: 0, sleep: async () => {} },
		);

		expect(result).toEqual({ success: true, id: "cct_456" });
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("treats 404 as a non-fatal no-op when deleting a missing contact", async () => {
		mockEnv.LOOPS_API_KEY = "loops_test_key";
		fetchMock.mockResolvedValueOnce(
			jsonResponse({ success: false, message: "Contact not found." }, 404),
		);

		const deleted = await deleteLoopsContact(
			{ userId: "usr_missing" },
			{ baseDelayMs: 0, sleep: async () => {} },
		);

		expect(deleted).toBe(false);
		const [url, init] = fetchMock.mock.calls[0] ?? [];
		expect(url).toBe("https://app.loops.so/api/v1/contacts/delete");
		expect(init?.method).toBe("POST");
		expect(JSON.parse(String(init?.body))).toEqual({ userId: "usr_missing" });
	});

	it("syncs signup contact with configured mailing list and omits mailingLists on name updates", async () => {
		mockEnv.LOOPS_API_KEY = "loops_test_key";
		mockEnv.LOOPS_SIGNUP_MAILING_LIST_ID = "list_1, list_2";
		fetchMock
			.mockResolvedValueOnce(jsonResponse({ success: true, id: "cct_1" }))
			.mockResolvedValueOnce(jsonResponse({ success: true, id: "cct_1" }))
			.mockResolvedValueOnce(
				jsonResponse({ success: true, message: "Contact deleted." }),
			);

		const tasks: Promise<unknown>[] = [];
		const ctx = {
			context: {
				runInBackground: (promise: Promise<unknown>) => {
					tasks.push(promise);
				},
			},
		};

		syncSignupContactToLoops(
			{ id: "usr_1", email: "user@example.com", name: "Ada Lovelace" },
			ctx,
		);
		syncUpdatedNameToLoops(
			{ id: "usr_1", email: "user@example.com", name: "Ada" },
			ctx,
		);
		removeDeletedUserFromLoops({ id: "usr_1", email: "user@example.com" });

		await Promise.all(tasks);
		await vi.waitFor(() => {
			expect(fetchMock).toHaveBeenCalledTimes(3);
		});

		const signupBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
		expect(signupBody).toEqual({
			email: "user@example.com",
			userId: "usr_1",
			firstName: "Ada",
			lastName: "Lovelace",
			source: "signup",
			mailingLists: { list_1: true, list_2: true },
		});

		const renameBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
		expect(renameBody).toEqual({
			email: "user@example.com",
			userId: "usr_1",
			firstName: "Ada",
			lastName: null,
		});
		expect(renameBody).not.toHaveProperty("mailingLists");
		expect(renameBody).not.toHaveProperty("source");
		expect(renameBody).not.toHaveProperty("subscribed");
	});
});

describe("Better Auth Loops sync gating", () => {
	it("defers unverified email/password signups when email verification is required", () => {
		expect(
			shouldSyncLoopsContactOnUserCreate({
				emailVerified: false,
				requireEmailVerification: true,
				path: "/sign-up/email",
			}),
		).toBe(false);
	});

	it("syncs immediately for OAuth signups and when email verification is disabled", () => {
		expect(
			shouldSyncLoopsContactOnUserCreate({
				emailVerified: true,
				requireEmailVerification: true,
				path: "/callback/google",
			}),
		).toBe(true);
		expect(
			shouldSyncLoopsContactOnUserCreate({
				emailVerified: false,
				requireEmailVerification: true,
				path: "/callback/apple",
			}),
		).toBe(true);
		expect(
			shouldSyncLoopsContactOnUserCreate({
				emailVerified: false,
				requireEmailVerification: false,
				path: "/sign-up/email",
			}),
		).toBe(true);
	});

	it("only syncs /update-user name edits for eligible users", () => {
		expect(
			shouldSyncLoopsContactOnUserUpdate({
				emailVerified: true,
				requireEmailVerification: true,
				path: "/update-user",
				body: { name: "New Name" },
			}),
		).toBe(true);
		expect(
			shouldSyncLoopsContactOnUserUpdate({
				emailVerified: true,
				requireEmailVerification: true,
				path: "/update-user",
				body: { image: "https://cdn.english.now/avatar.png" },
			}),
		).toBe(false);
		expect(
			shouldSyncLoopsContactOnUserUpdate({
				emailVerified: false,
				requireEmailVerification: true,
				path: "/update-user",
				body: { name: "New Name" },
			}),
		).toBe(false);
		expect(
			shouldSyncLoopsContactOnUserUpdate({
				emailVerified: true,
				requireEmailVerification: true,
				path: "/verify-email",
				body: { name: "New Name" },
			}),
		).toBe(false);
	});

	it("only deletes from Loops when the user was eligible to be synced", () => {
		expect(
			shouldDeleteLoopsContactOnUserDelete({
				emailVerified: true,
				requireEmailVerification: true,
			}),
		).toBe(true);
		expect(
			shouldDeleteLoopsContactOnUserDelete({
				emailVerified: false,
				requireEmailVerification: true,
			}),
		).toBe(false);
		expect(
			shouldDeleteLoopsContactOnUserDelete({
				emailVerified: false,
				requireEmailVerification: false,
			}),
		).toBe(true);
	});

	it("swallows background errors after logging and forwards to runInBackground", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		let backgroundPromise: Promise<unknown> | undefined;

		runAuthBackgroundTask(
			Promise.reject(new Error("Loops down")),
			"test sync",
			{
				context: {
					runInBackground: (promise) => {
						backgroundPromise = promise;
					},
				},
			},
		);

		expect(backgroundPromise).toBeDefined();
		await expect(backgroundPromise).resolves.toBeUndefined();
		expect(errorSpy).toHaveBeenCalledWith(
			"[auth] test sync:",
			expect.any(Error),
		);
		errorSpy.mockRestore();
	});
});
