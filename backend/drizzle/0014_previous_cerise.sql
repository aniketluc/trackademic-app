ALTER TABLE "users" ADD COLUMN "academic_role" varchar(50) DEFAULT 'student';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "headline" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bio" text;