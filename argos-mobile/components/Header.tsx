import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Switch, StyleSheet, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage, LangCode } from '../context/LanguageContext';

interface HeaderProps {
  isOnline: boolean;
  pendingCount: number;
  onSyncNow: () => void;
  onLogout: () => void;
  userName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  isOnline,
  pendingCount,
  onSyncNow,
  onLogout,
  userName = 'K',
}) => {
  const { isDark, toggleTheme, colors } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg, borderBottomColor: colors.border }]}>
      <View style={styles.brandRow}>
        <Image
          source={require('../assets/argos-logo.jpg')}
          style={styles.logoImg}
          resizeMode="contain"
        />
        <View>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.text }]}>Argos</Text>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: isOnline ? '#DCFCE7' : '#FEF3C7' },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: isOnline ? '#16A34A' : '#D97706' },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: isOnline ? '#166534' : '#92400E' },
                ]}
              >
                {isOnline ? 'Online' : 'Offline · SMS Ready'}
              </Text>
            </View>
          </View>
          <Text style={[styles.tagline, { color: colors.subtext }]}>{t('tagline')}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.avatar, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}
        onPress={() => setMenuOpen(true)}
      >
        <Text style={[styles.avatarText, { color: colors.text }]}>{userName[0].toUpperCase()}</Text>
      </TouchableOpacity>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuOpen(false)}
        >
          <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.menuHeader, { color: colors.text }]}>Citizen Profile</Text>
            <Text style={[styles.menuSub, { color: colors.subtext }]}>Ward 24 · Bengaluru</Text>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.menuRow}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>{t('darkMode')}</Text>
              <Switch value={isDark} onValueChange={toggleTheme} />
            </View>

            <Text style={[styles.menuLabel, { color: colors.text, marginBottom: 6 }]}>
              {t('language')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'kn', label: 'ಕನ್ನಡ' },
                  { code: 'hi', label: 'हिन्दी' },
                ] as { code: LangCode; label: string }[]
              ).map((item) => (
                <TouchableOpacity
                  key={item.code}
                  onPress={() => setLang(item.code)}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    borderRadius: 8,
                    alignItems: 'center',
                    backgroundColor: lang === item.code ? '#0F2942' : colors.bg,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: lang === item.code ? '#FFF' : colors.text,
                    }}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.menuRow}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>
                Offline Queue: {pendingCount}
              </Text>
              {pendingCount > 0 && (
                <TouchableOpacity onPress={onSyncNow} style={styles.syncBtn}>
                  <Text style={styles.syncBtnText}>Sync</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: '#DC2626', marginBottom: 8 }]}
              onPress={() => {
                setMenuOpen(false);
                onLogout();
              }}
            >
              <Text style={styles.closeBtnText}>Log Out</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.primary }]}
              onPress={() => setMenuOpen(false)}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoImg: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '800' },
  tagline: { fontSize: 11, fontWeight: '500' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    gap: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: '700' },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 70,
    paddingRight: 16,
  },
  dropdown: {
    width: 240,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    elevation: 6,
  },
  menuHeader: { fontSize: 16, fontWeight: '700' },
  menuSub: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  menuLabel: { fontSize: 14, fontWeight: '500' },
  syncBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  closeBtn: {
    marginTop: 4,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
