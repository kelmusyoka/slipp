import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';
import { getCapture, setCapture } from '../lib/capture-store';
import { extractReceipt } from '../lib/extract';
import { uploadReceiptFromLibrary } from '../lib/upload';

/** Calls the OCR edge function on the captured image, then goes to Review. */
export default function Processing() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Animated.timing(progress, { toValue: 0.9, duration: 4000, useNativeDriver: false }).start();
    let cancelled = false;

    (async () => {
      const cap = getCapture();
      if (!cap.imageBase64) {
        router.replace('/review');
        return;
      }
      try {
        const extracted = await extractReceipt(cap.imageBase64, cap.mediaType);
        if (cancelled) return;
        setCapture({ extracted, error: undefined });
        Animated.timing(progress, { toValue: 1, duration: 250, useNativeDriver: false }).start(() => {
          if (!cancelled) router.replace('/review');
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not read the receipt.');
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  if (error) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.center}>
          <Text style={{ fontSize: 40 }}>⚠️</Text>
          <Text style={styles.errTitle}>Couldn't read that one</Text>
          <Text style={styles.errSub}>{error}</Text>
          <Pressable onPress={() => router.replace('/camera')} style={styles.primary}><Text style={styles.primaryTxt}>Try again</Text></Pressable>
          <Pressable onPress={() => uploadReceiptFromLibrary(router)} style={{ marginTop: 16 }}>
            <Text style={styles.secondary}>Upload a photo instead</Text>
          </Pressable>
          <Pressable onPress={() => { setCapture({ extracted: null }); router.replace('/review'); }} style={{ marginTop: 14 }}>
            <Text style={styles.secondary}>Enter details manually</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.center}>
        <View style={styles.paper} />
        <Text style={styles.title}>Reading your receipt…</Text>
        <Text style={styles.sub}>Extracting fields & Kenyan tax details</Text>
        <View style={styles.track}><Animated.View style={[styles.fill, { width }]} /></View>
        <Text style={styles.note}>This can take a few seconds</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  paper: { width: 150, height: 200, backgroundColor: '#2A2A28', borderRadius: 10, marginBottom: 30 },
  title: { color: '#fff', fontSize: 21, fontWeight: '800', marginBottom: 6 },
  sub: { color: theme.muted, fontSize: 13.5, marginBottom: 26, textAlign: 'center' },
  track: { width: '100%', maxWidth: 280, height: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 6, overflow: 'hidden', marginBottom: 16 },
  fill: { height: '100%', backgroundColor: theme.brand, borderRadius: 6 },
  note: { color: theme.muted, fontSize: 12 },
  errTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 10, marginBottom: 6 },
  errSub: { color: theme.muted, fontSize: 13.5, textAlign: 'center', marginBottom: 24, lineHeight: 19 },
  primary: { backgroundColor: theme.brand, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14 },
  primaryTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondary: { color: '#CFCEC9', fontSize: 14, fontWeight: '600' },
});
