import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

export default function SaveConfirm() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; merchant?: string; total?: string; reclaim?: string }>();
  const merchant = params.merchant || 'Receipt';
  const total = params.total ? `KSh ${params.total}` : '';
  const reclaimable = params.reclaim ? Number(params.reclaim) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.center}>
        <View style={styles.check}><Text style={{ color: '#fff', fontSize: 44, fontWeight: '800' }}>✓</Text></View>
        <Text style={{ fontSize: 23, fontWeight: '800', color: theme.ink }}>Receipt saved</Text>
        <Text style={{ fontSize: 14, color: theme.muted, marginTop: 6 }}>
          {merchant}{total ? ` · ${total}` : ''}
        </Text>

        <View style={{ width: '100%', maxWidth: 300, marginTop: 28, gap: 11 }}>
          {reclaimable > 0 ? (
            <Card icon="↻" iconBg="#FFF0E6" iconColor={theme.brand} title="Added to VAT reclaim" sub="Valid tax invoice" tag={`+KSh ${reclaimable.toLocaleString('en-KE')}`} tagBg="#FDEFCF" tagColor={theme.amber} />
          ) : (
            <Card icon="✓" iconBg="#E3F5EC" iconColor={theme.green} title="Saved to your expenses" sub="Visible on your dashboard" tag="SAVED" tagBg="#E3F5EC" tagColor={theme.green} />
          )}
        </View>
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 20, gap: 10 }}>
        <Pressable onPress={() => router.replace('/camera')} style={styles.primary}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Capture another</Text></Pressable>
        {params.id && (
          <Pressable onPress={() => router.replace(`/receipt/${params.id}`)} style={styles.secondary}><Text style={{ color: theme.ink, fontWeight: '600', fontSize: 14 }}>View receipt</Text></Pressable>
        )}
        <Pressable onPress={() => router.replace('/')} style={{ padding: 4, alignItems: 'center' }}><Text style={{ color: theme.muted, fontWeight: '600', fontSize: 13.5 }}>Back to home</Text></Pressable>
      </View>
    </View>
  );
}

function Card({ icon, iconBg, iconColor, title, sub, tag, tagBg, tagColor }: { icon: string; iconBg: string; iconColor: string; title: string; sub: string; tag: string; tagBg: string; tagColor: string }) {
  return (
    <View style={styles.card}>
      <View style={[styles.ic, { backgroundColor: iconBg }]}><Text style={{ color: iconColor, fontWeight: '800', fontSize: 16 }}>{icon}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.ink }}>{title}</Text>
        <Text style={{ fontSize: 11.5, color: theme.muted }}>{sub}</Text>
      </View>
      <View style={{ backgroundColor: tagBg, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={{ fontSize: 10, fontWeight: '700', color: tagColor }}>{tag}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  check: { width: 96, height: 96, borderRadius: 48, backgroundColor: theme.green, alignItems: 'center', justifyContent: 'center', marginBottom: 26 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 14 },
  ic: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
});
