import type { DbExecutor } from "@english.now/api/services/feature-usage";
import { sql } from "@english.now/db";
import { env } from "@english.now/env/server";
import { type ConnectionOptions, PgBoss } from "pg-boss";

let boss: PgBoss | null = null;

export function getQueue(): PgBoss {
	if (!boss) {
		boss = new PgBoss(env.DATABASE_URL);
		boss.on("error", (error: Error) => {
			console.error("[pg-boss] error:", error);
		});
	}

	return boss;
}

/** Send options that commit or roll back a job together with `tx`. */
export function queueWith(tx: DbExecutor): ConnectionOptions {
	return {
		db: {
			executeSql(text, values = []) {
				// pg-boss writes its own $1 placeholders, and Drizzle numbers them itself.
				const parts = text
					.split(/\$(\d+)/)
					.map((part, index) =>
						index % 2 ? sql`${values[Number(part) - 1]}` : sql.raw(part),
					);
				return tx.execute(sql.join(parts));
			},
		},
	};
}
