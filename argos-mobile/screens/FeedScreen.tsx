import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  StyleSheet,
  RefreshControl,
  Share,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { getOfflineLocation } from '../services/sosService';

interface Advisory {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  area: string;
  created_at: string;
}

interface CitizenReport {
  id: string;
  category: string;
  description: string;
  photo_url?: string | null;
  status: 'open' | 'in_progress' | 'resolved';
  upvotes: number;
  created_at: string;
}

const REPORT_CATEGORIES = ['Blocked Drain', 'Damaged Road', 'Power/Water', 'Flooding', 'Other'];

const UPVOTED_KEY = 'argos_upvoted_reports';
const MY_REPORTS_KEY = 'argos_my_reports';

export const FeedScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'all' | 'reported' | 'resolved'>('all');
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [myReportIds, setMyReportIds] = useState<string[]>([]);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);

  // 3-option Report Sheet + Submit Form Modal
  const [sheetOpen, setSheetOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('Blocked Drain');
  const [newDescription, setNewDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [quickPost, setQuickPost] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedReport, setSelectedReport] = useState<CitizenReport | null>(null);

  const fetchFeed = async () => {
    setRefreshing(true);
    const [{ data: adv }, { data: rep }] = await Promise.all([
      supabase.from('advisories').select('*').order('created_at', { ascending: false }),
      supabase.from('citizen_reports').select('*').order('upvotes', { ascending: false }),
    ]);
    if (adv) setAdvisories(adv as Advisory[]);
    if (rep) setReports(rep as CitizenReport[]);
    setRefreshing(false);
  };

  useEffect(() => {
    AsyncStorage.getItem(UPVOTED_KEY).then((v) => v && setLikedIds(JSON.parse(v)));
    AsyncStorage.getItem(MY_REPORTS_KEY).then((v) => v && setMyReportIds(JSON.parse(v)));
    fetchFeed();
    const channel = supabase
      .channel('feed-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'citizen_reports' }, fetchFeed)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'advisories' }, fetchFeed)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleUpvote = async (report: CitizenReport) => {
    if (likedIds[report.id]) {
      Alert.alert('Already Upvoted', 'You can only upvote a report once.');
      return;
    }
    const next = report.upvotes + 1;
    const updatedLikes = { ...likedIds, [report.id]: true };
    setLikedIds(updatedLikes);
    await AsyncStorage.setItem(UPVOTED_KEY, JSON.stringify(updatedLikes));
    setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, upvotes: next } : r)));
    const { error } = await supabase
      .from('citizen_reports')
      .update({ upvotes: next })
      .eq('id', report.id);
    if (error) {
      Alert.alert('Upvote Error', error.message);
    }
  };

  const handleDeleteReport = (reportId: string) => {
    Alert.alert('Delete Report', 'Are you sure you want to delete your report?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('citizen_reports').delete().eq('id', reportId);
          if (error) {
            Alert.alert('Delete Error', error.message);
          } else {
            setSelectedReport(null);
            fetchFeed();
          }
        },
      },
    ]);
  };

  const handleShare = async (title: string, body: string) => {
    try {
      await Share.share({ message: `${title}\n\n${body}\n\n— Shared via Argos` });
    } catch {
      // Ignore share cancel
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access to attach an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.4,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setPhotoBase64(result.assets[0].base64 || null);
    }
  };

  const uploadPhotoIfPresent = async (): Promise<string | null> => {
    if (!photoUri) return null;
    try {
      const fileName = `report_${Date.now()}.jpg`;
      const response = await fetch(photoUri);
      const arrayBuffer = await response.arrayBuffer();
      const { error } = await supabase.storage
        .from('report-photos')
        .upload(fileName, arrayBuffer, { contentType: 'image/jpeg' });
      if (error) {
        return photoBase64 ? `data:image/jpeg;base64,${photoBase64}` : null;
      }
      const { data } = supabase.storage.from('report-photos').getPublicUrl(fileName);
      return data.publicUrl;
    } catch {
      return photoBase64 ? `data:image/jpeg;base64,${photoBase64}` : null;
    }
  };

  const handleSubmitReport = async (descriptionText: string) => {
    if (!descriptionText.trim()) {
      Alert.alert('Missing details', 'Please describe the issue.');
      return;
    }
    setSubmitting(true);
    try {
      let lat: number | null = null;
      let lng: number | null = null;
      try {
        const loc = await getOfflineLocation();
        lat = loc.lat;
        lng = loc.lng;
      } catch {
        // Location optional
      }
      const photo_url = await uploadPhotoIfPresent();
      if (editingReportId) {
        const { error } = await supabase
          .from('citizen_reports')
          .update({
            category: newCategory,
            description: descriptionText.trim(),
            ...(photo_url ? { photo_url } : {}),
          })
          .eq('id', editingReportId);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from('citizen_reports')
          .insert({
            category: newCategory,
            description: descriptionText.trim(),
            photo_url,
            lat,
            lng,
            status: 'open',
            upvotes: 1,
          })
          .select('id')
          .single();
        if (error) throw error;
        if (inserted?.id) {
          const nextMine = [...myReportIds, inserted.id];
          setMyReportIds(nextMine);
          await AsyncStorage.setItem(MY_REPORTS_KEY, JSON.stringify(nextMine));
        }
      }
      setEditingReportId(null);
      setNewDescription('');
      setPhotoUri(null);
      setPhotoBase64(null);
      setQuickPost('');
      setReportModalOpen(false);
      fetchFeed();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredReports = reports.filter((r) => {
    if (filter === 'resolved') return r.status === 'resolved';
    if (filter === 'reported') return r.status !== 'resolved';
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchFeed} />}
      >
        <Text style={[styles.heading, { color: colors.text }]}>{t('civicFeed')}</Text>
        <Text style={[styles.sub, { color: colors.subtext }]}>{t('feedSub')}</Text>

        {/* Quick Compose Bar matching reference */}
        <View style={[styles.composeBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.composeAvatar}>
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>K</Text>
          </View>
          <TextInput
            placeholder="What's on your mind?"
            placeholderTextColor={colors.subtext}
            value={quickPost}
            onChangeText={setQuickPost}
            onSubmitEditing={() => quickPost.trim() && handleSubmitReport(quickPost)}
            style={[styles.composeInput, { color: colors.text }]}
          />
          <TouchableOpacity
            onPress={() => (quickPost.trim() ? handleSubmitReport(quickPost) : setSheetOpen(true))}
            style={styles.composeAction}
          >
            <Text style={{ color: '#0F2942', fontWeight: '700', fontSize: 12 }}>
              {quickPost.trim() ? 'Post' : 'Report'}
            </Text>
          </TouchableOpacity>
        </View>

        {filter !== 'all' && (
          <View style={styles.activeFilterRow}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
              Showing: {filter === 'resolved' ? 'Resolved Issues' : 'Reported Issues'}
            </Text>
            <TouchableOpacity onPress={() => setFilter('all')}>
              <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>Clear</Text>
            </TouchableOpacity>
          </View>
        )}

        {filter === 'all' &&
          advisories.map((adv) => (
            <View
              key={adv.id}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.postTop}>
                <View style={[styles.postAvatar, { backgroundColor: '#0F2942' }]}>
                  <Text style={{ color: '#FFF', fontWeight: '800' }}>G</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.authorName, { color: colors.text }]}>
                    Disaster Management ✓
                  </Text>
                  <Text style={[styles.handle, { color: colors.subtext }]}>
                    @DMIndia · {adv.area}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        adv.severity === 'critical'
                          ? '#FEE2E2'
                          : adv.severity === 'warning'
                          ? '#FEF3C7'
                          : '#DBEAFE',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color:
                        adv.severity === 'critical'
                          ? '#991B1B'
                          : adv.severity === 'warning'
                          ? '#92400E'
                          : '#1E40AF',
                    }}
                  >
                    {adv.severity.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={[styles.postTitle, { color: colors.text }]}>{adv.title}</Text>
              <Text style={[styles.cardBody, { color: colors.subtext }]}>{adv.message}</Text>
              <View style={styles.actionRow}>
                <TouchableOpacity onPress={() => handleShare(adv.title, adv.message)}>
                  <Text style={[styles.actionText, { color: colors.subtext }]}>↗ Share</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

        {filteredReports.map((rep) => (
          <TouchableOpacity
            key={rep.id}
            activeOpacity={0.9}
            onPress={() => setSelectedReport(rep)}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.postTop}>
              <View style={[styles.postAvatar, { backgroundColor: '#0D9488' }]}>
                <Text style={{ color: '#FFF', fontWeight: '800' }}>C</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.authorName, { color: colors.text }]}>{rep.category}</Text>
                <Text style={[styles.handle, { color: colors.subtext }]}>@citizen_report</Text>
              </View>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      rep.status === 'resolved'
                        ? '#DCFCE7'
                        : rep.status === 'in_progress'
                        ? '#DBEAFE'
                        : '#FFEDD5',
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color:
                      rep.status === 'resolved'
                        ? '#166534'
                        : rep.status === 'in_progress'
                        ? '#1E40AF'
                        : '#9A3412',
                  }}
                >
                  {rep.status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.cardBody, { color: colors.subtext }]}>{rep.description}</Text>
            {rep.photo_url ? (
              <Image
                source={{ uri: rep.photo_url }}
                style={{ width: '100%', height: 160, borderRadius: 12, marginTop: 10 }}
                resizeMode="cover"
              />
            ) : null}
            <View style={styles.actionRow}>
              <TouchableOpacity onPress={() => handleUpvote(rep)}>
                <Text
                  style={[
                    styles.actionText,
                    { color: likedIds[rep.id] ? '#DC2626' : colors.primary },
                  ]}
                >
                  ♥ {rep.upvotes} Upvote
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleShare(rep.category, rep.description)}>
                <Text style={[styles.actionText, { color: colors.subtext }]}>↗ Share</Text>
              </TouchableOpacity>
              {myReportIds.includes(rep.id) && (
                <>
                  <TouchableOpacity
                    onPress={() => {
                      setEditingReportId(rep.id);
                      setNewCategory(rep.category);
                      setNewDescription(rep.description);
                      setReportModalOpen(true);
                    }}
                  >
                    <Text style={[styles.actionText, { color: '#0D9488' }]}>✎ Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteReport(rep.id)}>
                    <Text style={[styles.actionText, { color: '#DC2626' }]}>🗑 Delete</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Floating Compose / Report Button */}
      <TouchableOpacity style={styles.fab} onPress={() => setSheetOpen(true)}>
        <Text style={styles.fabText}>✎</Text>
      </TouchableOpacity>

      {/* 3-Option Report Issue Bottom Sheet matching reference */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Report Issue</Text>
            <Text style={[styles.sheetSub, { color: colors.subtext }]}>
              Help us keep your community safe.
            </Text>

            <TouchableOpacity
              style={[styles.optionCard, { borderColor: colors.border }]}
              onPress={() => {
                setSheetOpen(false);
                setReportModalOpen(true);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: '#FEE2E2' }]}>
                <Text style={{ color: '#DC2626', fontWeight: '900' }}>!</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>Report Issue</Text>
                <Text style={[styles.optionSub, { color: colors.subtext }]}>
                  Submit a new issue (e.g. flood, power outage)
                </Text>
              </View>
              <Text style={{ color: colors.subtext, fontSize: 18 }}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionCard, { borderColor: colors.border }]}
              onPress={() => {
                setFilter('reported');
                setSheetOpen(false);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: '#DCFCE7' }]}>
                <Text style={{ color: '#0D9488', fontWeight: '900' }}>●</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>View Reported Issues</Text>
                <Text style={[styles.optionSub, { color: colors.subtext }]}>
                  See issues around your area
                </Text>
              </View>
              <Text style={{ color: colors.subtext, fontSize: 18 }}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionCard, { borderColor: colors.border }]}
              onPress={() => {
                setFilter('resolved');
                setSheetOpen(false);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: '#DBEAFE' }]}>
                <Text style={{ color: '#2563EB', fontWeight: '900' }}>✓</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>View Resolved Issues</Text>
                <Text style={[styles.optionSub, { color: colors.subtext }]}>
                  Check what has been addressed by authorities
                </Text>
              </View>
              <Text style={{ color: colors.subtext, fontSize: 18 }}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.closeSheetBtn}
              onPress={() => setSheetOpen(false)}
            >
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 15 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Submit New Report Modal */}
      <Modal
        visible={reportModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalOpen(false)}
      >
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Submit Civic Issue</Text>
            <View style={styles.catRow}>
              {REPORT_CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setNewCategory(c)}
                  style={[
                    styles.catChip,
                    { backgroundColor: newCategory === c ? '#0F2942' : colors.bg },
                  ]}
                >
                  <Text style={{ color: newCategory === c ? '#FFF' : colors.text, fontSize: 12 }}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              placeholder="Describe the issue (location, severity)..."
              placeholderTextColor={colors.subtext}
              value={newDescription}
              onChangeText={setNewDescription}
              multiline
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            />
            <TouchableOpacity
              onPress={pickImage}
              style={{
                marginTop: 10,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                {photoUri ? '✓ Photo Attached (Tap to Change)' : '+ Attach Photo'}
              </Text>
            </TouchableOpacity>
            {photoUri && (
              <Image
                source={{ uri: photoUri }}
                style={{ width: '100%', height: 110, borderRadius: 10, marginTop: 8 }}
                resizeMode="cover"
              />
            )}
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setReportModalOpen(false)} style={styles.cancelBtn}>
                <Text style={{ color: colors.subtext, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleSubmitReport(newDescription)}
                disabled={submitting}
                style={styles.submitBtn}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Detail & Enlarged Image Modal */}
      <Modal
        visible={Boolean(selectedReport)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReport(null)}
      >
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 0 }]}>
                {selectedReport?.category}
              </Text>
              <TouchableOpacity onPress={() => setSelectedReport(null)}>
                <Text style={{ color: colors.subtext, fontSize: 20, fontWeight: '700' }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Status Progress Bar */}
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
              {(['open', 'in_progress', 'resolved'] as const).map((st) => {
                const active = selectedReport?.status === st;
                return (
                  <View
                    key={st}
                    style={{
                      flex: 1,
                      paddingVertical: 6,
                      borderRadius: 8,
                      alignItems: 'center',
                      backgroundColor: active ? '#0F2942' : colors.bg,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: active ? '#FFF' : colors.subtext }}>
                      {st.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text style={[styles.cardBody, { color: colors.text, marginBottom: 12 }]}>
              {selectedReport?.description}
            </Text>

            {selectedReport?.photo_url ? (
              <Image
                source={{ uri: selectedReport.photo_url }}
                style={{ width: '100%', height: 260, borderRadius: 14, marginBottom: 12 }}
                resizeMode="contain"
              />
            ) : (
              <Text style={{ color: colors.subtext, fontSize: 12, marginBottom: 12 }}>
                No photo attached to this report.
              </Text>
            )}

            <TouchableOpacity
              style={styles.closeSheetBtn}
              onPress={() => setSelectedReport(null)}
            >
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 90 },
  heading: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  composeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    marginBottom: 14,
    gap: 10,
  },
  composeAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0F2942',
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeInput: { flex: 1, fontSize: 14 },
  composeAction: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  activeFilterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  card: { borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 12 },
  postTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  postAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: { fontSize: 14, fontWeight: '700' },
  handle: { fontSize: 11 },
  postTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cardBody: { fontSize: 13, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 20, marginTop: 12 },
  actionText: { fontSize: 13, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0F2942',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  fabText: { color: '#FFF', fontWeight: '700', fontSize: 22 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  sheetTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  sheetSub: { fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  optionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: { fontSize: 15, fontWeight: '700' },
  optionSub: { fontSize: 12, marginTop: 2 },
  closeSheetBtn: {
    backgroundColor: '#0F2942',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 90, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 14 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 14 },
  submitBtn: { backgroundColor: '#0F2942', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
});
