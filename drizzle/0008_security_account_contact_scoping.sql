ALTER TABLE "invoices" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "invoices" ALTER COLUMN "status" SET DEFAULT 'draft'::text;--> statement-breakpoint
-- Preserve legacy cancellations as correction documents and journal events
-- before narrowing the stored invoice status enum. The invoice and its
-- snapshot are read only: cancellation remains derived, never rewritten.
DO $legacy_cancelled$
DECLARE
  r RECORD;
  v_original_number text;
  v_original_date date;
  v_total text;
  v_year integer;
  v_sequence integer;
  v_number text;
  v_now timestamptz := now();
  v_reason text := 'Migration 0008 : statut cancelled historique';
BEGIN
  FOR r IN
    SELECT
      i.id,
      i.invoice_number,
      i.issue_date,
      i.total,
      i.created_at,
      s.number AS snapshot_number,
      s.data AS snapshot_data,
      n.number AS note_number,
      n.issued_at AS note_issued_at
    FROM "invoices" i
    LEFT JOIN "invoice_snapshots" s ON s.invoice_id = i.id
    LEFT JOIN "credit_notes" n
      ON n.original_invoice_id = i.id AND n.kind = 'cancellation'
    WHERE i.status = 'cancelled'
    ORDER BY i.issue_date, i.created_at, i.id
  LOOP
    v_number := r.note_number;

    IF v_number IS NULL THEN
      v_original_number := COALESCE(
        r.snapshot_data ->> 'number',
        r.snapshot_number,
        r.invoice_number
      );
      v_original_date := COALESCE(
        (r.snapshot_data ->> 'issueDate')::date,
        r.issue_date
      );
      v_total := COALESCE(r.snapshot_data ->> 'total', r.total::text);
      v_year := extract(year from v_original_date)::integer;

      SELECT GREATEST(
        COALESCE((
          SELECT q.last_number FROM "invoice_sequences" q
          WHERE q.series = 'F' AND q.year = v_year
        ), 0),
        COALESCE((
          SELECT max(s."sequence") FROM "invoice_snapshots" s
          WHERE s.series = 'F' AND s.year = v_year
        ), 0),
        COALESCE((
          SELECT max(n."sequence") FROM "credit_notes" n
          WHERE n.series = 'F' AND n.year = v_year
        ), 0),
        COALESCE((
          SELECT max((substring(i2.invoice_number from '[0-9]+$'))::integer)
          FROM "invoices" i2
          WHERE i2.invoice_number ~ ('^F-' || v_year || '-[0-9]+$')
        ), 0)
      ) + 1 INTO v_sequence;

      INSERT INTO "invoice_sequences" AS q (series, year, last_number, updated_at)
      VALUES ('F', v_year, v_sequence, v_now)
      ON CONFLICT (series, year) DO UPDATE SET
        last_number = GREATEST(q.last_number + 1, EXCLUDED.last_number),
        updated_at = EXCLUDED.updated_at
      RETURNING q.last_number INTO v_sequence;

      v_number := 'F-' || v_year || '-' || lpad(v_sequence::text, 3, '0');

      INSERT INTO "credit_notes" (
        number, series, year, sequence, original_invoice_id,
        original_invoice_number, original_invoice_date, kind, reason,
        total, issued_at, created_at, data
      ) VALUES (
        v_number, 'F', v_year, v_sequence, r.id,
        v_original_number, v_original_date, 'cancellation', v_reason,
        v_total::numeric, v_now, v_now,
        jsonb_build_object(
          'number', v_number,
          'series', 'F',
          'year', v_year,
          'sequence', v_sequence,
          'kind', 'cancellation',
          'issuedAt', to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'reason', v_reason,
          'total', to_char(v_total::numeric, 'FM9999999999999999990.00'),
          'originalInvoice', jsonb_build_object(
            'id', r.id,
            'number', v_original_number,
            'issueDate', to_char(v_original_date, 'YYYY-MM-DD'),
            'document', COALESCE(r.snapshot_data, 'null'::jsonb)
          )
        )
      );
    END IF;

    INSERT INTO "invoice_events" (
      invoice_id, event_type, occurred_at, document_number, detail
    )
    SELECT r.id, 'cancelled', COALESCE(r.note_issued_at, v_now), v_number, v_reason
    WHERE NOT EXISTS (
      SELECT 1 FROM "invoice_events" e
      WHERE e.invoice_id = r.id
        AND e.event_type = 'cancelled'
        AND e.document_number = v_number
    );
  END LOOP;
END;
$legacy_cancelled$;
--> statement-breakpoint
DROP TYPE "public"."invoice_status";--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('draft', 'sent', 'paid', 'overdue');--> statement-breakpoint
ALTER TABLE "invoices" ALTER COLUMN "status" SET DEFAULT 'draft'::"public"."invoice_status";--> statement-breakpoint
ALTER TABLE "invoices" ALTER COLUMN "status" SET DATA TYPE "public"."invoice_status" USING (
  CASE "status" WHEN 'cancelled' THEN 'sent' ELSE "status" END
)::"public"."invoice_status";--> statement-breakpoint
ALTER TABLE "contact_messages" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_contact_messages_user" ON "contact_messages" USING btree ("user_id");
