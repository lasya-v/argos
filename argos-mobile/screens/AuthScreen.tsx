import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Image,
  Linking,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

interface AuthScreenProps {
  onAuthSuccess: (userName: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter email and password.');
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() || 'Citizen' } },
        });
        if (error) throw error;
        Alert.alert('Account Created', 'You are now signed in!');
        onAuthSuccess(name.trim() || email.trim()[0].toUpperCase());
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        const display =
          data.user?.user_metadata?.full_name || email.trim()[0].toUpperCase();
        onAuthSuccess(display);
      }
    } catch (err: any) {
      Alert.alert('Auth Error', err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const completeOAuthFromUrl = async (url: string) => {
    const fragment = url.split('#')[1] || '';
    const query = url.split('?')[1]?.split('#')[0] || '';
    const fragParams = new URLSearchParams(fragment);
    const queryParams = new URLSearchParams(query);

    const access_token = fragParams.get('access_token');
    const refresh_token = fragParams.get('refresh_token');
    const code = queryParams.get('code');

    if (access_token && refresh_token) {
      const { data: sessionData, error: sessionErr } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (sessionErr) throw sessionErr;
      const display =
        sessionData.user?.user_metadata?.full_name ||
        sessionData.user?.email?.[0]?.toUpperCase() ||
        'G';
      onAuthSuccess(display);
      return true;
    } else if (code) {
      const { data: sessionData, error: sessionErr } =
        await supabase.auth.exchangeCodeForSession(code);
      if (sessionErr) throw sessionErr;
      const display =
        sessionData.user?.user_metadata?.full_name ||
        sessionData.user?.email?.[0]?.toUpperCase() ||
        'G';
      onAuthSuccess(display);
      return true;
    }
    return false;
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    let handled = false;
    const sub = Linking.addEventListener('url', async ({ url }) => {
      if (handled) return;
      try {
        const ok = await completeOAuthFromUrl(url);
        if (ok) {
          handled = true;
          WebBrowser.dismissBrowser();
        }
      } catch {
        // Fallback to openAuthSessionAsync result
      }
    });

    try {
      const hostUri = Constants.expoConfig?.hostUri;
      const redirectTo = hostUri
        ? `exp://${hostUri}/--/auth/callback`
        : makeRedirectUri({ path: 'auth/callback' });
      console.log('Argos Google redirectTo:', redirectTo);
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('No auth URL returned');

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (!handled && res.type === 'success' && res.url) {
        const ok = await completeOAuthFromUrl(res.url);
        if (!ok) {
          Alert.alert('Google Sign-In', `Add this exact URL in Supabase Redirect URLs:\n${redirectTo}`);
        }
      }
    } catch (err: any) {
      Alert.alert('Google Sign-In Error', err.message || 'Could not sign in with Google.');
    } finally {
      sub.remove();
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.brandBox}>
        <Image
          source={require('../assets/argos-logo.jpg')}
          style={{ width: 180, height: 72, marginBottom: 8 }}
          resizeMode="contain"
        />
        <Text style={styles.tagline}>Be Safe. Always.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {isSignUp ? 'Create Citizen Account' : 'Welcome Back'}
        </Text>

        {isSignUp && (
          <TextInput
            placeholder="Full Name"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
            style={styles.input}
          />
        )}

        <TextInput
          placeholder="Email Address"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
        />

        <TextInput
          placeholder="Password"
          placeholderTextColor="#94A3B8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleAuth}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>
            {loading ? 'Please wait...' : isSignUp ? 'Sign Up' : 'Sign In'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.googleBtn}
          onPress={handleGoogleSignIn}
          disabled={loading}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="logo-google" size={18} color="#4285F4" />
            <Text style={styles.googleBtnText}>Continue with Google</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setIsSignUp(!isSignUp)}
          style={styles.switchBtn}
        >
          <Text style={styles.switchText}>
            {isSignUp
              ? 'Already have an account? Sign In'
              : "Don't have an account? Sign Up"}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.guestBtn}
        onPress={() => onAuthSuccess('K')}
      >
        <Text style={styles.guestBtnText}>Continue as Citizen (Guest)</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EAF2FA',
    justifyContent: 'center',
    padding: 20,
  },
  brandBox: { alignItems: 'center', marginBottom: 24 },
  shield: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#0F2942',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  shieldText: { color: '#FFF', fontSize: 32, fontWeight: '900' },
  title: { fontSize: 28, fontWeight: '900', color: '#0F2942' },
  tagline: { fontSize: 13, fontWeight: '600', color: '#0D9488', marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 4,
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 14 },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  primaryBtn: {
    backgroundColor: '#0F2942',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  googleBtn: {
    marginTop: 10,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  googleBtnText: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  switchBtn: { marginTop: 14, alignItems: 'center' },
  switchText: { color: '#0D9488', fontWeight: '600', fontSize: 13 },
  guestBtn: {
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#0F2942',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  guestBtnText: { color: '#0F2942', fontWeight: '700', fontSize: 14 },
});
