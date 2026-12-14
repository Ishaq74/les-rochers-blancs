CREATE TYPE "public"."invoice_event_type" AS ENUM('issued', 'credit_note', 'cancelled', 'sent');--> statement-breakpoint
CREATE TABLE "invoice_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"event_type" "invoice_event_type" NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"document_number" text NOT NULL,
	"detail" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_events" ADD CONSTRAINT "invoice_events_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_invoice_events_invoice" ON "invoice_events" USING btree ("invoice_id","occurred_at");
--> statement-breakpoint
-- A journal event is append-only: no UPDATE and no DELETE, even bypassing the app.
CREATE OR REPLACE FUNCTION "assert_invoice_event_immutable"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'invoice event is immutable';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "invoice_events_immutable" BEFORE UPDATE OR DELETE ON "invoice_events" FOR EACH ROW EXECUTE FUNCTION "assert_invoice_event_immutable"();