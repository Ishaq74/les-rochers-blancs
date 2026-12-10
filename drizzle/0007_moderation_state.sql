CREATE TYPE "public"."moderation_state" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "moderation_state" "public"."moderation_state" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
UPDATE "comments" SET "moderation_state" = CASE WHEN "is_approved" THEN 'approved'::"public"."moderation_state" WHEN "is_rejected" THEN 'rejected'::"public"."moderation_state" ELSE 'pending'::"public"."moderation_state" END;--> statement-breakpoint
DROP INDEX IF EXISTS "idx_comments_post";--> statement-breakpoint
ALTER TABLE "comments" DROP COLUMN "is_approved";--> statement-breakpoint
ALTER TABLE "comments" DROP COLUMN "is_rejected";--> statement-breakpoint
CREATE INDEX "idx_comments_post" ON "comments" USING btree ("post_id", "moderation_state");
