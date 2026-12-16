ALTER TABLE "conversation_message" ADD COLUMN "channel" text DEFAULT 'messages' NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_message" ADD COLUMN "realtime_item_id" text;--> statement-breakpoint
ALTER TABLE "conversation_session" ADD COLUMN "tutor_id" text;--> statement-breakpoint
ALTER TABLE "conversation_session" ADD COLUMN "voice_limit_seconds" integer;--> statement-breakpoint
ALTER TABLE "conversation_session" ADD COLUMN "voice_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "conversation_session" ADD COLUMN "duration_seconds" integer;--> statement-breakpoint
CREATE INDEX "conversation_message_session_created_idx" ON "conversation_message" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "conversation_session_user_created_idx" ON "conversation_session" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "conversation_message" ADD CONSTRAINT "conversation_message_session_realtime_item" UNIQUE("session_id","realtime_item_id");