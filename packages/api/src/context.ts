import { auth } from "@english.now/auth";
import type { Context as HonoContext } from "hono";
import { getClientIp } from "./lib/client-ip";

export type CreateContextOptions = {
	context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions) {
	const session = await auth.api.getSession({
		headers: context.req.raw.headers,
	});
	const clientIp = getClientIp((name) => context.req.header(name));
	return {
		session,
		clientIp,
	};
}

export type Context = Awaited<ReturnType<typeof createContext>>;
