import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme, ksh } from '../../lib/theme';

interface Item { id: string; short: string; m: string; sub: string; t: number; synced: boolean; tax: boolean; day: string }

const ITEMS: Item[] = [
  { id: '1', short: 'Naivas', m: 'Naivas Supermarket', sub: 'Groceries · M-Pesa · 14:32', t: 4250, synced: true, tax: true, day: 'TODAY' },
  { id: '2', short: 'Total', m: 'Total Energies', sub: 'Fuel · Card · 11:05', t: 3000, synced: false, tax: true, day: 'TODAY' },
  { id: '3', short: 'TBC', m: 'Text Book Centre', sub: 'Office · M-Pesa', t: 1180, synced: true, tax: false, day: 'YESTERDAY' },
  { id: '4', short: 'KPLC', m: 'Kenya Power', sub: 'Utilities · Bank', t: 8640, synced: false, tax: true, day: 'YESTERDAY' },
  { id: '5', short: 'Java', m: 'Java House', sub: 'Meals · Card', t: 1560, synced: true, tax: false, day: 'YESTERDAY' },
];
const FILTERS = ['All', 'Unsynced', 'Tax invoices'] as const;

export default function Receipts() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const shown = ITEMS.filter((i) => {
    if (filter === 'Unsynced' && i.synced) return false;
    if (filter === 'Tax invoices' && !i.tax) return false;
    const s = q.trim().toLowerCase();
    return !s || i.m.toLowerCase().includes(s) || String(i.t).includes(s);
  });
  const days = Array.from(new Set(shown.map((i) => i.day)));

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ padding: 20, paddingBottom: 8, backgroundColor: '#fff' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: theme.ink }}>Receipts</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>48 total · <Text style={{ color: '#C98A1E', fontWeight: '700' }}>3 unsynced</Text></Text>
        </View>
        <View style={styles.search}>
          <Text style={{ color: theme.muted }}>🔍</Text>
          <TextInput value={q} onChangeText={setQ} placeholder="Search merchant, amount, PIN…" placeholderTextColor={theme.muted} style={{ flex: 1, fontSize: 13.5, color: theme.ink }} />
        </View>
      </View>
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)} style={[styles.flt, filter === f && styles.fltOn]}>
            <Text style={[styles.fltTxt, filter === f && { color: '#fff' }]}>{f}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
        {days.map((d) => (
          <View key={d} style={{ gap: 10 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.muted }}>{d}</Text>
            {shown.filter((i) => i.day === d).map((i) => (
              <Pressable key={i.id} onPress={() => router.push(`/receipt/${i.id}`)} style={styles.item}>
                <View style={styles.th}><Text style={{ fontSize: 10, fontWeight: '700', color: '#8A867E' }}>{i.short}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink }}>{i.m}</Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>{i.sub}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.ink }}>{ksh(i.t)}</Text>
                  <Text style={{ fontSize: 10, fontWeight: '600', color: i.synced ? theme.green : '#C98A1E' }}>● {i.synced ? 'Synced' : 'Will sync'}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ))}
        {shown.length === 0 && <Text style={{ textAlign: 'center', color: theme.muted, marginTop: 30 }}>No receipts match.</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#F4F3F0', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10 },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  flt: { backgroundColor: '#F4F3F0', borderRadius: 20, paddingHorizontal: 13, paddingVertical: 7 },
  fltOn: { backgroundColor: theme.ink },
  fltTxt: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 12 },
  th: { width: 42, height: 42, borderRadius: 10, backgroundColor: '#EDE9E3', alignItems: 'center', justifyContent: 'center' },
});
