BEGIN;

ALTER TABLE "events" RENAME COLUMN "start_time" TO "starts_at";
ALTER TABLE "events" RENAME COLUMN "price_in_cents" TO "price_cents";
ALTER TABLE "bookings" RENAME COLUMN "total_price_in_cents" TO "total_price_cents";

ALTER TABLE "events"
    ADD CONSTRAINT "events_price_cents_nonnegative" CHECK ("price_cents" >= 0);

ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_total_price_cents_nonnegative" CHECK ("total_price_cents" >= 0);

CREATE INDEX "events_starts_at_idx" ON "events" ("starts_at");
CREATE INDEX "events_category_idx" ON "events" ("category");

-- The initial migration already provides these two indexes.
CREATE INDEX IF NOT EXISTS "bookings_user_id_idx" ON "bookings" ("user_id");
CREATE INDEX IF NOT EXISTS "bookings_event_id_idx" ON "bookings" ("event_id");

COMMIT;
