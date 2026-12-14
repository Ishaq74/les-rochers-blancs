-- A failed email delivery is journaled as an event too (ticket 67).
ALTER TYPE "public"."invoice_event_type" ADD VALUE IF NOT EXISTS 'send_failed';
