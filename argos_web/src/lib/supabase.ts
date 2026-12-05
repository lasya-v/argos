import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qjrfueywrlrlhjuefhea.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_NEKI9e5jKBsgdHR36Xw5tw_3Rxo204e';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
