import { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getReceipt, deleteReceipt, RECEIPTS_BUCKET } from '@slipp/api';
import type { ReceiptWithItems } from '@slipp/types';
import { theme, ksh } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

function fmtDate(d: string | null): string {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ReceiptDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [receipt, setReceipt] = useState<ReceiptWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return;
    setLoading(true);
    getReceipt(supabase, id)
      .then((r) => active && setReceipt(r))
      .catch(() => active && setReceipt(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  function confirmDelete() {
    Alert.alert('Delete receipt?', 'This permanently removes the receipt and its line items. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doDelete },
    ]);
  }

  async function doDelete() {
    if (!id || deleting) return;
    setDeleting(true);
    try {
      if (receipt?.image_path) {
        await supabase.storage.from(RECEIPTS_BUCKET).remove([receipt.image_path]).catch(() => {});
      }
      await deleteReceipt(supabase, id);
      router.back();
    } catch (e) {
      setDeleting(false);
      Alert.alert('Could not delete', e instanceof Error ? e.message : 'Please try again.');
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={theme.brand} />
      </View>
    );
  }

  if (!receipt) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
          <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: theme.ink }}>Receipt</Text>
        </View>
        <Text style={{ textAlign: 'center', color: theme.muted, marginTop: 40 }}>This receipt could not be found.</Text>
      </View>
    );
  }

  const synced = receipt.status === 'synced';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: theme.ink }}>Receipt</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', gap: 13, alignItems: 'flex-start' }}>
          <View style={styles.thumb}><Text style={{ color: '#B4AFA6', fontSize: 10, textAlign: 'center' }}>🧾</Text></View>
          <View style={{ flex: 1, paddingTop: 2 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.ink }}>{receipt.merchant_name ?? 'Unknown merchant'}</Text>
            <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 5 }}>
              {fmtDate(receipt.receipt_date)}{receipt.receipt_time ? ` · ${receipt.receipt_time.slice(0, 5)}` : ''}
            </Text>
            <View style={[styles.valid, { backgroundColor: receipt.tax_invoice_valid ? '#E3F5EC' : '#FDECEC' }]}>
              <Text style={{ fontSize: 9, fontWeight: '700', color: receipt.tax_invoice_valid ? theme.green : '#C0392B' }}>
                ● {receipt.tax_invoice_valid ? 'TAX INVOICE · VALID' : 'CHECK TAX DETAILS'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.total}>
          <View>
            <Text style={{ fontSize: 11, color: theme.muted }}>Total paid{receipt.payment_method ? ` · ${receipt.payment_method}` : ''}</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginTop: 2 }}>{ksh(Number(receipt.total))}</Text>
          </View>
          <View style={{ backgroundColor: synced ? 'rgba(23,166,115,0.18)' : 'rgba(255,255,255,0.12)', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: synced ? theme.green : '#CFCEC9' }}>● {synced ? 'Synced' : 'Not synced'}</Text>
          </View>
        </View>

        <H t="VAT breakdown" />
        <View style={styles.card}>
          <KV k="Subtotal (excl. VAT)" v={ksh(Number(receipt.subtotal))} />
          <KV k={`VAT @ ${Number(receipt.vat_rate)}%`} v={ksh(Number(receipt.vat_amount))} vColor={theme.brand} />
          <KV k="Total" v={ksh(Number(receipt.total))} bold last />
        </View>
        {receipt.tax_invoice_valid && Number(receipt.vat_amount) > 0 && (
          <View style={styles.reclaim}><Text style={{ fontSize: 12, color: '#9A4A17' }}>↻  {ksh(Number(receipt.vat_amount))} is reclaimable input VAT</Text></View>
        )}

        <H t="Tax details" />
        <View style={styles.card}>
          <KV k="ETIMS invoice no." v={receipt.etims_invoice_no ?? '—'} />
          <KV k="Control unit serial" v={receipt.cu_serial ?? '—'} />
          <KV k="Seller KRA PIN" v={receipt.merchant_kra_pin ?? '—'} />
          <KV k="Buyer KRA PIN" v={receipt.buyer_kra_pin ?? '—'} last />
        </View>

        <H t="Details" />
        <View style={styles.card}>
          <KV k="Category" v={receipt.category?.name ?? 'Uncategorized'} />
          <KV k="Receipt no." v={receipt.invoice_no ?? '—'} />
          <KV k="Line items" v={`${receipt.line_items?.length ?? 0} item${(receipt.line_items?.length ?? 0) === 1 ? '' : 's'}`} last />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Pressable onPress={confirmDelete} disabled={deleting} style={[styles.deleteBtn, deleting && { opacity: 0.6 }]}>
          {deleting ? <ActivityIndicator color="#D14D6B" /> : <Text style={{ fontSize: 14, fontWeight: '700', color: '#D14D6B' }}>Delete</Text>}
        </Pressable>
        <Pressable onPress={() => router.push(`/review?id=${id}`)} style={styles.editBtn}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>Edit receipt</Text>
        </Pressable>
      </View>
    </View>
  );
}

function H({ t }: { t: string }) {
  return <Text style={{ fontSize: 12, fontWeight: '700', color: theme.ink, marginTop: 18, marginBottom: 8 }}>{t}</Text>;
}

function KV({ k, v, vColor, bold, last }: { k: string; v: string; vColor?: string; bold?: boolean; last?: boolean }) {
  return (
    <View style={[styles.kv, last && { borderBottomWidth: 0 }]}>
      <Text style={{ fontSize: 12.5, color: bold ? theme.ink : '#6B7280', fontWeight: bold ? '700' : '400' }}>{k}</Text>
      <Text style={{ fontSize: bold ? 15 : 12.5, fontWeight: '700', color: vColor ?? theme.ink, maxWidth: '58%', textAlign: 'right' }}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  iconBtn: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 94, height: 122, backgroundColor: '#EDE9E3', borderRadius: 11, borderWidth: 1, borderColor: '#E3DED5', alignItems: 'center', justifyContent: 'center' },
  valid: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3, marginTop: 8 },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.ink, borderRadius: 16, padding: 16, marginTop: 16 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, paddingHorizontal: 14 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: theme.line },
  reclaim: { backgroundColor: '#FFF7F1', borderWidth: 1, borderColor: '#F7D9C2', borderRadius: 12, padding: 11, marginTop: 9 },
  footer: { flexDirection: 'row', gap: 10, padding: 18, paddingTop: 11, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.line },
  deleteBtn: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: '#F0C9D2', alignItems: 'center' },
  editBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: theme.brand, alignItems: 'center' },
});
