import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkReclaimable } from '@slipp/logic';
import type { DocumentType } from '@slipp/types';
import { theme } from '../lib/theme';
import { getCapture } from '../lib/capture-store';

const CONF_THRESHOLD = 0.6;
const money = (n: number | null | undefined) =>
  n == null ? '' : n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Review & edit — the key capture screen. Initialized from the OCR result
 * (merchant, Kenya tax details, VAT totals). Low-confidence fields are flagged.
 */
export default function Review() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const cap = getCapture();
  const ex = cap.extracted;

  const [form, setForm] = useState({
    document_type: (ex?.document_type ?? 'tax_invoice') as DocumentType,
    merchant_name: ex?.merchant_name ?? '',
    receipt_date: ex?.receipt_date ?? '',
    receipt_time: ex?.receipt_time ?? '',
    invoice_no: ex?.invoice_no ?? '',
    etims_invoice_no: ex?.etims_invoice_no ?? '',
    cu_serial: ex?.cu_serial ?? '',
    merchant_kra_pin: ex?.merchant_kra_pin ?? '',
    buyer_kra_pin: ex?.buyer_kra_pin ?? '',
    subtotal: money(ex?.subtotal),
    vat_amount: money(ex?.vat_amount),
    total: ex?.total != null ? 'KSh ' + money(ex.total) : '',
  });
  // Fields OCR was unsure about (confidence < threshold).
  const lowConfidence = new Set<string>(
    ex?.confidence
      ? Object.entries(ex.confidence).filter(([, v]) => typeof v === 'number' && v < CONF_THRESHOLD).map(([k]) => k)
      : []
  );
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const reclaim = checkReclaimable({
    document_type: form.document_type,
    etims_invoice_no: form.etims_invoice_no,
    merchant_kra_pin: form.merchant_kra_pin,
    vat_amount: parseFloat(form.vat_amount.replace(/,/g, '')) || 0,
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.ink }}>Review & edit</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>Check the fields before saving</Text>
        </View>
        {lowConfidence.size > 0 && (
          <View style={styles.pill}><Text style={styles.pillTxt}>{lowConfidence.size} to check</Text></View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 13 }}>
        <View style={styles.docCard}>
          {cap.imageUri ? (
            <Image source={{ uri: cap.imageUri }} style={{ width: 58, height: 74, borderRadius: 8 }} resizeMode="cover" />
          ) : (
            <View style={{ width: 58, height: 74, backgroundColor: '#EDE9E3', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#B4AFA6', fontSize: 9 }}>Receipt</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <View style={{ backgroundColor: reclaim.valid ? '#E3F5EC' : '#FDECEC', alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ fontSize: 9, fontWeight: '700', color: reclaim.valid ? theme.green : '#C0392B' }}>
                ● {reclaim.valid ? 'VALID TAX INVOICE' : 'CHECK TAX DETAILS'}
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 7 }}>Document type</Text>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.ink, marginTop: 2 }}>
              {form.document_type === 'tax_invoice' ? 'Tax invoice (ETIMS)' : form.document_type === 'proforma' ? 'Proforma invoice' : 'Receipt / till slip'}
            </Text>
          </View>
        </View>

        <Section title="Merchant" />
        <Field label="Merchant name" value={form.merchant_name} onChange={set('merchant_name')} />
        <View style={styles.rowFields}>
          <Field label="Date" value={form.receipt_date} onChange={set('receipt_date')} flex />
          <Field label="Time" value={form.receipt_time} onChange={set('receipt_time')} flex />
        </View>
        <Field label="Receipt / invoice no." value={form.invoice_no} onChange={set('invoice_no')} low={lowConfidence.has('invoice_no')} />

        <Section title="Kenya tax details" />
        <Field label="ETIMS invoice number" value={form.etims_invoice_no} onChange={set('etims_invoice_no')} />
        <Field label="Control unit serial no." value={form.cu_serial} onChange={set('cu_serial')} low={lowConfidence.has('cu_serial')} />
        <View style={styles.rowFields}>
          <Field label="Seller KRA PIN" value={form.merchant_kra_pin} onChange={set('merchant_kra_pin')} flex />
          <Field label="Buyer KRA PIN" value={form.buyer_kra_pin} onChange={set('buyer_kra_pin')} flex />
        </View>

        <Section title="Totals" />
        <View style={styles.rowFields}>
          <Field label="Subtotal" value={form.subtotal} onChange={set('subtotal')} flex />
          <Field label="VAT amount" value={form.vat_amount} onChange={set('vat_amount')} flex />
        </View>
        <View style={styles.totalCard}>
          <Text style={{ color: '#B9B8B3', fontSize: 13 }}>Total</Text>
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800' }}>{form.total}</Text>
        </View>

        <Section title="Classify" />
        <Pressable onPress={() => router.push('/category-picker')} style={styles.field}>
          <Text style={styles.label}>Category</Text>
          <Text style={{ fontSize: 13.5, color: theme.ink }}><Text style={{ color: theme.brand }}>● </Text>Groceries ›</Text>
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Pressable onPress={() => router.replace('/')} style={styles.discard}><Text style={{ color: '#6B7280', fontWeight: '600' }}>Discard</Text></Pressable>
        <Pressable onPress={() => router.push('/save-confirm')} style={styles.save}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Save & sync</Text></Pressable>
      </View>
    </View>
  );
}

function Section({ title }: { title: string }) {
  return <Text style={{ fontSize: 12, fontWeight: '700', color: theme.ink, marginTop: 4 }}>{title}</Text>;
}

function Field({ label, value, onChange, low, flex }: { label: string; value: string; onChange: (v: string) => void; low?: boolean; flex?: boolean }) {
  return (
    <View style={flex ? { flex: 1 } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 }}>
        <Text style={styles.label}>{label}</Text>
        {low && <View style={styles.lowTag}><Text style={styles.lowTagTxt}>LOW CONFIDENCE</Text></View>}
      </View>
      <TextInput value={value} onChangeText={onChange} style={[styles.field, low && styles.fieldLow]} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: '#FDEFCF', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 },
  pillTxt: { fontSize: 10, fontWeight: '700', color: theme.amber },
  docCard: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 11 },
  rowFields: { flexDirection: 'row', gap: 9 },
  field: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 10, fontSize: 13.5, color: theme.ink, backgroundColor: '#fff' },
  fieldLow: { borderColor: '#F0A825', backgroundColor: '#FFFBF2' },
  label: { fontSize: 11, fontWeight: '600', color: theme.muted },
  lowTag: { backgroundColor: '#FDEFCF', borderRadius: 20, paddingHorizontal: 6, paddingVertical: 1 },
  lowTagTxt: { fontSize: 9, fontWeight: '700', color: theme.amber },
  totalCard: { backgroundColor: theme.ink, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footer: { flexDirection: 'row', gap: 10, padding: 20, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.line },
  discard: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: theme.fieldBorder },
  save: { flex: 1, backgroundColor: theme.brand, alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
});
