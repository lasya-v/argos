-- ============================================================================
-- Argos Authority Portal — Default Non-Secret Reference Seed Data
-- ============================================================================

INSERT INTO public.fund_allocations (category_name, description, allocated_amount, color_hex, display_order, updated_by)
VALUES
  (
    'INFRASTRUCTURE',
    'Public infrastructure (parks, grounds, civic halls) and private infrastructure (offices, homes, structural repair).',
    4500000.00,
    '#14243e',
    1,
    'system_seed'
  ),
  (
    'ROADS',
    'Highways, normal roads, bridges, and arterial corridor repairs.',
    3200000.00,
    '#398BCB',
    2,
    'system_seed'
  ),
  (
    'FOOD AND SHELTER',
    'Clean water, emergency food rations, and temporary shelter for homeless and crisis-affected citizens.',
    2800000.00,
    '#287C78',
    3,
    'system_seed'
  )
ON CONFLICT (category_name) DO NOTHING;

INSERT INTO public.sos_alerts (alert_type, message, severity, lat, lng, citizen_name, acknowledged)
VALUES
  (
    'URGENT ALERT',
    'HELP NEEDED: Flash flood water rising rapidly near Sector 4 underpass; 6 residents stranded on rooftop.',
    'critical',
    19.076090,
    72.877426,
    'Aarav Mehta',
    FALSE
  ),
  (
    'HELP NEEDED',
    'Power line down across main school lane, sparks visible near pedestrian crossing.',
    'warning',
    19.082198,
    72.841620,
    'Priya Nair',
    FALSE
  ),
  (
    'CRISIS ADVISORY',
    'Medical supply truck requesting clear corridor from North Depot to Relief Camp B.',
    'info',
    19.060692,
    72.836249,
    'Relief Volunteer Unit 2',
    TRUE
  );

INSERT INTO public.citizen_reports (citizen_name, citizen_handle, location_label, image_url, statement, status, lat, lng)
VALUES
  (
    'Rohan Kulkarni',
    '@rohan_k',
    'Ward 12 — Station Road',
    'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=80',
    'Stormwater drain overflowed after heavy rain. Knee-deep water blocking ambulance access to the clinic.',
    'NOT SOLVED',
    19.075984,
    72.877656
  ),
  (
    'Meera Deshmukh',
    '@meera_d',
    'East Park Community Ground',
    'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=80',
    'Temporary shelter tents and drinking water tankers have arrived, families are being registered now.',
    'IN PROGRESS',
    19.089559,
    72.865614
  ),
  (
    'Vikram Joshi',
    '@vikram_j',
    'Highway Connector 9',
    'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=900&q=80',
    'Major pothole and guardrail collapse near bridge entry. Needs state highway engineering clearance.',
    'ESCALATION REQUIRED',
    19.101240,
    72.885120
  ),
  (
    'Ananya Rao',
    '@ananya_r',
    'Central Civic Park',
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
    'Fallen tree blocking the north gate has been cleared and street lights restored.',
    'SOLVED',
    19.068112,
    72.851990
  );
