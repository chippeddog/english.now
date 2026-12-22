import "dotenv/config";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { createPaddlePricing } from "../src/services/paddle-pricing";

// Exercises the real catalog, discount and price preview calls without creating a transaction.
const {
	PADDLE_API_KEY: key,
	PADDLE_ENVIRONMENT = "sandbox",
	PADDLE_PRODUCT_ID,
} = process.env;
if (!key || !["sandbox", "production"].includes(PADDLE_ENVIRONMENT)) {
	throw new Error(
		"Configure PADDLE_API_KEY and PADDLE_ENVIRONMENT in apps/server/.env.",
	);
}
const environment =
	PADDLE_ENVIRONMENT === "production"
		? Environment.production
		: Environment.sandbox;
const paddle = new Paddle(key, { environment });
try {
	const plans = await createPaddlePricing(
		paddle,
		PADDLE_PRODUCT_ID,
	)({
		code: process.env.PADDLE_TEST_CODE,
	});
	console.log(
		`Paddle ${environment} pricing (before entering a billing address)`,
	);
	console.table(
		plans.map(({ key, priceId, totalFormatted, trialDays, discount }) => ({
			plan: key,
			priceId,
			total: totalFormatted,
			trialDays,
			discount: discount?.amountFormatted ?? "—",
		})),
	);
	if (!plans.some((plan) => plan.discount)) {
		console.log(
			'No automatic offers applied. Check the discount restrictions and set {"autoApply":true} in Paddle custom data only for public offers. To test a code, set PADDLE_TEST_CODE.',
		);
	}
} catch (error) {
	console.error(
		`Paddle ${environment} pricing check failed.`,
		error instanceof Error ? error.message : "Unknown error",
	);
	if (
		error &&
		typeof error === "object" &&
		"code" in error &&
		error.code === "forbidden"
	) {
		console.error(
			"Check price.read, discount.read and transaction.read on the Paddle API key.",
		);
	}
	process.exitCode = 1;
}
