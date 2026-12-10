import { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet, type DimensionValue } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

export default function Processing() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 2600, useNativeDriver: false }).start();
    const t = setTimeout(() => router.replace('/review'), 2800);
    return () => clearTimeout(t);
  }, [progress, router]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '86%'] });

  return (
    <View style={styles.root}>
      <View style={styles.paper}>
        {([['70%', 9], ['50%', 6], ['90%', 5], ['85%', 5], ['88%', 5], ['60%', 5], ['72%', 8]] as Array<[DimensionValue, number]>).map(([w, h], i) => (
          <View key={i} style={{ width: w, height: h, backgroundColor: '#E2DED6', borderRadius: 2, marginBottom: 8 }} />
        ))}
      </View>
      <Text style={styles.title}>Reading your receipt…</Text>
      <Text style={styles.sub}>Extracting fields & Kenyan tax details</Text>
      <View style={styles.track}><Animated.View style={[styles.fill, { width }]} /></View>
      <View style={{ gap: 14, width: '100%', maxWidth: 280 }}>
        <Step done label="Detected merchant & date" />
        <Step done label="Read ETIMS & control unit no." />
        <Step label="Calculating VAT & totals…" />
      </View>
      <Pressable onPress={() => router.replace('/review')} style={[styles.skip, { bottom: insets.bottom + 26 }]}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13.5 }}>Continue to review →</Text>
      </Pressable>
    </View>
  );
}

function Step({ label, done }: { label: string; done?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {done ? (
        <View style={styles.tick}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text></View>
      ) : (
        <View style={styles.spinner} />
      )}
      <Text style={{ fontSize: 13.5, color: '#E7E6E1' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.ink, alignItems: 'center', justifyContent: 'center', padding: 30 },
  paper: { width: 188, height: 256, backgroundColor: '#F3F1EC', borderRadius: 8, padding: 14 },
  title: { color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 30, marginBottom: 6 },
  sub: { color: theme.muted, fontSize: 13.5, marginBottom: 26, textAlign: 'center' },
  track: { width: '100%', maxWidth: 280, height: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 6, overflow: 'hidden', marginBottom: 26 },
  fill: { height: '100%', backgroundColor: theme.brand, borderRadius: 6 },
  tick: { width: 22, height: 22, borderRadius: 11, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center' },
  spinner: { width: 22, height: 22, borderRadius: 11, borderWidth: 2.5, borderColor: theme.brand, borderTopColor: 'transparent' },
  skip: { position: 'absolute', left: 30, right: 30, backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
});
