-- Argos — Realistic Demo Seed Data (Bengaluru / Karnataka)
-- Paste into Supabase Dashboard -> SQL Editor -> New Query -> Run

INSERT INTO advisories (title, message, severity, area) VALUES
('Heavy Rain Watch', 'Move vehicles away from low-lying streets. Ward teams are checking storm drains.', 'warning', 'Ward 24 · Bengaluru'),
('Dam Gate Rumor Debunked', 'VERIFIED: Water level is normal. No dam gates have been opened. Do not panic.', 'info', 'All Wards'),
('Flash Flood Alert — Low-Lying Zones', 'Avoid underpasses and riverbanks for the next 6 hours. Shelters are open.', 'critical', 'Shivajinagar & Koramangala');

INSERT INTO citizen_reports (category, description, lat, lng, status, upvotes) VALUES
('Blocked Drain', 'Storm drain is completely blocked near the main bus stop, waterlogging starting.', 12.9716, 77.5946, 'in_progress', 18),
('Damaged Road', 'Large pothole beside the community clinic causing traffic slowdowns.', 12.9352, 77.6245, 'open', 12),
('Power/Water', 'Transformer sparking near 4th Cross; power out since morning.', 12.9279, 77.6271, 'resolved', 25);

INSERT INTO shelters (name, area, lat, lng, capacity, occupied, status) VALUES
('Government Higher Primary School', 'Shivajinagar', 12.9857, 77.6057, 150, 96, 'open'),
('Ward Community Hall', 'Central Bengaluru', 12.9719, 77.5937, 100, 100, 'full'),
('Rajarajeshwari Nagar Relief Camp', 'RR Nagar', 12.9226, 77.5175, 200, 45, 'open');

INSERT INTO relief_funds (type, amount, category, area, description) VALUES
('donation', 125000, 'General', 'Central', 'Community & CSR emergency relief pool'),
('expense', 42000, 'Food', 'Shivajinagar', 'Meal kits & clean drinking water for affected households'),
('expense', 28000, 'Medical', 'Central Bengaluru', 'First aid kits and essential medicines'),
('expense', 18000, 'Shelter', 'RR Nagar', 'Blankets, mats, and solar lanterns for relief camp');
