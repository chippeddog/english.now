CREATE TABLE "conversation_bank_progress" (
	"user_id" text NOT NULL,
	"item_key" text NOT NULL,
	"revision" integer NOT NULL,
	"source_id" text NOT NULL,
	"focus_week" text,
	"step" integer DEFAULT 0 NOT NULL,
	"missed" boolean DEFAULT false NOT NULL,
	"repetition" integer DEFAULT 0 NOT NULL,
	"interval_days" integer DEFAULT 0 NOT NULL,
	"ease_factor" real DEFAULT 2.5 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"next_review_at" timestamp with time zone,
	CONSTRAINT "conversation_bank_progress_user_id_item_key_pk" PRIMARY KEY("user_id","item_key")
);
--> statement-breakpoint
ALTER TABLE "conversation_bank_progress" ADD CONSTRAINT "conversation_bank_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;