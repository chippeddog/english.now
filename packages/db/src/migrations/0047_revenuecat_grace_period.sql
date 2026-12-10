ALTER TABLE "revenuecat_subscription" ADD COLUMN "grace_transaction_id" text;--> statement-breakpoint
ALTER TABLE "revenuecat_subscription" ADD COLUMN "grace_period_end" timestamp;