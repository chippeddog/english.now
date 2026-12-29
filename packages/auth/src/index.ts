import { expo } from "@better-auth/expo";
import {
	and,
	db,
	eq,
	inArray,
	subscription,
	userProfile,
} from "@english.now/db";
import * as schema from "@english.now/db/schema/auth";
import { sendLoopsTransactionalEmail } from "@english.now/email";
import { capabilities, env } from "@english.now/env/server";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { runBeforeAccountDelete } from "./account-deletion";
import {
	removeDeletedUserFromLoops,
	shouldDeleteLoopsContactOnUserDelete,
	shouldSyncLoopsContactOnUserCreate,
	shouldSyncLoopsContactOnUserUpdate,
	syncSignupContactToLoops,
	syncUpdatedNameToLoops,
} from "./loops-contact";

const isDevelopment = env.NODE_ENV === "development";
const requireEmailVerification = capabilities.email;

// Paddle keeps billing these, and the subscription row cascades away with the user.
const BILLABLE_SUBSCRIPTION_STATUSES = [
	"active",
	"trialing",
	"past_due",
	"paused",
];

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
				after: async (user, context) => {
					await db
						.insert(userProfile)
						.values({
							id: crypto.randomUUID(),
							userId: user.id as string,
						})
						.onConflictDoNothing({ target: userProfile.userId });

					if (
						shouldSyncLoopsContactOnUserCreate({
							emailVerified: user.emailVerified,
							requireEmailVerification,
							path: context?.path,
						})
					) {
						syncSignupContactToLoops(user, context);
					}
				},
			},
			update: {
				after: async (user, context) => {
					if (
						shouldSyncLoopsContactOnUserUpdate({
							emailVerified: user.emailVerified,
							requireEmailVerification,
							path: context?.path,
							body: context?.body,
						})
					) {
						syncUpdatedNameToLoops(user, context);
					}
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
	user: {
		deleteUser: {
			enabled: true,
			beforeDelete: async (user) => {
				const [billable] = await db
					.select({ id: subscription.id })
					.from(subscription)
					.where(
						and(
							eq(subscription.userId, user.id),
							inArray(subscription.status, BILLABLE_SUBSCRIPTION_STATUSES),
						),
					)
					.limit(1);
				if (billable) {
					throw new APIError("BAD_REQUEST", {
						code: "ACTIVE_SUBSCRIPTION",
						message: "Cancel your subscription before deleting your account.",
					});
				}
				await runBeforeAccountDelete(user.id);
			},
			afterDelete: async (user) => {
				if (
					shouldDeleteLoopsContactOnUserDelete({
						emailVerified: user.emailVerified,
						requireEmailVerification,
					})
				) {
					removeDeletedUserFromLoops(user);
				}
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		// Without an email provider, verification links could never be delivered.
		requireEmailVerification,
		// Keep in sync with the password rules in the web and native auth forms.
		minPasswordLength: 8,
		maxPasswordLength: 128,
		revokeSessionsOnPasswordReset: true,
		sendResetPassword: async ({ user, url, token }) => {
			void sendLoopsTransactionalEmail({
				transactionalId: env.LOOPS_RESET_PASSWORD_TRANSACTIONAL_ID,
				email: user.email,
				dataVariables: {
					resetPasswordUrl: url,
					token,
					...(user.name ? { name: user.name } : {}),
				},
			}).catch((error) => {
				console.error("Failed to send password reset email:", error);
			});
		},
	},
	emailVerification: {
		autoSignInAfterVerification: true,
		afterEmailVerification: async (user) => {
			syncSignupContactToLoops(user);
		},
		sendVerificationEmail: async ({ user, url, token }) => {
			void sendLoopsTransactionalEmail({
				transactionalId: env.LOOPS_VERIFY_EMAIL_TRANSACTIONAL_ID,
				email: user.email,
				dataVariables: {
					verificationUrl: url,
					token,
					...(user.name ? { name: user.name } : {}),
				},
			}).catch((error) => {
				console.error("Failed to send verification email:", error);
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
			"/request-password-reset": {
				window: 60,
				max: 3,
			},
			"/send-verification-email": {
				window: 60,
				max: 3,
			},
			"/reset-password": {
				window: 60,
				max: 5,
			},
			// Polled by web SSR (from Cloudflare egress IPs) and on native app focus; lookups
			// need a valid session cookie, so there is nothing to brute-force here.
			"/get-session": false,
		},
	},
	advanced: {
		ipAddress: {
			// Production traffic is proxied by Cloudflare, so X-Forwarded-For carries the edge
			// hop too and Better Auth would put every client in one shared rate-limit bucket.
			ipAddressHeaders: ["cf-connecting-ip"],
		},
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
