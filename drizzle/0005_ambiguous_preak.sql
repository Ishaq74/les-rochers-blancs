CREATE TABLE "pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "page_sections" DROP CONSTRAINT "page_sections_section_key_unique";--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."reservation_type";--> statement-breakpoint
CREATE TYPE "public"."reservation_type" AS ENUM('room', 'restaurant', 'service');--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "type" SET DATA TYPE "public"."reservation_type" USING "type"::"public"."reservation_type";--> statement-breakpoint
ALTER TABLE "restaurant_menus" ALTER COLUMN "price" SET DATA TYPE numeric(10, 2);--> statement-breakpoint
ALTER TABLE "page_sections" ADD COLUMN "page_slug" text DEFAULT 'accueil' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "page_sections_slug_key" ON "page_sections" USING btree ("page_slug","section_key");