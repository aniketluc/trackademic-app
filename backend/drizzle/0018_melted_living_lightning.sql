ALTER TABLE "posts" ALTER COLUMN "verified_by" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "post_insights" ADD COLUMN "identifiers" jsonb;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "verified_at" timestamp;