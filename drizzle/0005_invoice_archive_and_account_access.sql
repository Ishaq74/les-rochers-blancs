CREATE TYPE "public"."account_document_access_outcome" AS ENUM('granted', 'denied');--> statement-breakpoint
CREATE TYPE "public"."invoice_archive_state" AS ENUM('active', 'intermediate_archive');--> statement-breakpoint
CREATE TABLE "account_document_accesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" text NOT NULL,
	"customer_id" uuid,
	"invoice_id" uuid NOT NULL,
	"outcome" "account_document_access_outcome" NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_archive" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"retention_until" date NOT NULL,
	"retention_years" integer DEFAULT 10 NOT NULL,
	"archive_state" "invoice_archive_state" DEFAULT 'active' NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_archive" ADD CONSTRAINT "invoice_archive_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_account_document_accesses_account" ON "account_document_accesses" USING btree ("account_id","occurred_at");--> statement-breakpoint
CREATE INDEX "idx_account_document_accesses_invoice" ON "account_document_accesses" USING btree ("invoice_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invoice_archive_invoice" ON "invoice_archive" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "idx_invoice_archive_state" ON "invoice_archive" USING btree ("archive_state");