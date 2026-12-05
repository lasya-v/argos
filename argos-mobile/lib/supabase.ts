import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://qjrfueywrlrlhjuefhea.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_NEKI9e5jKBsgdHR36Xw5tw_3Rxo204e';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
