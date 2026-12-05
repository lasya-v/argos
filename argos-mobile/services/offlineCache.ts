import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const SHELTERS_CACHE_KEY = 'argos_cached_shelters';

export interface Shelter {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  capacity: number;
  occupied: number;
  status: 'open' | 'full';
}

export const STATIC_HELPLINES = [
  { label: 'Emergency', number: '112' },
  { label: 'Disaster', number: '1070' },
  { label: 'Ambulance', number: '108' },
];

export const OFFLINE_GUIDELINES = [
  {
    id: 'flood',
    title: 'Flood',
    steps: [
      'Move immediately to higher ground; avoid walking or driving through floodwater.',
      'Turn off main electricity and gas if water enters your home.',
      'Keep drinking water, medicines, and phone power bank in a waterproof bag.',
    ],
  },
  {
    id: 'earthquake',
    title: 'Earthquake',
    steps: [
      'DROP, COVER, and HOLD ON under a sturdy table away from windows.',
      'Do not use elevators; evacuate to an open area once shaking stops.',
      'If trapped, cover your mouth and tap on pipes or use Argos Trapped Mode.',
    ],
  },
  {
    id: 'heatwave',
    title: 'Heatwave',
    steps: [
      'Stay hydrated with ORS/water even if not thirsty; avoid peak sun (12 PM – 4 PM).',
      'Wear light-colored, loose cotton clothing and check on elderly neighbors.',
    ],
  },
  {
    id: 'first_aid',
    title: 'First Aid',
    steps: [
      'Apply firm, direct pressure with a clean cloth to stop heavy bleeding.',
      'Do not move someone with a suspected neck or spine injury unless in immediate danger.',
    ],
  },
];

/** Fetch shelters from Supabase and cache locally; fall back to cache when offline. */
export async function getSheltersOfflineFirst(): Promise<Shelter[]> {
  try {
    const { data, error } = await supabase
      .from('shelters')
      .select('*')
      .order('name', { ascending: true });

    if (!error && data) {
      await AsyncStorage.setItem(SHELTERS_CACHE_KEY, JSON.stringify(data));
      return data as Shelter[];
    }
  } catch {
    // Offline fallback below
  }

  const cached = await AsyncStorage.getItem(SHELTERS_CACHE_KEY);
  return cached ? JSON.parse(cached) : [];
}
