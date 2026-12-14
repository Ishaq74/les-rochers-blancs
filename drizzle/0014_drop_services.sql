DROP TABLE IF EXISTS "service_review_helpful_votes" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "service_reviews" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "service_translations" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "services" CASCADE;--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE IF EXISTS "public"."reservation_type";--> statement-breakpoint
CREATE TYPE "public"."reservation_type" AS ENUM('room', 'restaurant');--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "type" SET DATA TYPE "public"."reservation_type" USING "type"::"public"."reservation_type";
