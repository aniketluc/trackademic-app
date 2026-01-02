ALTER TYPE "public"."notification_type" ADD VALUE 'post_verified';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'post_rejected';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'new_post_created';--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "rejection_reason" text;