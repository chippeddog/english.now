import {
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import type { BankSourceType } from "./mistake-bank";

// Personal content stays with its owner. Re-resolve these references with
// current permissions whenever a learner resumes a lesson.
export type JourneyPlan = {
	scene: string;
	focus: string;
	vocabulary?: { kind: "word" | "phrase"; id: string };
	correction?: {
		sourceType?: BankSourceType;
		sessionId: string;
		sourceId: string;
	};
};

export const journeyProgress = pgTable(
	"journey_progress",
	{
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		lessonKey: text("lesson_key").notNull(),
		plan: jsonb("plan").$type<JourneyPlan>().notNull(),
		step: integer("step").notNull().default(0),
		missed: jsonb("missed").$type<number[]>().notNull().default([]),
		revision: integer("revision").notNull().default(0),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
	},
	(table) => [primaryKey({ columns: [table.userId, table.lessonKey] })],
);
export type JourneyProgress = typeof journeyProgress.$inferSelect;
