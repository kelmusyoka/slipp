import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme, ksh } from '../../lib/theme';

const RECENT = [
  { m: 'Naivas Supermarket', c: 'Groceries', t: 4250, color: theme.brand },
  { m: 'Total Energies', c: 'Fuel', t: 3000, color: '#2F6BD6' },
  { m: 'Kenya Power', c: 'Utilities', t: 8640, color: theme.amber },
];

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 13, color: theme.muted }}>Welcome back</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: theme.ink }}>Acme Traders</Text>
          </View>
          <View style={{ backgroundColor: theme.ink, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>3 unsynced</Text>
          </View>
        </View>

        <Pressable onPress={() => router.push('/camera')} style={styles.capture}>
          <Text style={{ fontSize: 30 }}>📷</Text>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 6 }}>Capture a receipt</Text>
          <Text style={{ color: '#FCE3D4', fontSize: 12.5, marginTop: 2 }}>Snap it — Slipp reads the rest</Text>
        </Pressable>

        <Text style={{ fontSize: 15, fontWeight: '700', color: theme.ink }}>Recent</Text>
        {RECENT.map((r, i) => (
          <Pressable key={i} onPress={() => router.push('/review')} style={styles.row}>
            <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#EDE9E3', alignItems: 'center', justifyContent: 'center' }}>
              <Text>🧾</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14.5, fontWeight: '600', color: theme.ink }}>{r.m}</Text>
              <Text style={{ fontSize: 12, color: r.color, fontWeight: '600' }}>● {r.c}</Text>
            </View>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.ink }}>{ksh(r.t)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  capture: {
    backgroundColor: theme.brand, borderRadius: 18, padding: 24, alignItems: 'center',
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff',
    borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 12,
  },
});
