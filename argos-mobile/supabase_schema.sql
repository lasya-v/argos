-- Argos — Supabase Database Schema (HackBites 4.0)
-- Paste this into Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. SOS Requests (Crisis Mode)
CREATE TABLE IF NOT EXISTS sos_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'Trapped',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', -- 'new' | 'dispatched' | 'resolved'
  source TEXT NOT NULL DEFAULT 'app', -- 'app' | 'sms'
  notes TEXT,
  assigned_team TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Citizen Reports (2-Way Civic Feed)
CREATE TABLE IF NOT EXISTS citizen_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL, -- 'Blocked Drain' | 'Damaged Road' | 'Power/Water' | 'Other'
  description TEXT NOT NULL,
  photo_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'open', -- 'open' | 'in_progress' | 'resolved'
  upvotes INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Official Advisories (Gov -> Citizen)
CREATE TABLE IF NOT EXISTS advisories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info', -- 'info' | 'warning' | 'critical'
  area TEXT NOT NULL DEFAULT 'All Wards',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Shelters (Offline-Cached & Live Capacity)
CREATE TABLE IF NOT EXISTS shelters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 100,
  occupied INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open', -- 'open' | 'full'
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Relief Funds (Post-Crisis Transparency Ledger)
CREATE TABLE IF NOT EXISTS relief_funds (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL, -- 'donation' | 'expense'
  amount NUMERIC NOT NULL,
  category TEXT NOT NULL, -- 'Food' | 'Medical' | 'Shelter' | 'Infrastructure' | 'General'
  area TEXT NOT NULL DEFAULT 'Central',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime on all 5 tables
ALTER PUBLICATION supabase_realtime ADD TABLE sos_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE citizen_reports;
ALTER PUBLICATION supabase_realtime ADD TABLE advisories;
ALTER PUBLICATION supabase_realtime ADD TABLE shelters;
ALTER PUBLICATION supabase_realtime ADD TABLE relief_funds;

-- Disable RLS for fast 24h hackathon prototyping (enable & add policies for production)
ALTER TABLE sos_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE advisories DISABLE ROW LEVEL SECURITY;
ALTER TABLE shelters DISABLE ROW LEVEL SECURITY;
ALTER TABLE relief_funds DISABLE ROW LEVEL SECURITY;
