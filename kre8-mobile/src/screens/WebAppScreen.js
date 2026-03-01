import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, StatusBar } from 'react-native';
import { WebView } from 'react-native-webview';

const FRONTEND_URL = 'https://kre8.onrender.com';

export default function WebAppScreen() {
  const webViewRef = useRef(null);
  const [loading, setLoading] = useState(true);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0a" />
      <View style={styles.header}>
        <Text style={styles.title}>KRE8</Text>
      </View>

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Loading KRE8...</Text>
        </View>
      ) : null}

      <WebView
        ref={webViewRef}
        source={{ uri: FRONTEND_URL }}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={() => {}}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        allowsBackForwardNavigationGestures={Platform.OS === 'ios'}
        style={{ backgroundColor: '#0a0a0a' }}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        allowsFullscreenVideo={false}
        allowsAirPlayForMediaPlayback={false}
        allowsPictureInPictureMediaPlayback={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  header: {
    height: 56,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a0a0a',
  },
  title: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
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
    backgroundColor: 'rgba(10,10,10,0.9)',
  },
  loadingText: { color: '#ffffff' },
});
