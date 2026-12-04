CREATE INDEX `salon_load_date_time` ON `salon_load` (`date`,`time`);
--> statement-breakpoint
CREATE TRIGGER salon_load_capacity_insert BEFORE INSERT ON salon_load
WHEN NEW.places + COALESCE((SELECT SUM(places) FROM salon_load WHERE date=NEW.date AND time=NEW.time),0) + (SELECT COUNT(*) FROM occupied WHERE date=NEW.date AND time=NEW.time) > 3
BEGIN
  SELECT RAISE(ABORT, 'SALON_CAPACITY_EXCEEDED');
END;
--> statement-breakpoint
CREATE TRIGGER salon_load_capacity_update BEFORE UPDATE ON salon_load
WHEN NEW.places + COALESCE((SELECT SUM(places) FROM salon_load WHERE date=NEW.date AND time=NEW.time AND NOT (booking=OLD.booking AND date=OLD.date AND time=OLD.time)),0) + (SELECT COUNT(*) FROM occupied WHERE date=NEW.date AND time=NEW.time) > 3
BEGIN
  SELECT RAISE(ABORT, 'SALON_CAPACITY_EXCEEDED');
END;
--> statement-breakpoint
CREATE TRIGGER occupied_capacity_insert BEFORE INSERT ON occupied
WHEN 1 + (SELECT COUNT(*) FROM occupied WHERE date=NEW.date AND time=NEW.time) + COALESCE((SELECT SUM(places) FROM salon_load WHERE date=NEW.date AND time=NEW.time),0) > 3
BEGIN
  SELECT RAISE(ABORT, 'SALON_CAPACITY_EXCEEDED');
END;
--> statement-breakpoint
CREATE TRIGGER occupied_capacity_update BEFORE UPDATE ON occupied
WHEN 1 + (SELECT COUNT(*) FROM occupied WHERE date=NEW.date AND time=NEW.time AND NOT (master=OLD.master AND date=OLD.date AND time=OLD.time)) + COALESCE((SELECT SUM(places) FROM salon_load WHERE date=NEW.date AND time=NEW.time),0) > 3
BEGIN
  SELECT RAISE(ABORT, 'SALON_CAPACITY_EXCEEDED');
END;
