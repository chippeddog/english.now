import { readFile } from "node:fs/promises";
import path from "node:path";
import {
	getStorageAreaForPrefix,
	resolveLocalStoragePath,
} from "@english.now/api/lib/storage";
import { Hono } from "hono";

const CONTENT_TYPES: Record<string, string> = {
	".mp3": "audio/mpeg",
	".mp4": "audio/mp4",
	".webm": "audio/webm",
	".ogg": "audio/ogg",
	".wav": "audio/wav",
	".aac": "audio/aac",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
};

/** Players ask for part of a file to jump ahead. Safari won't play without it. */
function byteRange(header: string | undefined, size: number) {
	const [, from, to] = header?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
	if (!from && !to) return;
	const start = from ? Number(from) : Math.max(0, size - Number(to));
	const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
	return start <= end ? { start, end } : undefined;
}

/** Serves files from local disk storage, used when R2 is not configured. */
const files = new Hono();

files.get("/:prefix/*", async (c) => {
	const prefix = c.req.param("prefix");
	if (!getStorageAreaForPrefix(prefix)) {
		return c.notFound();
	}

	const fullPath = decodeURIComponent(new URL(c.req.url).pathname);
	const key = fullPath.slice(
		fullPath.indexOf(`/${prefix}/`) + prefix.length + 2,
	);

	let filePath: string;
	try {
		filePath = resolveLocalStoragePath(prefix, key);
	} catch {
		return c.notFound();
	}

	const contentType = CONTENT_TYPES[path.extname(filePath).toLowerCase()];
	if (!contentType) {
		return c.notFound();
	}

	try {
		const data = new Uint8Array(await readFile(filePath));
		const headers = {
			"Content-Type": contentType,
			"Cache-Control": "private, max-age=3600",
			"X-Content-Type-Options": "nosniff",
			"Accept-Ranges": "bytes",
		};
		const range = byteRange(c.req.header("Range"), data.length);
		if (!range) return c.body(data, 200, headers);
		return c.body(data.slice(range.start, range.end + 1), 206, {
			...headers,
			"Content-Range": `bytes ${range.start}-${range.end}/${data.length}`,
		});
	} catch {
		return c.notFound();
	}
});

export default files;
