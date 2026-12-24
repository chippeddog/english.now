import type { IncomingMessage } from "node:http";
import { auth } from "@english.now/auth";
import { env } from "@english.now/env/server";

const LOCAL_DEV_ORIGIN =
	/^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}):\d+$/;

export function isAllowedWebSocketOrigin(origin: string | undefined) {
	// Native apps do not send an Origin header; they still need a valid session.
	if (!origin) return true;
	if (origin === env.CORS_ORIGIN || origin === env.APP_URL) return true;
	return env.NODE_ENV === "development" && LOCAL_DEV_ORIGIN.test(origin);
}

export async function getWebSocketUser(req: IncomingMessage) {
	try {
		const headers = new Headers();
		for (const [key, value] of Object.entries(req.headers)) {
			if (!value) continue;
			if (Array.isArray(value)) {
				const firstValue = value[0];
				if (firstValue) {
					headers.set(key, firstValue);
				}
				continue;
			}
			headers.set(key, value);
		}

		const session = await auth.api.getSession({ headers });
		return session?.user.id;
	} catch {
		return undefined;
	}
}
