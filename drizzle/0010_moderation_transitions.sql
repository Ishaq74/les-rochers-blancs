CREATE OR REPLACE FUNCTION enforce_moderation_transition() RETURNS trigger AS $$
BEGIN
  IF NEW.moderation_state IS DISTINCT FROM OLD.moderation_state THEN
    IF NOT (
      (OLD.moderation_state = 'pending' AND NEW.moderation_state IN ('approved', 'rejected')) OR
      (OLD.moderation_state = 'approved' AND NEW.moderation_state = 'rejected') OR
      (OLD.moderation_state = 'rejected' AND NEW.moderation_state = 'approved')
    ) THEN
      RAISE EXCEPTION 'Invalid moderation transition from % to %', OLD.moderation_state, NEW.moderation_state;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER comments_moderation_transition BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION enforce_moderation_transition();--> statement-breakpoint
CREATE TRIGGER post_reviews_moderation_transition BEFORE UPDATE ON post_reviews FOR EACH ROW EXECUTE FUNCTION enforce_moderation_transition();--> statement-breakpoint
CREATE TRIGGER service_reviews_moderation_transition BEFORE UPDATE ON service_reviews FOR EACH ROW EXECUTE FUNCTION enforce_moderation_transition();
