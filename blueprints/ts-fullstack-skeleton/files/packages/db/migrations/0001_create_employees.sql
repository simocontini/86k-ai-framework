-- 0001_create_employees: first table of the reference feature (DB-1: forward-only, immutable once merged).
-- Constraints repeat the domain invariants so bad data cannot enter from any path (DB-6).
CREATE TABLE IF NOT EXISTS employees (
  id           text PRIMARY KEY,
  company_id   text NOT NULL,
  first_name   text NOT NULL CHECK (length(first_name) BETWEEN 1 AND 100),
  last_name    text NOT NULL CHECK (length(last_name) BETWEEN 1 AND 100),
  weekly_hours numeric(4, 1) NOT NULL CHECK (weekly_hours BETWEEN 1 AND 60),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS employees_company_id_idx ON employees (company_id);
