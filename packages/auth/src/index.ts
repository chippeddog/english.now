import { expo } from "@better-auth/expo";
import { db, userProfile } from "@english.now/db";
import * as schema from "@english.now/db/schema/auth";
import { sendEmail } from "@english.now/email";
import { capabilities, env } from "@english.now/env/server";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

const isDevelopment = env.NODE_ENV === "development";

const socialProviders: BetterAuthOptions["socialProviders"] = {};

if (
	capabilities.googleAuth &&
	env.GOOGLE_CLIENT_ID &&
	env.GOOGLE_CLIENT_SECRET
) {
	socialProviders.google = {
		clientId: env.GOOGLE_CLIENT_ID,
		clientSecret: env.GOOGLE_CLIENT_SECRET,
	};
}

if (capabilities.appleAuth && env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET) {
	socialProviders.apple = {
		clientId: env.APPLE_CLIENT_ID,
		clientSecret: env.APPLE_CLIENT_SECRET,
		appBundleIdentifier: env.APPLE_APP_BUNDLE_IDENTIFIER,
		// ID tokens from the web Services ID and from the native iOS app carry different audiences.
		audience: [env.APPLE_CLIENT_ID, env.APPLE_APP_BUNDLE_IDENTIFIER].filter(
			(value): value is string => !!value,
		),
	};
}

export const auth = betterAuth<BetterAuthOptions>({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: schema,
	}),
	databaseHooks: {
		user: {
			create: {
				after: async (user) => {
					await db
						.insert(userProfile)
						.values({
							id: crypto.randomUUID(),
							userId: user.id as string,
						})
						.onConflictDoNothing({ target: userProfile.userId });
				},
			},
		},
	},
	trustedOrigins: [
		env.CORS_ORIGIN,
		env.BETTER_AUTH_URL,
		...(env.APP_URL ? [env.APP_URL] : []),
		"englishnow://",
		"https://appleid.apple.com",
		...(isDevelopment
			? [
					"exp://",
					"http://localhost:*",
					"http://127.0.0.1:*",
					"http://192.168.*.*:*",
					"http://10.*.*.*:*",
				]
			: []),
	],
	emailAndPassword: {
		enabled: true,
		// Without an email provider, verification links could never be delivered.
		requireEmailVerification: capabilities.email,
		sendResetPassword: async ({ user, url }) => {
			void sendEmail({
				to: user.email,
				templateId: env.AUTOSEND_RESET_PASSWORD_TEMPLATE_ID,
				dynamicData: {
					url,
					name: user.name,
				},
			});
		},
	},
	emailVerification: {
		autoSignInAfterVerification: true,
		sendVerificationEmail: async ({ user, url }) => {
			void sendEmail({
				to: user.email,
				templateId: env.AUTOSEND_VERIFY_EMAIL_TEMPLATE_ID,
				dynamicData: {
					url,
					name: user.name,
				},
			});
		},
	},
	socialProviders,
	rateLimit: {
		enabled: true,
		window: 60,
		max: 100,
		storage: "database",
		customRules: {
			"/sign-in/email": {
				window: 10,
				max: 3,
			},
			"/sign-up/email": {
				window: 10,
				max: 3,
			},
			"/forget-password": {
				window: 60,
				max: 3,
			},
		},
	},
	advanced: {
		defaultCookieAttributes: {
			sameSite: "lax",
			// Browsers drop Secure cookies over plain http on LAN IPs (only localhost is exempt).
			secure: !isDevelopment,
			httpOnly: true,
		},
		crossSubDomainCookies: {
			// Browsers reject a parent-domain cookie set from localhost, which breaks local sessions.
			enabled: env.NODE_ENV === "production" && !!env.COOKIE_DOMAIN,
			domain: env.COOKIE_DOMAIN,
		},
	},
	plugins: [expo()],
});
