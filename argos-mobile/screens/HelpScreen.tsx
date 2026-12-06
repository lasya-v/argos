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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import * as Speech from 'expo-speech';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { useLanguage, GuideItem } from '../context/LanguageContext';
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
