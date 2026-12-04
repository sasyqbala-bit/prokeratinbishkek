-- New Vercel/Neon database. Existing D1 data is not copied by this migration.
-- Explicit markers allow HTTP prepared queries without splitting function bodies.
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL
);
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS bookings (
  id text PRIMARY KEY,
  master text NOT NULL,
  service text NOT NULL,
  date text NOT NULL,
  time text NOT NULL,
  duration integer NOT NULL,
  name text NOT NULL,
  phone text NOT NULL,
  comment text NOT NULL,
  status text NOT NULL,
  notified integer NOT NULL DEFAULT 0,
  created text NOT NULL
);
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS occupied (
  master text NOT NULL,
  date text NOT NULL,
  time text NOT NULL,
  booking text NOT NULL,
  PRIMARY KEY(master, date, time)
);
-- statement-breakpoint
CREATE INDEX IF NOT EXISTS occupied_date_time ON occupied(date, time);
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL
);
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS salon_load (
  booking text NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  date text NOT NULL,
  time text NOT NULL,
  places integer NOT NULL DEFAULT 1,
  PRIMARY KEY(booking, date, time),
  CONSTRAINT salon_load_places_range CHECK(places BETWEEN 1 AND 3)
);
-- statement-breakpoint
CREATE INDEX IF NOT EXISTS salon_load_date_time ON salon_load(date, time);
-- statement-breakpoint
CREATE OR REPLACE FUNCTION check_salon_load_capacity() RETURNS trigger
LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  used_places bigint;
BEGIN
  -- Shared by reservations and both occupancy tables. VOLATILE queries take a
  -- fresh READ COMMITTED snapshot after waiting for the previous writer.
  PERFORM pg_advisory_xact_lock(hashtextextended('booking-date:' || NEW.date, 0));
  SELECT COALESCE(SUM(l.places), 0) INTO used_places
  FROM salon_load AS l
  WHERE l.date = NEW.date AND l.time = NEW.time
    AND NOT (TG_OP = 'UPDATE' AND l.booking = OLD.booking AND l.date = OLD.date AND l.time = OLD.time);
  used_places := used_places + (
    SELECT COUNT(*) FROM occupied AS o WHERE o.date = NEW.date AND o.time = NEW.time
  );
  IF used_places + NEW.places > 3 THEN
    RAISE EXCEPTION 'SALON_CAPACITY_EXCEEDED' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
-- statement-breakpoint
DROP TRIGGER IF EXISTS salon_load_capacity ON salon_load;
-- statement-breakpoint
CREATE TRIGGER salon_load_capacity BEFORE INSERT OR UPDATE ON salon_load
FOR EACH ROW EXECUTE FUNCTION check_salon_load_capacity();
-- statement-breakpoint
CREATE OR REPLACE FUNCTION check_occupied_capacity() RETURNS trigger
LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  used_places bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('booking-date:' || NEW.date, 0));
  SELECT COUNT(*) INTO used_places
  FROM occupied AS o
  WHERE o.date = NEW.date AND o.time = NEW.time
    AND NOT (TG_OP = 'UPDATE' AND o.master = OLD.master AND o.date = OLD.date AND o.time = OLD.time);
  used_places := used_places + (
    SELECT COALESCE(SUM(l.places), 0) FROM salon_load AS l WHERE l.date = NEW.date AND l.time = NEW.time
  );
  IF used_places + 1 > 3 THEN
    RAISE EXCEPTION 'SALON_CAPACITY_EXCEEDED' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
-- statement-breakpoint
DROP TRIGGER IF EXISTS occupied_capacity ON occupied;
-- statement-breakpoint
CREATE TRIGGER occupied_capacity BEFORE INSERT OR UPDATE ON occupied
FOR EACH ROW EXECUTE FUNCTION check_occupied_capacity();
-- statement-breakpoint
CREATE OR REPLACE FUNCTION reserve_booking(
  p_id text,
  p_service text,
  p_date text,
  p_time text,
  p_name text,
  p_phone text,
  p_comment text,
  p_created text
) RETURNS jsonb
LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  prior bookings%ROWTYPE;
  slot_times text[];
BEGIN
  -- Serialize retries by ID even if two payloads specify different dates.
  -- Always take the ID lock before the date lock to keep lock ordering stable.
  PERFORM pg_advisory_xact_lock(hashtextextended('booking-id:' || p_id, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('booking-date:' || p_date, 0));
  SELECT * INTO prior FROM bookings WHERE id = p_id;
  IF FOUND THEN
    IF prior.service IS DISTINCT FROM p_service OR prior.date IS DISTINCT FROM p_date
      OR prior.time IS DISTINCT FROM p_time OR prior.name IS DISTINCT FROM p_name
      OR prior.phone IS DISTINCT FROM p_phone OR prior.comment IS DISTINCT FROM p_comment
      OR prior.status = 'cancelled' THEN
      RETURN jsonb_build_object('kind', 'conflict');
    END IF;
    RETURN jsonb_build_object('kind', 'replay', 'booking', to_jsonb(prior));
  END IF;

  slot_times := ARRAY(
    SELECT to_char(date '2000-01-01' + p_time::time + make_interval(mins => step * 30), 'HH24:MI')
    FROM generate_series(0, 5) AS series(step) ORDER BY step
  );
  IF EXISTS (
    SELECT 1 FROM unnest(slot_times) AS slots(slot_time)
    WHERE (
      SELECT COALESCE(SUM(l.places), 0) FROM salon_load AS l WHERE l.date = p_date AND l.time = slots.slot_time
    ) + (
      SELECT COUNT(*) FROM occupied AS o WHERE o.date = p_date AND o.time = slots.slot_time
    ) >= 3
  ) THEN
    RETURN jsonb_build_object('kind', 'capacity');
  END IF;

  INSERT INTO bookings(id, master, service, date, time, duration, name, phone, comment, status, notified, created)
  VALUES(p_id, 'Без выбора мастера', p_service, p_date, p_time, 180, p_name, p_phone, p_comment, 'pending', 0, p_created)
  RETURNING * INTO prior;
  INSERT INTO salon_load(booking, date, time, places)
  SELECT p_id, p_date, slot_time, 1 FROM unnest(slot_times) AS slots(slot_time);
  RETURN jsonb_build_object('kind', 'created', 'booking', to_jsonb(prior));
END;
$$;
