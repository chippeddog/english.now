import { capabilities, env } from "@english.now/env/server";
import { publicProcedure, router } from "../index";

export type PublicCapabilities = {
	googleAuth: boolean;
	appleAuth: boolean;
	billing: boolean;
	paddle: boolean;
	revenueCat: boolean;
	revenueCatEnvironment: "sandbox" | "production" | null;
	emailVerification: boolean;
	pronunciation: boolean;
	liveTranscription: boolean;
};

export function getPublicCapabilities(): PublicCapabilities {
	return {
		googleAuth: capabilities.googleAuth,
		appleAuth: capabilities.appleAuth,
		billing: capabilities.billing,
		paddle: capabilities.paddle,
		revenueCat: capabilities.revenueCat,
		revenueCatEnvironment: capabilities.revenueCat
			? env.REVENUECAT_ENVIRONMENT
			: null,
		emailVerification: capabilities.email,
		pronunciation:
			capabilities.pronunciationAssessment && capabilities.deepgram,
		liveTranscription: capabilities.deepgram,
	};
}

export const metaRouter = router({
	capabilities: publicProcedure.query(() => getPublicCapabilities()),
});
