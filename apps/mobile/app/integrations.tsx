import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

const MAP = [
  { c: 'Groceries', color: '#F2641E', acct: 'Cost of Goods Sold' },
  { c: 'Fuel', color: '#2F6BD6', acct: 'Motor Vehicle Exp.' },
  { c: 'Utilities', color: '#B5760B', acct: 'Utilities' },
  { c: 'Meals', color: '#17A673', acct: '' },
];
const LOG = [
  { m: 'Naivas Supermarket', w: '14:33', ok: true },
  { m: 'Total Energies', w: '', ok: false },
  { m: 'Text Book Centre', w: 'Yesterday', ok: true },
  { m: 'Java House', w: 'Yesterday', ok: true },
];

export default function Integrations() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <Text style={{ fontSize: 17, fontWeight: '800', color: theme.ink }}>Integrations</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 13, paddingBottom: insets.bottom + 20 }}>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.logo, { backgroundColor: '#2CA01C' }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>qb</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: theme.ink }}>QuickBooks Online</Text>
              <Text style={{ fontSize: 11.5, color: theme.green, fontWeight: '600' }}>● Connected · Duka Labs Ltd</Text>
            </View>
          </View>
          <View style={styles.stats}>
            <Stat k="Last sync" v="Today, 14:33" />
            <Stat k="Synced" v="45 receipts" />
            <Stat k="Pending" v="3" color="#C98A1E" />
          </View>
          <View style={{ flexDirection: 'row', gap: 9, marginTop: 12 }}>
            <Pressable style={[styles.btn, { flex: 1, backgroundColor: theme.brand }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Sync now</Text></Pressable>
            <Pressable style={[styles.btn, { borderWidth: 1.5, borderColor: theme.fieldBorder, paddingHorizontal: 15 }]}><Text style={{ color: '#6B7280', fontWeight: '600', fontSize: 13 }}>Disconnect</Text></Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.ink, marginBottom: 4 }}>Category mapping</Text>
          <Text style={{ fontSize: 11, color: theme.muted, marginBottom: 6 }}>Slipp category → QuickBooks account</Text>
          {MAP.map((m, i) => (
            <View key={m.c} style={[styles.line, i === MAP.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.ink }}><Text style={{ color: m.color }}>● </Text>{m.c}</Text>
              <Text style={{ color: '#B4AFA6' }}>→</Text>
              <Text style={{ flex: 1, textAlign: 'right', fontSize: 13, color: m.acct ? '#4B4842' : '#C98A1E', fontWeight: m.acct ? '400' : '600' }}>{m.acct || 'Set account →'}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.ink, marginBottom: 5 }}>Sync log</Text>
          {LOG.map((l, i) => (
            <View key={l.m} style={[styles.line, { gap: 10 }, i === LOG.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: l.ok ? theme.green : '#C0392B' }} />
              <Text style={{ flex: 1, fontSize: 13, color: theme.ink }}>{l.m}{!l.ok && <Text style={{ color: '#C0392B' }}> — failed</Text>}</Text>
              {l.ok ? <Text style={{ fontSize: 12, color: theme.muted }}>{l.w}</Text> : <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Retry</Text>}
            </View>
          ))}
        </View>

        <View style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12, opacity: 0.7 }]}>
          <View style={[styles.logo, { width: 42, height: 42, backgroundColor: theme.line }]}><Text style={{ fontWeight: '800', color: '#6B7280' }}>X</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink }}>Xero</Text>
            <Text style={{ fontSize: 11.5, color: theme.muted }}>Not connected</Text>
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brand }}>Connect</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: theme.muted }}>{k}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', marginTop: 2, color: color ?? theme.ink }}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 16, padding: 15 },
  logo: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: theme.bg, borderRadius: 11, padding: 12, marginTop: 13 },
  btn: { borderRadius: 11, paddingVertical: 11, alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line },
});
