CREATE TABLE "invoice_sequences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"series" text DEFAULT 'F' NOT NULL,
	"year" integer NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"schema_version" integer DEFAULT 1 NOT NULL,
	"series" text NOT NULL,
	"year" integer NOT NULL,
	"sequence" integer NOT NULL,
	"number" text NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_items" ADD COLUMN "tax_rate" numeric DEFAULT '20' NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_items" ADD COLUMN "tax_rate" numeric DEFAULT '20' NOT NULL;--> statement-breakpoint
ALTER TABLE "invoice_snapshots" ADD CONSTRAINT "invoice_snapshots_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invoice_sequences_series_year" ON "invoice_sequences" USING btree ("series","year");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invoice_snapshots_invoice" ON "invoice_snapshots" USING btree ("invoice_id");
--> statement-breakpoint
-- An issued invoice is frozen at the storage boundary as well as in the domain.
CREATE OR REPLACE FUNCTION "assert_invoice_mutable"() RETURNS trigger AS $$
BEGIN
  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'issued invoice is immutable';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "invoices_issued_immutable" BEFORE UPDATE OR DELETE ON "invoices" FOR EACH ROW EXECUTE FUNCTION "assert_invoice_mutable"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "assert_snapshot_immutable"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'invoice snapshot is immutable';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "invoice_snapshots_immutable" BEFORE UPDATE OR DELETE ON "invoice_snapshots" FOR EACH ROW EXECUTE FUNCTION "assert_snapshot_immutable"();