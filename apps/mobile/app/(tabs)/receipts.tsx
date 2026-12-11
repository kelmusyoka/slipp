import { useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listReceipts } from '@slipp/api';
import type { Receipt } from '@slipp/types';
import { theme, ksh } from '../../lib/theme';
import { dayLabel } from '../../lib/dates';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

const FILTERS = ['All', 'Unsynced', 'Tax invoices'] as const;

function firstWord(s: string | null): string {
  return (s ?? '—').trim().split(/\s+/)[0] || '—';
}

export default function Receipts() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { businessId } = useSession();
  const [items, setItems] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!businessId) return;
      setLoading(true);
      listReceipts(supabase, businessId)
        .then((r) => active && setItems(r))
        .catch(() => active && setItems([]))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [businessId])
  );

  const unsynced = items.filter((i) => i.status !== 'synced').length;
  const shown = items.filter((i) => {
    if (filter === 'Unsynced' && i.status === 'synced') return false;
    if (filter === 'Tax invoices' && !i.tax_invoice_valid) return false;
    const s = q.trim().toLowerCase();
    return !s || (i.merchant_name ?? '').toLowerCase().includes(s) || String(i.total).includes(s);
  });
  const days = Array.from(new Set(shown.map((i) => dayLabel(i.receipt_date))));

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ padding: 20, paddingBottom: 8, backgroundColor: '#fff' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: theme.ink }}>Receipts</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>
            {items.length} total{unsynced > 0 && <> · <Text style={{ color: '#C98A1E', fontWeight: '700' }}>{unsynced} unsynced</Text></>}
          </Text>
        </View>
        <View style={styles.search}>
          <Text style={{ color: theme.muted }}>🔍</Text>
          <TextInput value={q} onChangeText={setQ} placeholder="Search merchant or amount…" placeholderTextColor={theme.muted} style={{ flex: 1, fontSize: 13.5, color: theme.ink }} />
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
        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 50, gap: 12 }}>
            <Text style={{ fontSize: 40 }}>🧾</Text>
            <Text style={{ color: theme.ink, fontWeight: '700', fontSize: 15 }}>No receipts yet</Text>
            <Text style={{ color: theme.muted, fontSize: 13, textAlign: 'center' }}>Capture or upload a receipt and it will show up here.</Text>
            <Pressable onPress={() => router.push('/camera')} style={styles.cta}><Text style={{ color: '#fff', fontWeight: '700' }}>Capture a receipt</Text></Pressable>
          </View>
        ) : (
          <>
            {days.map((d) => (
              <View key={d} style={{ gap: 10 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.muted }}>{d}</Text>
                {shown.filter((i) => dayLabel(i.receipt_date) === d).map((i) => {
                  const synced = i.status === 'synced';
                  return (
                    <Pressable key={i.id} onPress={() => router.push(`/receipt/${i.id}`)} style={styles.item}>
                      <View style={styles.th}><Text style={{ fontSize: 10, fontWeight: '700', color: '#8A867E' }}>{firstWord(i.merchant_name)}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink }}>{i.merchant_name ?? 'Unknown merchant'}</Text>
                        <Text style={{ fontSize: 11.5, color: theme.muted }}>
                          {i.document_type === 'tax_invoice' ? 'Tax invoice' : 'Receipt'}{i.payment_method ? ` · ${i.payment_method}` : ''}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: theme.ink }}>{ksh(i.total)}</Text>
                        <Text style={{ fontSize: 10, fontWeight: '600', color: synced ? theme.green : '#C98A1E' }}>● {synced ? 'Synced' : 'Not synced'}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            {shown.length === 0 && <Text style={{ textAlign: 'center', color: theme.muted, marginTop: 30 }}>No receipts match.</Text>}
          </>
        )}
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
  cta: { backgroundColor: theme.brand, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, marginTop: 6 },
});
