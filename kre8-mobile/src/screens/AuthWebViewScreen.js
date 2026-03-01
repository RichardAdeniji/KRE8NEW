import React, { useCallback, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import apiClient from 'shared/api/client';

const FRONTEND_BASE = 'https://kre8.onrender.com';

export default function AuthWebViewScreen({ route, navigation }) {
  const { mode } = route.params || { mode: 'login' };
  const startUrl = mode === 'signup' ? `${FRONTEND_BASE}/signup` : `${FRONTEND_BASE}/login`;

  const webViewRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);

  const tryExtractTokenFromUrl = (url) => {
    try {
      const u = new URL(url);
      const token = u.searchParams.get('token') || u.searchParams.get('jwt');
      return token;
    } catch {
      return null;
    }
  };

  const persistTokenAndClose = useCallback(async (token) => {
    if (!token) return false;
    try {
      await apiClient.storage.setItem('kre8_token', token);
      setStatus('Logged in. Closing...');
      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });
      return true;
    } catch (e) {
      console.error('Failed to persist token:', e);
      return false;
    }
  }, [navigation]);

  const onNavStateChange = useCallback(async (navState) => {
    const { url } = navState;

    if (!url) return;

    // If the web flow lands on /profile we consider auth success.
    // Token handoff is preferred, but many apps use cookie sessions.
    // Here we attempt both:
    // 1) token query param (if you add it later)
    // 2) cookie-based session -> try calling backend /users/profile (requires token, so only works if token exists)

    const token = tryExtractTokenFromUrl(url);
    if (token) {
      await persistTokenAndClose(token);
      return;
    }

    try {
      const u = new URL(url);
      if (u.origin === FRONTEND_BASE && u.pathname.startsWith('/profile')) {
        setStatus('Login detected (redirected to profile).');
        // No token handoff detected yet; user will remain unauthenticated in native.
        // We keep the WebView open so the user can use the web UI.
      }
    } catch {
      // ignore
    }
  }, [persistTokenAndClose]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{mode === 'signup' ? 'Sign Up' : 'Login'}</Text>
        <View style={{ width: 60 }} />
      </View>

      {status ? (
        <View style={styles.statusBar}>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : null}

      <WebView
        ref={webViewRef}
        source={{ uri: startUrl }}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={onNavStateChange}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    height: 56,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backBtn: { width: 60, paddingVertical: 8 },
  backText: { color: '#007AFF', fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  statusBar: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#f7f7f7' },
  statusText: { color: '#333' },
  loadingOverlay: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    zIndex: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  loadingText: { color: '#333' },
});
