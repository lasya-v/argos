import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  Alert,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import NetInfo from '@react-native-community/netinfo';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { Accelerometer } from 'expo-sensors';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import {
  SosCategory,
  triggerSos,
  sendSosViaSms,
  getOfflineLocation,
} from '../services/sosService';
import { startTrappedMode, stopTrappedMode } from '../services/trappedService';

const CATEGORIES: SosCategory[] = ['Trapped', 'Medical', 'Evacuation', 'Food/Water'];

interface SosScreenProps {
  onQueueChange: () => void;
}

export const SosScreen: React.FC<SosScreenProps> = ({ onQueueChange }) => {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<SosCategory>('Trapped');
  const [sending, setSending] = useState(false);
  const [lastAlert, setLastAlert] = useState<{
    mode: 'online' | 'queued';
    lat: number;
    lng: number;
    time: string;
  } | null>(null);
  const [trappedMode, setTrappedMode] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const alarmPlayer = useAudioPlayer(require('../assets/sos-alarm.wav'));
  const alarmStatus = useAudioPlayerStatus(alarmPlayer);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    if (!cameraPermission?.granted) {
      requestCameraPermission();
    }
  }, []);

  // Instantly rewind and replay whenever the siren reaches the end while Trapped Mode is active
  useEffect(() => {
    if (!trappedMode) return;
    if (alarmStatus.didJustFinish || (!alarmStatus.playing && alarmStatus.isLoaded)) {
      alarmPlayer
        .seekTo(0)
        .then(() => {
          alarmPlayer.loop = true;
          alarmPlayer.volume = 1.0;
          alarmPlayer.play();
        })
        .catch(() => {
          alarmPlayer.play();
        });
    }
  }, [trappedMode, alarmStatus.didJustFinish, alarmStatus.playing, alarmStatus.isLoaded]);

  // Shake-to-SOS (3 strong shakes > 2.3g within 1.5s)
  useEffect(() => {
    if (!shakeEnabled) return;
    let shakeTimestamps: number[] = [];
    let lastTrigger = 0;

    Accelerometer.setUpdateInterval(150);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (magnitude > 2.3 && now - lastTrigger > 8000) {
        shakeTimestamps = [...shakeTimestamps.filter((t) => now - t < 1500), now];
        if (shakeTimestamps.length >= 3) {
          lastTrigger = now;
          shakeTimestamps = [];
          executeSos();
        }
      }
    });

    return () => sub.remove();
  }, [shakeEnabled, selectedCategory]);

  const confirmAndSendSos = () => {
    Alert.alert(
      'Confirm Emergency SOS',
      `Send ${selectedCategory} SOS with your current GPS location to authorities?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send SOS',
          style: 'destructive',
          onPress: executeSos,
        },
      ]
    );
  };

  const executeSos = async () => {
    setSending(true);
    try {
      const res = await triggerSos(selectedCategory);
      setLastAlert({
        mode: res.mode,
        lat: res.lat,
        lng: res.lng,
        time: new Date().toLocaleTimeString(),
      });
      onQueueChange();
      if (res.mode === 'online') {
        Alert.alert(
          'SOS Sent',
          `Authorities alerted (${selectedCategory}) at ${res.lat.toFixed(4)}, ${res.lng.toFixed(4)}.`
        );
      } else {
        const net = await NetInfo.fetch();
        const noCellular = net.type === 'none' || !net.isConnected;
        if (noCellular) {
          await toggleTrapped(true);
          Alert.alert(
            'No Signal — Trapped Beacon Active',
            'Airplane Mode / no cellular signal detected. SOS is queued locally and Trapped Beacon (flashlight + SOS vibration) has started automatically.'
          );
        } else {
          Alert.alert(
            'Alert Queued Offline',
            'No internet detected. Your SOS is queued, or tap "Send via SMS" below.'
          );
        }
      }
    } catch (err: any) {
      Alert.alert(
        'Location Unavailable',
        err.message || 'Please enable GPS/Location permissions to send an SOS.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSmsFallback = async () => {
    try {
      const coords = lastAlert
        ? { lat: lastAlert.lat, lng: lastAlert.lng }
        : await getOfflineLocation();
      await sendSosViaSms(selectedCategory, coords.lat, coords.lng);
    } catch (err: any) {
      await toggleTrapped(true);
      Alert.alert(
        'SMS Unavailable — Trapped Beacon Active',
        err.message || 'No cellular/SMS signal. Trapped Beacon (flashlight + SOS vibration) activated.'
      );
    }
  };

  const toggleTrapped = async (value: boolean) => {
    setTrappedMode(value);
    if (value) {
      await startTrappedMode(setTorchOn);
      try {
        setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
        alarmPlayer.loop = true;
        alarmPlayer.volume = 1.0;
        alarmPlayer.play();
      } catch (e: any) {
        Alert.alert('Siren Error', e?.message || 'Could not start siren.');
      }
    } else {
      await stopTrappedMode(setTorchOn);
      try {
        alarmPlayer.pause();
      } catch {
        // Ignore audio errors
      }
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: 'transparent' }]}>
      {/* Subtle bottom cityscape/hills silhouette */}
      {!isDark && (
        <View style={styles.cityscape} pointerEvents="none">
          <View style={styles.hillBack} />
          <View style={styles.hillFront} />
        </View>
      )}

      {trappedMode && cameraPermission?.granted && (
        <CameraView style={styles.hiddenCamera} enableTorch={torchOn} />
      )}

      <ScrollView contentContainerStyle={styles.content}>
        {/* Central Glowing SOS Button */}
        <View style={styles.sosWrapper}>
          <View style={styles.ringOuter}>
            <View style={styles.ringMiddle}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={confirmAndSendSos}
                disabled={sending}
                style={styles.sosCircle}
                accessibilityLabel="Send Emergency SOS"
              >
                <Ionicons name="warning" size={34} color="#FFF" />
                <Text style={styles.sosTitle}>{sending ? 'SENDING' : 'SOS'}</Text>
                <Text style={styles.sosSub}>{t('alertAuthorities')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Shake-to-SOS Status Card */}
        <View
          style={[
            styles.statusCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          ]}
        >
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.statusTitle, { color: colors.text }]}>
              Shake-to-SOS (3× Shake)
            </Text>
            <Text style={{ color: colors.subtext, fontSize: 11, marginTop: 2 }}>
              Shake phone vigorously 3 times to trigger SOS hands-free.
            </Text>
          </View>
          <Switch value={shakeEnabled} onValueChange={setShakeEnabled} />
        </View>

        {/* Prominent Stop Trapped Beacon button whenever active */}
        {trappedMode && (
          <TouchableOpacity
            onPress={() => toggleTrapped(false)}
            style={[
              styles.smsBtn,
              { width: '100%', backgroundColor: '#DC2626', marginTop: 12 },
            ]}
          >
            <Ionicons name="stop-circle-outline" size={18} color="#FFF" />
            <Text style={styles.smsBtnText}>Stop Trapped Beacon (Siren + Light)</Text>
          </TouchableOpacity>
        )}

        {/* Last Alert Status */}
        {lastAlert && (
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statusTitle, { color: colors.text }]}>
              {lastAlert.mode === 'online' ? '✓ SOS Sent to Authorities' : '⏳ SOS Queued Offline'}
            </Text>
            <Text style={{ color: colors.subtext, fontSize: 12, marginTop: 2 }}>
              {lastAlert.time} · {lastAlert.lat.toFixed(4)}, {lastAlert.lng.toFixed(4)}
            </Text>
            {lastAlert.mode === 'queued' && (
              <View style={{ gap: 8, marginTop: 10 }}>
                <TouchableOpacity style={styles.smsBtn} onPress={handleSmsFallback}>
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color="#FFF" />
                  <Text style={styles.smsBtnText}>Send via SMS (No Data)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.smsBtn,
                    { backgroundColor: trappedMode ? '#DC2626' : '#0F2942', marginTop: 0 },
                  ]}
                  onPress={() => toggleTrapped(!trappedMode)}
                >
                  <Ionicons name="flashlight-outline" size={16} color="#FFF" />
                  <Text style={styles.smsBtnText}>
                    {trappedMode ? 'Stop Trapped Beacon' : 'Activate Trapped Beacon (Flashlight + SOS)'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, position: 'relative' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 16, paddingBottom: 32, alignItems: 'center' },
  hiddenCamera: { width: 1, height: 1, position: 'absolute', opacity: 0 },
  cityscape: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 110,
    overflow: 'hidden',
  },
  hillBack: {
    position: 'absolute',
    bottom: -30,
    left: -40,
    right: -40,
    height: 100,
    borderTopLeftRadius: 200,
    borderTopRightRadius: 160,
    backgroundColor: 'rgba(13, 148, 136, 0.12)',
  },
  hillFront: {
    position: 'absolute',
    bottom: -45,
    left: 20,
    right: -60,
    height: 95,
    borderTopLeftRadius: 220,
    backgroundColor: 'rgba(15, 41, 66, 0.10)',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  sosWrapper: { alignItems: 'center', marginVertical: 12 },
  ringOuter: {
    width: 244,
    height: 244,
    borderRadius: 122,
    backgroundColor: 'rgba(220, 38, 38, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringMiddle: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(220, 38, 38, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosCircle: {
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  sosTitle: { color: '#FFF', fontSize: 34, fontWeight: '900', letterSpacing: 1, marginTop: 2 },
  sosSub: { color: '#FEE2E2', fontSize: 13, fontWeight: '600', marginTop: 2 },
  statusCard: {
    width: '100%',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    marginTop: 10,
  },
  statusTitle: { fontSize: 13, fontWeight: '700' },
  bottomActions: { width: '100%', marginTop: 14, gap: 10 },
  smsBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#D97706',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  smsBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  trappedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  trappedTitle: { fontSize: 14, fontWeight: '700' },
  trappedSub: { fontSize: 11, marginTop: 1 },
});
