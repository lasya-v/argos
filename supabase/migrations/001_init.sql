-- ============================================================================
-- Argos Authority Portal — Supabase PostgreSQL Schema (Migration 001)
-- ============================================================================
-- Security Note:
--   - All tables enable Row Level Security (RLS).
--   - `audit_logs` has NO public/anon policies;
--     only the backend server using SUPABASE_SERVICE_ROLE_KEY can read/write it.
--   - Mobile clients (future integration) interact with `sos_alerts`,
--     `citizen_reports`, and `fund_allocations` via controlled RLS policies.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. SOS & Urgent Alerts (Left Column: REPORTS)
CREATE TABLE IF NOT EXISTS public.sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL DEFAULT 'HELP NEEDED',
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'critical' CHECK (severity IN ('pre', 'info', 'warning', 'critical')),
  lat DOUBLE PRECISION NOT NULL CHECK (lat >= -90 AND lat <= 90),
  lng DOUBLE PRECISION NOT NULL CHECK (lng >= -180 AND lng <= 180),
  citizen_name TEXT,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_by TEXT,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sos_alerts_ack_created
  ON public.sos_alerts (acknowledged, created_at DESC);

-- 2. Citizen Feed Reports (Center Column: FEED)
CREATE TABLE IF NOT EXISTS public.citizen_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_name TEXT NOT NULL,
  citizen_handle TEXT,
  location_label TEXT,
  image_url TEXT NOT NULL,
  statement TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NOT SOLVED'
    CHECK (status IN ('NOT SOLVED', 'SOLVED', 'IN PROGRESS', 'ESCALATION REQUIRED')),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citizen_reports_status_created
  ON public.citizen_reports (status, created_at DESC);

-- 3. Fund Allocations & Utilization (Right Column: FUNDS ALLOTED)
CREATE TABLE IF NOT EXISTS public.fund_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  allocated_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (allocated_amount >= 0),
  color_hex TEXT NOT NULL DEFAULT '#287C78' CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  display_order INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fund_allocations_order
  ON public.fund_allocations (display_order ASC, created_at ASC);

-- 4. Authority Audit Trail
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authority_name TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on every table
ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fund_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for future Mobile Client Integration (authenticated/anon read where appropriate):
-- Note: `audit_logs` intentionally has NO anon/authenticated policies.
-- Only backend service_role can access it.

DROP POLICY IF EXISTS "Mobile can read fund allocations" ON public.fund_allocations;
CREATE POLICY "Mobile can read fund allocations"
  ON public.fund_allocations
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Mobile can read citizen reports" ON public.citizen_reports;
CREATE POLICY "Mobile can read citizen reports"
  ON public.citizen_reports
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Mobile can insert citizen reports" ON public.citizen_reports;
CREATE POLICY "Mobile can insert citizen reports"
  ON public.citizen_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'NOT SOLVED');

DROP POLICY IF EXISTS "Mobile can insert sos alerts" ON public.sos_alerts;
CREATE POLICY "Mobile can insert sos alerts"
  ON public.sos_alerts
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (acknowledged = false);

-- Enable Realtime publication for live authority updates
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_alerts;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.citizen_reports;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.fund_allocations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
