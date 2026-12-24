import {
	boolean,
	integer,
	pgTable,
	primaryKey,
	real,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export type BankSourceType =
	| "conversation"
	| "grammar"
	| "journey"
	| "lesson"
	| "pronunciation";

// Activities own the examples. Keep only the schedule and unfinished round here.
export const bankProgress = pgTable(
	"conversation_bank_progress",
	{
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		itemKey: text("item_key").notNull(),
		revision: integer("revision").notNull(),
		sourceId: text("source_id").notNull(),
		focusWeek: text("focus_week"),
		step: integer("step").notNull().default(0),
		missed: boolean("missed").notNull().default(false),
		repetition: integer("repetition").notNull().default(0),
		intervalDays: integer("interval_days").notNull().default(0),
		easeFactor: real("ease_factor").notNull().default(2.5),
		lapses: integer("lapses").notNull().default(0),
		nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
	},
	(table) => [primaryKey({ columns: [table.userId, table.itemKey] })],
);

export type BankProgress = typeof bankProgress.$inferSelect;
