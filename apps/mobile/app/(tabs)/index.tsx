import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listReceipts } from '@slipp/api';
import type { Receipt } from '@slipp/types';
import { theme, ksh } from '../../lib/theme';
import { dayLabel } from '../../lib/dates';
import { uploadReceiptFromLibrary } from '../../lib/upload';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { businessId } = useSession();
  const [uploading, setUploading] = useState(false);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [bizName, setBizName] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!businessId) return;
      setLoading(true);
      Promise.all([
        listReceipts(supabase, businessId),
        supabase.from('businesses').select('name').eq('id', businessId).maybeSingle(),
      ])
        .then(([r, biz]) => {
          if (!active) return;
          setReceipts(r);
          setBizName((biz.data as { name: string } | null)?.name ?? '');
        })
        .catch(() => active && setReceipts([]))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [businessId])
  );

  const unsynced = receipts.filter((r) => r.status !== 'synced').length;
  const recent = receipts.slice(0, 5);

  async function upload() {
    if (uploading) return;
    setUploading(true);
    try {
      await uploadReceiptFromLibrary(router);
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 100 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 13, color: theme.muted }}>Welcome back</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: theme.ink }}>{bizName || 'My Business'}</Text>
          </View>
          {unsynced > 0 && (
            <View style={{ backgroundColor: theme.ink, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{unsynced} unsynced</Text>
            </View>
          )}
        </View>

        <Pressable onPress={() => router.push('/camera')} style={styles.capture}>
          <Text style={{ fontSize: 30 }}>📷</Text>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 6 }}>Capture a receipt</Text>
          <Text style={{ color: '#FCE3D4', fontSize: 12.5, marginTop: 2 }}>Snap it — Slipp reads the rest</Text>
        </Pressable>

        <Text style={{ fontSize: 15, fontWeight: '700', color: theme.ink }}>Recent</Text>
        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 10 }} />
        ) : recent.length === 0 ? (
          <Text style={{ color: theme.muted, fontSize: 13 }}>No receipts yet. Capture or upload one to get started.</Text>
        ) : (
          recent.map((r) => (
            <Pressable key={r.id} onPress={() => router.push(`/receipt/${r.id}`)} style={styles.row}>
              <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#EDE9E3', alignItems: 'center', justifyContent: 'center' }}>
                <Text>🧾</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '600', color: theme.ink }}>{r.merchant_name ?? 'Unknown merchant'}</Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  {dayLabel(r.receipt_date)}{r.tax_invoice_valid ? ' · Tax invoice' : ''}
                </Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: theme.ink }}>{ksh(r.total)}</Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      <Pressable onPress={upload} disabled={uploading} style={[styles.fab, uploading && { opacity: 0.7 }]} accessibilityLabel="Upload a receipt from your photos">
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Text style={{ fontSize: 17 }}>🖼️</Text>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>Upload</Text>
          </>
        )}
      </Pressable>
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
  fab: {
    position: 'absolute', right: 20, bottom: 24,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: theme.ink, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 6,
  },
});
