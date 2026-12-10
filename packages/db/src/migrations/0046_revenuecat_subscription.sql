CREATE TABLE "revenuecat_subscription" (
	"user_id" text NOT NULL,
	"environment" text NOT NULL,
	"store" text,
	"status" text,
	"current_period_end" timestamp,
	"access_until" timestamp,
	"synced_at" timestamp NOT NULL,
	CONSTRAINT "revenuecat_subscription_user_id_environment_pk" PRIMARY KEY("user_id","environment")
);
--> statement-breakpoint
ALTER TABLE "revenuecat_subscription" ADD CONSTRAINT "revenuecat_subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;