import {
	checkoutQuote,
	type PaddlePlan,
} from "@english.now/api/services/paddle-pricing";
import { env } from "@english.now/env/client";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

let paddleInstance: Paddle | null = null;
let paddlePromise: Promise<Paddle | undefined> | null = null;

/**
 * Initialize and return the Paddle.js instance.
 * Reuses the same promise/instance across calls.
 */
export async function getPaddle(): Promise<Paddle | undefined> {
	if (paddleInstance) return paddleInstance;

	const {
		VITE_PADDLE_CLIENT_TOKEN: token,
		VITE_PADDLE_ENVIRONMENT: environment,
	} = env;
	if (!token) {
		return undefined;
	}
	const expectedPrefix = environment === "sandbox" ? "test_" : "live_";
	if (!token.startsWith(expectedPrefix)) {
		throw new Error(
			`Paddle checkout is unavailable. The client token does not match the ${environment} environment.`,
		);
	}

	if (!paddlePromise) {
		paddlePromise = initializePaddle({ environment, token });
	}

	try {
		const instance = await paddlePromise;
		if (instance) paddleInstance = instance;
		return instance;
	} finally {
		paddlePromise = null;
	}
}

const environment = env.VITE_PADDLE_ENVIRONMENT;

async function request<T>(path: string, body?: object): Promise<T> {
	const response = await fetch(
		`${env.VITE_SERVER_URL}/api/paddle/${path}`,
		body
			? {
					method: "POST",
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ environment, ...body }),
				}
			: {},
	);
	const data = await response.json().catch(() => null);
	if (!response.ok || !data)
		throw new Error(data?.error ?? "Paddle is temporarily unavailable.");
	return data;
}

async function getPaddlePlans() {
	const { plans } = await request<{ plans: PaddlePlan[] }>(
		`prices?environment=${environment}`,
	);
	if (!plans?.length) throw new Error("There are no plans available.");
	return plans;
}

export function usePaddlePlans(enabled = true) {
	return useQuery({
		queryKey: ["paddle-prices", environment],
		queryFn: getPaddlePlans,
		meta: { inlineError: true },
		enabled: enabled && typeof window !== "undefined",
		staleTime: 30_000,
		retry: false,
	});
}

export async function openCheckout(plan: PaddlePlan, email: string) {
	try {
		const paddle = await getPaddle();
		if (!paddle) throw new Error("Checkout is unavailable.");
		const { transactionId } = await request<{ transactionId: string }>(
			"checkout",
			{
				...checkoutQuote(plan),
				code: plan.discount?.code ?? undefined,
			},
		);
		if (!transactionId) throw new Error("Checkout is unavailable.");
		paddle.Checkout.open({
			transactionId,
			customer: { email },
			settings: {
				showAddDiscounts: true,
				displayMode: "overlay",
				theme: "light",
				successUrl: `${window.location.origin}/dashboard?paddle=true`,
			},
		});
		return true;
	} catch (error) {
		toast.error(
			error instanceof Error ? error.message : "Couldn't open checkout.",
		);
		return false;
	}
}
