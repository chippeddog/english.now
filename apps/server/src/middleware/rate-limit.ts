import { getClientIp } from "@english.now/api/lib/client-ip";
import { db, rateLimits, sql } from "@english.now/db";
import type { MiddlewareHandler } from "hono";

interface RateLimitOptions {
	max: number;
	windowMs: number;
	byIp?: boolean;
}

export async function countRequest(key: string, windowMs: number) {
	const now = Date.now();
	const windowStart = new Date(now - (now % windowMs));

	const result = await db
		.insert(rateLimits)
		.values({ key, windowStart, count: 1 })
		.onConflictDoUpdate({
			target: [rateLimits.key, rateLimits.windowStart],
			set: { count: sql`${rateLimits.count} + 1` },
		})
		.returning({ count: rateLimits.count });

	const count = result[0]?.count ?? 1;

	return { count, retryAfterMs: windowMs - (now % windowMs) };
}

export function rateLimit({
	max,
	windowMs,
	byIp = false,
}: RateLimitOptions): MiddlewareHandler {
	return async (c, next) => {
		const session = c.get("session");
		const identity = byIp
			? `ip:${getClientIp((name) => c.req.header(name))}`
			: session?.user?.id;
		if (!identity) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const key = `${identity}:${c.req.path}`;
		const { count, retryAfterMs } = await countRequest(key, windowMs);

		c.header("X-RateLimit-Limit", String(max));
		c.header("X-RateLimit-Remaining", String(Math.max(0, max - count)));

		if (count > max) {
			c.header("Retry-After", String(Math.ceil(retryAfterMs / 1000)));
			return c.json({ error: "Rate limit exceeded" }, 429);
		}

		return next();
	};
}
