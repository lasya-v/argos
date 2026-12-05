import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';

interface FundRow {
  id: string;
  type: 'donation' | 'expense';
  amount: number;
  category: string;
  area: string;
  description: string;
  created_at: string;
}

const CATEGORIES = [
  { name: 'Food', color: '#EA580C' },
  { name: 'Medical', color: '#2563EB' },
  { name: 'Shelter', color: '#0D9488' },
  { name: 'Infrastructure', color: '#64748B' },
];

const SAMPLE_FUNDS: FundRow[] = [
  { id: 's1', type: 'donation', amount: 125000, category: 'General', area: 'Central', description: 'Government Relief Scheme Pool (Sample)', created_at: new Date().toISOString() },
  { id: 's2', type: 'expense', amount: 42000, category: 'Food', area: 'Shivajinagar', description: 'Relief kit distributed in Shivajinagar', created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 's3', type: 'expense', amount: 28000, category: 'Medical', area: 'Central', description: 'Medical aid sent to affected areas', created_at: new Date(Date.now() - 14400000).toISOString() },
  { id: 's4', type: 'expense', amount: 18000, category: 'Shelter', area: 'RR Nagar', description: 'Shelter mats and solar lanterns', created_at: new Date(Date.now() - 28800000).toISOString() },
];

export const FundsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [funds, setFunds] = useState<FundRow[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [usageModalOpen, setUsageModalOpen] = useState(false);

  const fetchFunds = async () => {
    setRefreshing(true);
    try {
      const { data, error } = await supabase
        .from('relief_funds')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        setFunds(data as FundRow[]);
        setIsSample(false);
      } else {
        setFunds(SAMPLE_FUNDS);
        setIsSample(true);
      }
    } catch {
      setFunds(SAMPLE_FUNDS);
      setIsSample(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFunds();
  }, []);

  const totalReceived = funds
    .filter((f) => f.type === 'donation')
    .reduce((sum, f) => sum + Number(f.amount), 0);
  const totalSpent = funds
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + Number(f.amount), 0);
  const balance = totalReceived - totalSpent;
  const expenses = funds.filter((f) => f.type === 'expense');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: 'transparent' }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchFunds} />}
    >
      <Text style={[styles.heading, { color: colors.text }]}>{t('reliefFunds')}</Text>
      <Text style={[styles.sub, { color: colors.subtext }]}>
        {t('fundsSub')}
      </Text>

      {isSample && (
        <View style={styles.sampleBanner}>
          <Text style={styles.sampleBannerText}>
            Previewing sample data · Connect Supabase records to view live ledger
          </Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 30 }} />
      ) : (
        <>
          {/* 1. Summary Cards */}
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: '#0F2942' }]}>
              <Text style={styles.summaryLabel}>{t('totalReceived')}</Text>
              <Text style={styles.summaryVal}>₹{totalReceived.toLocaleString('en-IN')}</Text>
              <Text style={styles.summarySub}>From Government Schemes</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: '#0F5A63' }]}>
              <View style={styles.spentHeader}>
                <Text style={styles.summaryLabel}>{t('totalSpent')}</Text>
                <View style={styles.walletBadge}>
                  <Ionicons name="wallet-outline" size={14} color="#FFF" />
                </View>
              </View>
              <Text style={styles.summaryVal}>₹{totalSpent.toLocaleString('en-IN')}</Text>
              <Text style={styles.summarySub}>For Relief Operations</Text>
            </View>
          </View>

          {/* 2. Remaining Balance + Track Usage */}
          <View
            style={[
              styles.card,
              styles.balanceRow,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View>
              <Text style={[styles.cardLabel, { color: colors.subtext }]}>{t('remainingBalance')}</Text>
              <Text style={[styles.balanceVal, { color: colors.text }]}>
                ₹{balance.toLocaleString('en-IN')}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.trackBtn}
              onPress={() => setUsageModalOpen(true)}
              accessibilityLabel="Track Usage"
            >
              <Text style={styles.trackBtnText}>Track Usage →</Text>
            </TouchableOpacity>
          </View>

          {/* 3. Spending by Category */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('spendingByCategory')}</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {CATEGORIES.map((cat) => {
              const catSum = expenses
                .filter((f) => f.category === cat.name)
                .reduce((sum, f) => sum + Number(f.amount), 0);
              const pct = totalSpent > 0 ? Math.min(100, Math.round((catSum / totalSpent) * 100)) : 0;
              return (
                <View key={cat.name} style={styles.barRow}>
                  <View style={styles.barHeader}>
                    <Text style={[styles.barLabel, { color: colors.text }]}>{cat.name}</Text>
                    <Text style={[styles.barLabel, { color: colors.text }]}>
                      ₹{catSum.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: cat.color }]} />
                  </View>
                </View>
              );
            })}
          </View>

          {/* 4. Recent Activity */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('recentActivity')}</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {expenses.slice(0, 4).map((f, idx) => (
              <View
                key={f.id}
                style={[
                  styles.activityRow,
                  idx < Math.min(expenses.length, 4) - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={styles.checkCircle}>
                  <Ionicons name="checkmark" size={14} color="#0D9488" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.activityTitle, { color: colors.text }]}>
                    {f.description || f.category}
                  </Text>
                  <Text style={{ color: colors.subtext, fontSize: 11, marginTop: 2 }}>
                    {f.area} · {f.category}
                  </Text>
                </View>
                <Text style={styles.expenseAmount}>
                  -₹{Number(f.amount).toLocaleString('en-IN')}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Detailed Transaction History Modal */}
      <Modal
        visible={usageModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setUsageModalOpen(false)}
      >
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Transaction History</Text>
              <TouchableOpacity onPress={() => setUsageModalOpen(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              {funds.map((f) => (
                <View
                  key={f.id}
                  style={[styles.txRow, { borderBottomColor: colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activityTitle, { color: colors.text }]}>
                      {f.description || f.category}
                    </Text>
                    <Text style={{ color: colors.subtext, fontSize: 11, marginTop: 2 }}>
                      {f.area} · {f.category}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: '800',
                      fontSize: 14,
                      color: f.type === 'donation' ? '#16A34A' : '#DC2626',
                    }}
                  >
                    {f.type === 'donation' ? '+' : '-'}₹{Number(f.amount).toLocaleString('en-IN')}
                  </Text>
                </View>
              ))}
            </ScrollView>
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
  sub: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  sampleBanner: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 12,
  },
  sampleBannerText: { color: '#92400E', fontSize: 11, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  summaryCard: { flex: 1, borderRadius: 18, padding: 16, elevation: 2 },
  spentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: { color: '#E2E8F0', fontSize: 12, fontWeight: '700' },
  summaryVal: { color: '#FFF', fontSize: 22, fontWeight: '900', marginTop: 4 },
  summarySub: { color: '#CBD5E1', fontSize: 10, marginTop: 4 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 12, elevation: 1 },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 12, fontWeight: '600' },
  balanceVal: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  trackBtn: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  trackBtnText: { color: '#0F5A63', fontWeight: '700', fontSize: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 4, marginBottom: 8 },
  barRow: { marginBottom: 12 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { fontSize: 13, fontWeight: '700' },
  barTrack: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTitle: { fontSize: 13, fontWeight: '700' },
  expenseAmount: { color: '#0F172A', fontWeight: '800', fontSize: 13 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
});
