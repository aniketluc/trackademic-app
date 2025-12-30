CREATE TABLE "post_insights" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"summary" text,
	"insights" jsonb,
	"status" text DEFAULT 'pending',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "post_insights_post_id_unique" UNIQUE("post_id")
);
--> statement-breakpoint
ALTER TABLE "post_insights" ADD CONSTRAINT "post_insights_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;