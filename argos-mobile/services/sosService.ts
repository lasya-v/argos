import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { supabase } from '../lib/supabase';

const PENDING_SOS_KEY = 'argos_pending_sos';
const EMERGENCY_GATEWAY_NUMBER = '+919999999999'; // Replace with your Gateway Phone / Twilio number

export type SosCategory = 'Trapped' | 'Medical' | 'Evacuation' | 'Food/Water';

export interface PendingSos {
  id: string;
  category: SosCategory;
  lat: number;
  lng: number;
  created_at: string;
}

/** Capture current GPS coordinates (works offline via satellite GPS). */
export async function getOfflineLocation(): Promise<{ lat: number; lng: number }> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission denied');
  }
  const loc = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return { lat: loc.coords.latitude, lng: loc.coords.longitude };
}

/** Send SOS online, or queue locally if offline. */
export async function triggerSos(category: SosCategory): Promise<{
  mode: 'online' | 'queued';
  lat: number;
  lng: number;
}> {
  const { lat, lng } = await getOfflineLocation();
  const net = await NetInfo.fetch();

  if (net.isConnected && net.isInternetReachable !== false) {
    const { error } = await supabase.from('sos_requests').insert({
      category,
      lat,
      lng,
      status: 'new',
      source: 'app',
    });
    if (!error) {
      return { mode: 'online', lat, lng };
    }
  }

  // Offline or insert failed -> queue locally
  const existing = await getPendingSosQueue();
  const item: PendingSos = {
    id: `${Date.now()}`,
    category,
    lat,
    lng,
    created_at: new Date().toISOString(),
  };
  await AsyncStorage.setItem(PENDING_SOS_KEY, JSON.stringify([...existing, item]));
  return { mode: 'queued', lat, lng };
}

/** Open native SMS composer pre-filled with compact SOS payload. */
export async function sendSosViaSms(category: SosCategory, lat: number, lng: number) {
  const isAvailable = await SMS.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('SMS is not available on this device');
  }
  const body = `SOS|${lat.toFixed(5)},${lng.toFixed(5)}|${category}`;
  return SMS.sendSMSAsync([EMERGENCY_GATEWAY_NUMBER], body);
}

/** Read queued offline SOS items. */
export async function getPendingSosQueue(): Promise<PendingSos[]> {
  const raw = await AsyncStorage.getItem(PENDING_SOS_KEY);
  return raw ? JSON.parse(raw) : [];
}

/** Flush queued SOS items to Supabase when internet returns. */
export async function syncPendingSos(): Promise<number> {
  const queue = await getPendingSosQueue();
  if (queue.length === 0) return 0;

  const remaining: PendingSos[] = [];
  let synced = 0;

  for (const item of queue) {
    const { error } = await supabase.from('sos_requests').insert({
      category: item.category,
      lat: item.lat,
      lng: item.lng,
      status: 'new',
      source: 'app',
    });
    if (error) {
      remaining.push(item);
    } else {
      synced++;
    }
  }

  await AsyncStorage.setItem(PENDING_SOS_KEY, JSON.stringify(remaining));
  return synced;
}
