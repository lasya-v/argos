import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Modal,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import * as Speech from 'expo-speech';
import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { useLanguage, GuideItem } from '../context/LanguageContext';
import {
  askArgosAssistant,
  transcribeSpeechToText,
  detectTtsLocale,
  ChatMessage,
} from '../services/assistantService';
import {
  STATIC_HELPLINES,
  Shelter,
  getSheltersOfflineFirst,
} from '../services/offlineCache';

const HELPLINE_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; bg: string }> = {
  '112': { icon: 'call', bg: '#DC2626' },
  '100': { icon: 'shield', bg: '#F97316' },
  '108': { icon: 'medkit', bg: '#2563EB' },
};

const GUIDE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  flood: 'water-outline',
  earthquake: 'home-outline',
  heatwave: 'sunny-outline',
  first_aid: 'medkit-outline',
};

export const HelpScreen: React.FC = () => {
  const { colors } = useTheme();
  const { lang, t, guidelines } = useLanguage();
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [loadingShelters, setLoadingShelters] = useState(true);
  const [heatmapOpen, setHeatmapOpen] = useState(false);
  const [activeGuide, setActiveGuide] = useState<GuideItem | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Post-Crisis AI Chatbot state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isChatSpeaking, setIsChatSpeaking] = useState(false);
  const [voiceLang, setVoiceLang] = useState<string>('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const stoppingRef = React.useRef(false);
  const recordStartRef = React.useRef(0);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am your Argos Post-Crisis Assistant. Ask me about relief funds, nearby shelters, safe water, or lost documents—type or tap the mic to speak.',
    },
  ]);

  const stopChatSpeech = () => {
    Speech.stop();
    setIsChatSpeaking(false);
  };

  const speakText = async (text: string, customLocale?: string) => {
    Speech.stop();
    // Ensure media speaker routing (not earpiece/call mode after mic use)
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    const locale = customLocale || detectTtsLocale(text, lang);

    let chosenVoiceId: string | undefined;
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      const langPrefix = locale.toLowerCase().split('-')[0];
      const matching = voices.filter(
        (v) =>
          v.language.toLowerCase() === locale.toLowerCase() ||
          v.language.toLowerCase().startsWith(langPrefix)
      );
      // Prefer high-clarity Google network/neural voices when online
      const best =
        matching.find((v) => v.identifier.toLowerCase().includes('network')) ||
        matching.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ||
        matching[0];
      chosenVoiceId = best?.identifier;
    } catch {
      chosenVoiceId = undefined;
    }

    setIsChatSpeaking(true);
    Speech.speak(text, {
      language: locale,
      ...(chosenVoiceId ? { voice: chosenVoiceId } : {}),
      rate: 0.9,
      pitch: 1.0,
      volume: 1.0,
      onDone: () => setIsChatSpeaking(false),
      onStopped: () => setIsChatSpeaking(false),
      onError: () => setIsChatSpeaking(false),
    });
  };

  const sendChatMessage = async (textToSend?: string) => {
    const clean = (textToSend ?? chatInput).trim();
    if (!clean) return;

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}_u`, role: 'user', text: clean },
    ]);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await askArgosAssistant(clean, lang, voiceLang);
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}_a`, role: 'assistant', text: res.reply, locale: res.locale },
      ]);
      if (autoSpeak) speakText(res.reply, res.locale);
    } finally {
      setChatLoading(false);
    }
  };

  const animateWordsIntoInput = (text: string) => {
    const words = text.trim().split(/\s+/);
    let idx = 0;
    const prefix = chatInput.trim() ? `${chatInput.trim()} ` : '';
    const timer = setInterval(() => {
      idx += 1;
      setChatInput(prefix + words.slice(0, idx).join(' '));
      if (idx >= words.length) clearInterval(timer);
    }, 45);
  };

  const stopAndTranscribe = async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    setIsRecording(false);
    setChatLoading(true);
    try {
      await recorder.stop();
      const rawUri = recorder.uri || recorder.getStatus().url;
      if (rawUri) {
        const cleanUri = rawUri.startsWith('file://') ? rawUri : `file://${rawUri}`;
        const res = await transcribeSpeechToText(cleanUri, voiceLang);
        if (res.text) {
          animateWordsIntoInput(res.text);
        } else {
          Alert.alert('Voice Input', res.error || 'Could not catch that clearly—please speak again.');
        }
      } else {
        Alert.alert('Voice Input', 'No audio file was captured.');
      }
    } catch (e: any) {
      Alert.alert('Voice Input', e?.message || 'Could not process voice recording.');
    } finally {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      stoppingRef.current = false;
      setRecordSeconds(0);
      setChatLoading(false);
    }
  };

  // Reliable interval-based silence & auto-stop detector (Google Assistant style)
  useEffect(() => {
    if (!isRecording) return;
    let peakDb = -160;
    let speechStarted = false;
    let silenceTicks = 0;

    const timer = setInterval(() => {
      if (stoppingRef.current) return;
      const elapsedMs = Date.now() - recordStartRef.current;
      setRecordSeconds(Math.floor(elapsedMs / 1000));

      let db: number | undefined;
      try {
        db = recorder.getStatus().metering;
      } catch {
        db = undefined;
      }

      if (typeof db === 'number' && !Number.isNaN(db) && db > -159) {
        if (db > peakDb) peakDb = db;
        // Speech detected when volume rises meaningfully
        if (db > -36 || (peakDb > -50 && db > peakDb - 8)) {
          speechStarted = true;
          silenceTicks = 0;
        } else if (speechStarted || elapsedMs > 2500) {
          silenceTicks += 1;
          // ~1.4 seconds of silence (7 ticks * 200ms) -> auto-stop
          if (silenceTicks >= 7) {
            clearInterval(timer);
            stopAndTranscribe();
          }
        }
      } else if (elapsedMs >= 4500) {
        // Guaranteed auto-stop if device doesn't emit metering dB
        clearInterval(timer);
        stopAndTranscribe();
      }
    }, 200);

    return () => clearInterval(timer);
  }, [isRecording]);

  const toggleMicRecording = async () => {
    if (isRecording) {
      await stopAndTranscribe();
      return;
    }

    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Mic Permission', 'Please allow microphone access to use voice input.');
      return;
    }
    stopChatSpeech();
    stoppingRef.current = false;
    recordStartRef.current = Date.now();
    setRecordSeconds(0);
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setIsRecording(true);
  };

  const closeGuide = () => {
    Speech.stop();
    setSpeaking(false);
    setActiveGuide(null);
  };

  const toggleSpeakGuide = () => {
    if (!activeGuide) return;
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const locale = lang === 'kn' ? 'kn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    const text = `${activeGuide.title}. ${activeGuide.steps.join('. ')}`;
    setSpeaking(true);
    Speech.speak(text, {
      language: locale,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  useEffect(() => {
    const loadShelters = () =>
      getSheltersOfflineFirst()
        .then(setShelters)
        .finally(() => setLoadingShelters(false));

    loadShelters();

    const channel = supabase
      .channel('mobile-shelters-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shelters' }, loadShelters)
      .subscribe();

    const unsubNet = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        loadShelters();
      }
    });

    return () => {
      supabase.removeChannel(channel);
      unsubNet();
    };
  }, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: 'transparent' }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.heading, { color: colors.text }]}>{t('helpSafety')}</Text>
      <Text style={[styles.sub, { color: colors.subtext }]}>{t('helpSub')}</Text>

      {/* Post-Crisis AI Chatbot Banner */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setChatOpen(true)}
        style={[
          styles.sectionCard,
          {
            backgroundColor: '#0F2942',
            borderColor: '#0F2942',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          },
        ]}
      >
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: '#0D9488',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chatbubbles" size={22} color="#FFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800' }}>
            Argos Post-Crisis Assistant
          </Text>
          <Text style={{ color: '#CBD5E1', fontSize: 12, marginTop: 2 }}>
            Voice & chat help in English, ಕನ್ನಡ, हिन्दी
          </Text>
        </View>
        <Ionicons name="mic-outline" size={20} color="#5EEAD4" />
      </TouchableOpacity>

      {/* 1. Emergency Helplines */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="call" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('emergencyHelplines')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </View>

        <View style={styles.helplineRow}>
          {STATIC_HELPLINES.map((h) => {
            const meta = HELPLINE_META[h.number] || { icon: 'call', bg: '#0F2942' };
            return (
              <TouchableOpacity
                key={h.number}
                onPress={() => Linking.openURL(`tel:${h.number}`)}
                style={[styles.helplineCard, { backgroundColor: colors.bg, borderColor: colors.border }]}
                accessibilityLabel={`Call ${h.label} at ${h.number}`}
              >
                <View style={[styles.helplineIconCircle, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={18} color="#FFF" />
                </View>
                <Text style={[styles.helplineNum, { color: colors.text }]}>{h.number}</Text>
                <Text style={[styles.helplineLabel, { color: colors.subtext }]} numberOfLines={2}>
                  {h.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 2. Nearby Shelters + Risk Heatmap */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="home" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('nearbyShelters')}</Text>
          </View>
          <TouchableOpacity
            style={styles.heatmapBtn}
            onPress={() => setHeatmapOpen(true)}
            accessibilityLabel="View Heatmap and Shelters"
          >
            <Ionicons name="map-outline" size={14} color="#0F2942" />
            <Text style={styles.heatmapBtnText}>{t('viewHeatmap')}</Text>
          </TouchableOpacity>
        </View>

        {/* Risk Heatmap Preview */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setHeatmapOpen(true)}
          style={styles.heatmapBox}
        >
          <View style={[styles.heatZone, styles.heatGreen]} />
          <View style={[styles.heatZone, styles.heatAmber]} />
          <View style={[styles.heatZone, styles.heatRed]} />
          <View style={styles.pinCenter}>
            <Ionicons name="location" size={30} color="#DC2626" />
          </View>
        </TouchableOpacity>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>Safe</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>Mild Risk</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={[styles.legendText, { color: colors.subtext }]}>High Risk</Text>
          </View>
        </View>
      </View>

      {/* 3. Safety Guides */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="shield-checkmark" size={18} color="#0D9488" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('safetyGuides')}</Text>
          </View>
        </View>

        {guidelines.map((g, idx) => (
          <TouchableOpacity
            key={g.id}
            onPress={() => setActiveGuide(g)}
            style={[
              styles.guideRow,
              idx < guidelines.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View style={styles.guideIconCircle}>
              <Ionicons
                name={GUIDE_ICONS[g.id] || 'document-text-outline'}
                size={18}
                color="#0D9488"
              />
            </View>
            <Text style={[styles.guideTitle, { color: colors.text }]}>{g.title}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Shelters & Heatmap Modal */}
      <Modal visible={heatmapOpen} transparent animationType="slide" onRequestClose={() => setHeatmapOpen(false)}>
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Nearby Shelters & Risk Map</Text>
              <TouchableOpacity onPress={() => setHeatmapOpen(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {loadingShelters ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 24 }} />
            ) : shelters.length === 0 ? (
              <Text style={{ color: colors.subtext, textAlign: 'center', marginVertical: 20 }}>
                No shelters cached yet. Connect once to sync nearby shelters.
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 360 }}>
                {shelters.map((s) => (
                  <View
                    key={s.id}
                    style={[styles.shelterItem, { borderColor: colors.border, backgroundColor: colors.bg }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.shelterName, { color: colors.text }]}>{s.name}</Text>
                      <Text style={{ color: colors.subtext, fontSize: 12, marginTop: 2 }}>
                        {s.area} · {s.occupied}/{s.capacity} occupied
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: s.status === 'open' ? '#DCFCE7' : '#FEE2E2' },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: s.status === 'open' ? '#166534' : '#991B1B',
                          }}
                        >
                          {s.status.toUpperCase()}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          Linking.openURL(
                            `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`
                          )
                        }
                        style={{
                          backgroundColor: '#0F2942',
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>
                          Directions →
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Readable Safety Guide Modal */}
      <Modal
        visible={Boolean(activeGuide)}
        transparent
        animationType="slide"
        onRequestClose={closeGuide}
      >
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, flex: 1 }]}>
                {activeGuide?.title}
              </Text>
              <TouchableOpacity
                onPress={toggleSpeakGuide}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: speaking ? '#DC2626' : '#0D9488',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 14,
                  marginRight: 10,
                }}
              >
                <Ionicons
                  name={speaking ? 'stop-circle-outline' : 'volume-high-outline'}
                  size={16}
                  color="#FFF"
                />
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>
                  {speaking ? 'Stop' : 'Listen'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={closeGuide}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {activeGuide?.steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <Text style={styles.stepNum}>{i + 1}.</Text>
                <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Post-Crisis AI Chatbot Modal (TTS + STT) */}
      <Modal
        visible={chatOpen}
        animationType="slide"
        onRequestClose={() => {
          Speech.stop();
          setChatOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: colors.bg }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 14,
              paddingTop: Platform.OS === 'android' ? 40 : 14,
              backgroundColor: '#0F2942',
            }}
          >
            <View>
              <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '800' }}>
                Argos Post-Crisis Assistant
              </Text>
              <Text style={{ color: '#5EEAD4', fontSize: 11 }}>
                {lang === 'kn' ? 'ಕನ್ನಡ' : lang === 'hi' ? 'हिन्दी' : 'English'} · Voice & Chat
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  if (autoSpeak) stopChatSpeech();
                  setAutoSpeak(!autoSpeak);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: autoSpeak ? '#0D9488' : '#475569',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 14,
                }}
              >
                <Ionicons
                  name={autoSpeak ? 'volume-high' : 'volume-mute'}
                  size={16}
                  color="#FFF"
                />
                <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>
                  {autoSpeak ? 'Voice On' : 'Muted'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  stopChatSpeech();
                  setChatOpen(false);
                }}
              >
                <Ionicons name="close" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          {isChatSpeaking && (
            <TouchableOpacity
              onPress={stopChatSpeech}
              style={{
                backgroundColor: '#DC2626',
                paddingVertical: 8,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Ionicons name="stop-circle-outline" size={16} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
                Stop Speaking
              </Text>
            </TouchableOpacity>
          )}

          {/* Spoken Language Selector Chips (prevents STT/TTS misidentification) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{
              maxHeight: 46,
              backgroundColor: colors.card,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
            contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, alignItems: 'center' }}
          >
            {[
              { code: 'auto', label: 'Auto' },
              { code: 'en', label: 'English' },
              { code: 'kn', label: 'ಕನ್ನಡ' },
              { code: 'hi', label: 'हिन्दी' },
              { code: 'pa', label: 'ਪੰਜਾਬੀ' },
              { code: 'mr', label: 'मराठी' },
              { code: 'gu', label: 'ગુજરાતી' },
              { code: 'ta', label: 'தமிழ்' },
              { code: 'te', label: 'తెలుగు' },
            ].map((item) => {
              const active = voiceLang === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  onPress={() => setVoiceLang(item.code)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 4,
                    borderRadius: 14,
                    backgroundColor: active ? '#0F2942' : colors.bg,
                    borderWidth: 1,
                    borderColor: active ? '#0F2942' : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFF' : colors.text }}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            keyboardShouldPersistTaps="always"
          >
            {/* Quick Suggestion Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
              {[
                'How do I claim relief funds?',
                'Where is the nearest shelter?',
                'Safe water tips after flood',
              ].map((q) => (
                <TouchableOpacity
                  key={q}
                  onPress={() => sendChatMessage(q)}
                  style={{
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 16,
                    marginRight: 8,
                  }}
                >
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>{q}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {messages.map((m) => (
              <View
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '84%',
                  backgroundColor: m.role === 'user' ? '#0F2942' : colors.card,
                  borderColor: colors.border,
                  borderWidth: m.role === 'assistant' ? 1 : 0,
                  borderRadius: 16,
                  padding: 12,
                }}
              >
                <Text
                  style={{
                    color: m.role === 'user' ? '#FFF' : colors.text,
                    fontSize: 14,
                    lineHeight: 20,
                  }}
                >
                  {m.text}
                </Text>
                {m.role === 'assistant' && (
                  <TouchableOpacity
                    onPress={() => (isChatSpeaking ? stopChatSpeech() : speakText(m.text, m.locale))}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}
                  >
                    <Ionicons
                      name={isChatSpeaking ? 'stop-circle-outline' : 'volume-high-outline'}
                      size={14}
                      color={isChatSpeaking ? '#DC2626' : '#0D9488'}
                    />
                    <Text
                      style={{
                        color: isChatSpeaking ? '#DC2626' : '#0D9488',
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {isChatSpeaking ? 'Stop' : 'Listen'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {chatLoading && <ActivityIndicator size="small" color={colors.primary} />}
          </ScrollView>

          {isRecording && (
            <View
              style={{
                backgroundColor: '#FEF2F2',
                paddingVertical: 6,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '700' }}>
                ● Listening... speak now (auto-stops on pause)
              </Text>
              <Text style={{ color: '#991B1B', fontSize: 11, fontWeight: '600' }}>
                {recordSeconds}s
              </Text>
            </View>
          )}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              gap: 8,
              backgroundColor: colors.card,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <TouchableOpacity
              onPress={toggleMicRecording}
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: isRecording ? '#DC2626' : '#0D9488',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name={isRecording ? 'stop' : 'mic'} size={20} color="#FFF" />
            </TouchableOpacity>
            <TextInput
              placeholder={isRecording ? 'Listening... tap stop' : 'Ask your question...'}
              placeholderTextColor={colors.subtext}
              value={chatInput}
              onChangeText={setChatInput}
              onSubmitEditing={() => sendChatMessage()}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 20,
                paddingHorizontal: 14,
                paddingVertical: 9,
                color: colors.text,
              }}
            />
            <TouchableOpacity
              onPress={() => sendChatMessage()}
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: '#0F2942',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2, marginBottom: 14 },
  sectionCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    marginBottom: 14,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  helplineRow: { flexDirection: 'row', gap: 10 },
  helplineCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
  },
  helplineIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  helplineNum: { fontSize: 17, fontWeight: '800' },
  helplineLabel: { fontSize: 10, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  heatmapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  heatmapBtnText: { fontSize: 11, fontWeight: '700', color: '#0F2942' },
  heatmapBox: {
    height: 130,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#BBF7D0',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  heatZone: { position: 'absolute', borderRadius: 999 },
  heatGreen: { width: 280, height: 180, backgroundColor: 'rgba(34,197,94,0.35)' },
  heatAmber: { width: 170, height: 120, backgroundColor: 'rgba(245,158,11,0.45)' },
  heatRed: { width: 95, height: 75, backgroundColor: 'rgba(220,38,38,0.55)' },
  pinCenter: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 4,
    elevation: 4,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 10,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 11, fontWeight: '600' },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    gap: 12,
  },
  guideIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  shelterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  shelterName: { fontSize: 14, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  stepRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  stepNum: { fontWeight: '800', color: '#0D9488', fontSize: 14 },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
