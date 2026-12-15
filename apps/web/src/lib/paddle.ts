import { env } from "@english.now/env/client";
import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import { toast } from "sonner";

let paddleInstance: Paddle | null = null;
let paddlePromise: Promise<Paddle | undefined> | null = null;

export type PaddlePricePreview = {
	priceId: string;
	billingInterval: "day" | "week" | "month" | "year" | null;
	billingFrequency: number | null;
	currencyCode: string;
	total: string;
	totalFormatted: string;
};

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

export async function getPricePreviews(options: {
	priceIds: string[];
	discountId?: string | null;
}): Promise<Record<string, PaddlePricePreview>> {
	const uniquePriceIds = Array.from(new Set(options.priceIds.filter(Boolean)));
	if (uniquePriceIds.length === 0) {
		return {};
	}

	const paddle = await getPaddle();
	if (!paddle) {
		console.error("[Paddle] Failed to initialize Paddle.js");
		return {};
	}

	const response = await paddle.PricePreview({
		items: uniquePriceIds.map((priceId) => ({
			priceId,
			quantity: 1,
		})),
		...(options.discountId ? { discountId: options.discountId } : {}),
	});

	return Object.fromEntries(
		response.data.details.lineItems.flatMap((lineItem) => {
			if (!lineItem.price?.id) {
				return [];
			}

			return [
				[
					lineItem.price.id,
					{
						priceId: lineItem.price.id,
						billingInterval: lineItem.price.billingCycle?.interval ?? null,
						billingFrequency: lineItem.price.billingCycle?.frequency ?? null,
						currencyCode: lineItem.price.unitPrice.currencyCode,
						total: lineItem.totals.total,
						totalFormatted: lineItem.formattedTotals.total,
					},
				] as const,
			];
		}),
	);
}

export async function openCheckout(options: {
	priceId: string;
	email?: string;
}) {
	try {
		const paddle = await getPaddle();
		if (!paddle) throw new Error("Checkout is unavailable.");
		const response = await fetch(`${env.VITE_SERVER_URL}/api/paddle/checkout`, {
			method: "POST",
			credentials: "include",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				priceId: options.priceId,
				environment: env.VITE_PADDLE_ENVIRONMENT,
			}),
		});
		const data = (await response.json()) as {
			transactionId?: string;
			error?: string;
		};
		if (!response.ok || !data.transactionId) {
			throw new Error(data.error ?? "Checkout is unavailable.");
		}

		paddle.Checkout.open({
			transactionId: data.transactionId,
			...(options.email ? { customer: { email: options.email } } : {}),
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
