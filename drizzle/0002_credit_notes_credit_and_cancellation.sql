CREATE TYPE "public"."credit_note_kind" AS ENUM('credit', 'cancellation');--> statement-breakpoint
CREATE TABLE "credit_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"series" text NOT NULL,
	"year" integer NOT NULL,
	"sequence" integer NOT NULL,
	"original_invoice_id" uuid NOT NULL,
	"original_invoice_number" text NOT NULL,
	"original_invoice_date" date NOT NULL,
	"kind" "credit_note_kind" NOT NULL,
	"reason" text,
	"total" numeric DEFAULT '0' NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "credit_notes_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_original_invoice_id_invoices_id_fk" FOREIGN KEY ("original_invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_credit_notes_original_invoice" ON "credit_notes" USING btree ("original_invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_credit_notes_one_cancellation" ON "credit_notes" USING btree ("original_invoice_id") WHERE "credit_notes"."kind" = 'cancellation';