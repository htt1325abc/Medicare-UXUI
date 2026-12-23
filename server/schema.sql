CREATE TABLE IF NOT EXISTS accounts (
 id serial PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL, phone text DEFAULT '',
 role text NOT NULL CHECK(role in ('patient','doctor','admin')), password text NOT NULL, active boolean DEFAULT true,
 info jsonb NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions (
 token text PRIMARY KEY, owner int REFERENCES accounts, expires timestamptz DEFAULT now()+interval '7 days');
CREATE TABLE IF NOT EXISTS specialties (id serial PRIMARY KEY, name text UNIQUE NOT NULL, active boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS doctors (
 id int PRIMARY KEY REFERENCES accounts, specialty int REFERENCES specialties, fee int NOT NULL CHECK(fee>=0),
 years int DEFAULT 5, photo int DEFAULT 0, rating numeric DEFAULT 4.8, bio text DEFAULT '', visible boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS doctor_photos (
 doctor int PRIMARY KEY REFERENCES doctors ON DELETE CASCADE,
 version text UNIQUE NOT NULL, jpeg bytea NOT NULL);
ALTER TABLE doctor_photos ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS slots (
 id serial PRIMARY KEY, doctor int REFERENCES doctors NOT NULL, day text NOT NULL CHECK(day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 hour text NOT NULL CHECK(hour ~ '^([01][0-9]|2[0-3]):(00|30)$'), enabled boolean DEFAULT true, UNIQUE(doctor,day,hour));
CREATE TABLE IF NOT EXISTS appointments (
 id serial PRIMARY KEY, slot int REFERENCES slots NOT NULL, patient int REFERENCES accounts NOT NULL, booked_by int REFERENCES accounts,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('held','pending','confirmed','completed','rejected','cancelled','expired')),
 symptoms text DEFAULT '', reason text DEFAULT '', fee int NOT NULL, method text DEFAULT 'counter', payment text DEFAULT 'unpaid'
 CHECK(payment IN ('unpaid','paid','refund_pending','refunded','failed')), expires timestamptz, created timestamptz DEFAULT now(), request_id text UNIQUE);
CREATE UNIQUE INDEX IF NOT EXISTS booked_once ON appointments(slot) WHERE status IN ('held','pending','confirmed','completed');
CREATE TABLE IF NOT EXISTS events (id serial PRIMARY KEY, appointment int REFERENCES appointments, actor int REFERENCES accounts, action text NOT NULL, created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS encounters (id serial PRIMARY KEY, appointment int UNIQUE REFERENCES appointments, diagnosis text NOT NULL, notes text NOT NULL, drugs jsonb DEFAULT '[]', follow_up text DEFAULT '', created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS messages (id serial PRIMARY KEY, sender int REFERENCES accounts, recipient int REFERENCES accounts, content text, attachment jsonb, created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS notifications (id serial PRIMARY KEY, owner int REFERENCES accounts, title text, body text, appointment int REFERENCES appointments, seen boolean DEFAULT false, created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS personal (id serial PRIMARY KEY, owner int REFERENCES accounts, kind text NOT NULL, content jsonb NOT NULL, created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS promos (id serial PRIMARY KEY, code text UNIQUE NOT NULL, percent int CHECK(percent BETWEEN 1 AND 100), active boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS reviews (id serial PRIMARY KEY, owner int REFERENCES accounts, score int CHECK(score BETWEEN 1 AND 5), content text, reply text DEFAULT '', created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS reports (id serial PRIMARY KEY, owner int REFERENCES accounts, title text, content text, created timestamptz DEFAULT now());
-- V3.0 clinic arrival queue. These tables are additive so existing V2 appointments remain readable.
CREATE TABLE IF NOT EXISTS rooms (
 id serial PRIMARY KEY, code text UNIQUE NOT NULL, name text NOT NULL, doctor int REFERENCES doctors,
 active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS visit_queue (
 id serial PRIMARY KEY, appointment int UNIQUE NOT NULL REFERENCES appointments,
 room int NOT NULL REFERENCES rooms, visit_day text NOT NULL CHECK(visit_day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 queue_no int NOT NULL CHECK(queue_no > 0), state text NOT NULL DEFAULT 'waiting'
   CHECK(state IN ('waiting','called','skipped','in_progress','done','no_show','withdrawn')),
 arrived timestamptz NOT NULL DEFAULT now(), called timestamptz, started timestamptz, finished timestamptz,
 reason text DEFAULT '', version int NOT NULL DEFAULT 1, created timestamptz NOT NULL DEFAULT now(),
 UNIQUE(room, visit_day, queue_no)
);
CREATE INDEX IF NOT EXISTS visit_queue_day ON visit_queue(visit_day, room, queue_no);
-- This schema is server-only. No direct client grants when installed in a Supabase project.
DO $$ DECLARE t text;
BEGIN
FOREACH t IN ARRAY ARRAY['accounts','sessions','specialties','doctors','slots','appointments','events','encounters','messages','notifications','personal','promos','reviews','reports','rooms','visit_queue'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
END LOOP;
END $$;
ALTER TABLE encounters ADD COLUMN IF NOT EXISTS lab text DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS unique_phone ON accounts(phone) WHERE phone<>'';
-- Keep the account responsible for booking distinct from the person receiving care.
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS family_id int REFERENCES personal(id);
ALTER TABLE personal ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS appointments_family ON appointments(family_id) WHERE family_id IS NOT NULL;

ALTER TABLE events ADD COLUMN IF NOT EXISTS detail text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS request_key text;
CREATE UNIQUE INDEX IF NOT EXISTS event_request ON events(actor,request_key) WHERE request_key IS NOT NULL;
ALTER TABLE slots ADD COLUMN IF NOT EXISTS room_id int REFERENCES rooms;
ALTER TABLE visit_queue ALTER COLUMN queue_no DROP NOT NULL;
ALTER TABLE visit_queue ALTER COLUMN arrived DROP NOT NULL;
ALTER TABLE visit_queue ADD COLUMN IF NOT EXISTS doctor int REFERENCES doctors;
UPDATE visit_queue q SET doctor=s.doctor FROM appointments a JOIN slots s ON s.id=a.slot
 WHERE q.appointment=a.id AND q.doctor IS NULL;
ALTER TABLE visit_queue ALTER COLUMN doctor SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS busy_room ON visit_queue(room) WHERE state IN ('called','in_progress');
CREATE UNIQUE INDEX IF NOT EXISTS busy_doctor ON visit_queue(doctor) WHERE state IN ('called','in_progress');

-- Dedicated default room for each practitioner, including V2 doctors and new accounts.
CREATE OR REPLACE FUNCTION assign_clinic_room() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.room_id IS NULL THEN
    SELECT id INTO NEW.room_id FROM rooms WHERE doctor=NEW.doctor AND active ORDER BY id LIMIT 1;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER default_room BEFORE INSERT ON slots
 FOR EACH ROW EXECUTE FUNCTION assign_clinic_room();

-- Follow-up dates are explicit. Never parse legacy encounter text.
CREATE TABLE IF NOT EXISTS follow_ups (
 origin int PRIMARY KEY REFERENCES encounters(appointment), starts text NOT NULL, ends text NOT NULL CHECK(ends>=starts)
);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS follow_id int REFERENCES follow_ups(origin);
CREATE UNIQUE INDEX IF NOT EXISTS active_follow ON appointments(follow_id)
 WHERE follow_id IS NOT NULL AND status IN ('held','pending','confirmed','completed');
CREATE TABLE IF NOT EXISTS reminder_plans (
 id serial PRIMARY KEY, appointment int NOT NULL REFERENCES encounters(appointment), drug int NOT NULL CHECK(drug>=0),
 hour text NOT NULL CHECK(hour ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 starts text NOT NULL, ends text NOT NULL CHECK(ends>=starts), enabled boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS reminder_time ON reminder_plans(appointment,drug,hour,starts) WHERE enabled;
CREATE TABLE IF NOT EXISTS reminder_logs (
 plan int REFERENCES reminder_plans, day text NOT NULL, state text NOT NULL CHECK(state in ('taken','skipped')),
 changed timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(plan,day)
);
ALTER TABLE follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_logs ENABLE ROW LEVEL SECURITY;

-- Explicit ranges in the clinic's local calendar. Repeating shifts add slots, never erase bookings.
CREATE TABLE IF NOT EXISTS shift_templates (
 id serial PRIMARY KEY, doctor int NOT NULL REFERENCES doctors, weekdays int[] NOT NULL, hours text[] NOT NULL,
 starts text NOT NULL, ends text NOT NULL, created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS time_off (
 id serial PRIMARY KEY, doctor int NOT NULL REFERENCES doctors, starts text NOT NULL, ends text NOT NULL,
 first_hour text NOT NULL, last_hour text NOT NULL, state text NOT NULL DEFAULT 'pending' CHECK(state in ('pending','approved','rejected')),
 reviewer int REFERENCES accounts, created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS off_dates ON time_off(doctor,starts,ends) WHERE state='approved';
CREATE TABLE IF NOT EXISTS change_requests (
 appointment int PRIMARY KEY REFERENCES appointments, alternatives int[] NOT NULL,
 state text NOT NULL CHECK(state IN ('sent','declined','contact','moved')), version int NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS waitlist_entries (
 id serial PRIMARY KEY, patient int NOT NULL REFERENCES accounts, doctor int NOT NULL REFERENCES doctors,
 starts text NOT NULL, ends text NOT NULL, period text NOT NULL CHECK(period in ('am','pm','evening')),
 created timestamptz NOT NULL DEFAULT now(), state text NOT NULL DEFAULT 'waiting'
 CHECK(state IN ('waiting','offered','accepted','declined','expired','cancelled'))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_wait ON waitlist_entries(patient,doctor) WHERE state IN ('waiting','offered');
CREATE TABLE IF NOT EXISTS slot_offers (
 id serial PRIMARY KEY, entry int UNIQUE NOT NULL REFERENCES waitlist_entries, slot int NOT NULL REFERENCES slots,
 expires timestamptz NOT NULL DEFAULT now()+interval '5 minutes',
 state text NOT NULL DEFAULT 'offered' CHECK(state IN ('offered','accepted','expired','declined')),
 appointment int UNIQUE REFERENCES appointments
);
CREATE UNIQUE INDEX IF NOT EXISTS one_offer ON slot_offers(slot) WHERE state='offered';
ALTER TABLE shift_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE waitlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE slot_offers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS encounter_drafts (
 appointment int PRIMARY KEY REFERENCES appointments, version int NOT NULL CHECK(version>0),
 content jsonb NOT NULL, updated timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE encounters ADD COLUMN IF NOT EXISTS due text;
CREATE TABLE IF NOT EXISTS result_versions (
 appointment int REFERENCES encounters(appointment), version int CHECK(version>0), content text NOT NULL,
 author int NOT NULL REFERENCES doctors, published timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(appointment,version)
);
ALTER TABLE encounter_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_versions ENABLE ROW LEVEL SECURITY;

-- One active pass per appointment. The plain QR value is only returned at issue time.
CREATE TABLE IF NOT EXISTS arrival_passes (
 appointment int PRIMARY KEY REFERENCES appointments, slot int NOT NULL REFERENCES slots,
 fingerprint text UNIQUE NOT NULL, expires timestamptz NOT NULL, version int NOT NULL,
 consumed timestamptz
);
ALTER TABLE arrival_passes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cash_shifts (
 id serial PRIMARY KEY, opened_by int NOT NULL REFERENCES accounts, opened_at timestamptz NOT NULL,
 opening bigint NOT NULL CHECK (opening>=0), closed_by int REFERENCES accounts, closed_at timestamptz,
 counted bigint CHECK (counted>=0), expected bigint, reason text NOT NULL DEFAULT '',
 CHECK ((closed_at IS NULL AND closed_by IS NULL AND counted IS NULL AND expected IS NULL)
 OR (closed_at IS NOT NULL AND closed_by IS NOT NULL AND counted IS NOT NULL AND expected IS NOT NULL
 AND (counted=expected OR length(trim(reason))>0)))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_cash_shift ON cash_shifts((true)) WHERE closed_at IS NULL;
CREATE TABLE IF NOT EXISTS ledger (
 id serial PRIMARY KEY, appointment int NOT NULL REFERENCES appointments, actor int NOT NULL REFERENCES accounts,
 kind text NOT NULL CHECK(kind IN ('collect','refund')), method text NOT NULL, amount int NOT NULL CHECK(amount>=0),
 shift int REFERENCES cash_shifts, recorded timestamptz NOT NULL, UNIQUE(appointment,kind),
 CHECK ((method='counter')=(shift IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS ledger_shift ON ledger(shift);
ALTER TABLE cash_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger ENABLE ROW LEVEL SECURITY;

-- Keep previous app feedback separate from verified visit reviews.
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS appointment int REFERENCES appointments;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS tag text NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS review_per_visit ON reviews(appointment) WHERE appointment IS NOT NULL;

-- Only a one-time recovery key fingerprint is stored. Never include it in profile projections.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS recovery_hash text;
