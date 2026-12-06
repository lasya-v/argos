import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, StatusBar, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Header } from './components/Header';
import { ArgosBackground } from './components/ArgosBackground';
import { SplashScreen } from './components/SplashScreen';
import { SosScreen } from './screens/SosScreen';
import { FeedScreen } from './screens/FeedScreen';
import { HelpScreen } from './screens/HelpScreen';
import { FundsScreen } from './screens/FundsScreen';
import { AuthScreen } from './screens/AuthScreen';
import { getPendingSosQueue, syncPendingSos } from './services/sosService';
import { supabase } from './lib/supabase';

type TabKey = 'SOS' | 'Feed' | 'Help' | 'Funds';

const TABS: { key: TabKey; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { key: 'SOS', icon: 'home', label: 'SOS' },
  { key: 'Feed', icon: 'options-outline', label: 'Feed' },
  { key: 'Help', icon: 'help-circle-outline', label: 'Help' },
  { key: 'Funds', icon: 'logo-usd', label: 'Funds' },
];

function MainApp() {
  const { isDark, colors } = useTheme();
  const { t: tr } = useLanguage();
  const [showSplash, setShowSplash] = useState(true);
  const [userName, setUserName] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('SOS');
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshQueue = async () => {
    const q = await getPendingSosQueue();
    setPendingCount(q.length);
  };

  const handleSyncNow = async () => {
    await syncPendingSos();
    await refreshQueue();
  };

  useEffect(() => {
    refreshQueue();
    const unsubscribe = NetInfo.addEventListener(async (state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      if (online) {
        await syncPendingSos();
        await refreshQueue();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserName(null);
  };

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!userName) {
    return <AuthScreen onAuthSuccess={(name) => setUserName(name)} />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <Header
        isOnline={isOnline}
        pendingCount={pendingCount}
        onSyncNow={handleSyncNow}
        onLogout={handleLogout}
        userName={userName}
      />

      <ArgosBackground>
        <View style={styles.body}>
          {activeTab === 'SOS' && <SosScreen onQueueChange={refreshQueue} />}
          {activeTab === 'Feed' && <FeedScreen />}
          {activeTab === 'Help' && <HelpScreen />}
          {activeTab === 'Funds' && <FundsScreen />}
        </View>
      </ArgosBackground>

      <View style={[styles.tabBar, { backgroundColor: colors.tabBar, borderTopColor: colors.border }]}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          const activeColor = '#DC2626';
          const inactiveColor = '#64748B';
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={styles.tabItem}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Ionicons
                name={t.icon}
                size={20}
                color={active ? activeColor : inactiveColor}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? activeColor : inactiveColor,
                    fontWeight: active ? '700' : '500',
                  },
                ]}
              >
                {tr(t.key.toLowerCase())}
              </Text>
              {active && <View style={styles.activeUnderline} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'android' ? 10 : 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  tabLabel: { fontSize: 11, marginTop: 2 },
  activeUnderline: {
    width: 24,
    height: 2.5,
    backgroundColor: '#DC2626',
    borderRadius: 2,
    marginTop: 3,
  },
});
