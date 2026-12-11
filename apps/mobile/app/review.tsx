import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkReclaimable } from '@slipp/logic';
import { saveReceipt, listCategories, getReceipt, RECEIPTS_BUCKET } from '@slipp/api';
import type { DocumentType, Category } from '@slipp/types';
import { theme } from '../lib/theme';
import { getCapture, resetCapture } from '../lib/capture-store';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';

const CONF_THRESHOLD = 0.6;
const money = (n: number | null | undefined) =>
  n == null ? '' : n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const toNum = (s: string) => parseFloat(String(s).replace(/[^\d.]/g, '')) || 0;

/** Decode base64 to bytes for Storage upload (atob is available in Hermes/RN 0.74+). */
function base64ToBytes(b64: string): Uint8Array {
  const bin = (globalThis as unknown as { atob: (s: string) => string }).atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

type FormState = {
  document_type: DocumentType;
  merchant_name: string;
  receipt_date: string;
  receipt_time: string;
  invoice_no: string;
  etims_invoice_no: string;
  cu_serial: string;
  merchant_kra_pin: string;
  buyer_kra_pin: string;
  subtotal: string;
  vat_amount: string;
  total: string;
};

/**
 * Review & edit — used both for a freshly captured receipt (from OCR) and for
 * editing an existing one (when opened with ?id=...).
 */
export default function Review() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const cap = getCapture();
  const ex = isEdit ? null : cap.extracted;
  const { session, businessId } = useSession();

  const [form, setForm] = useState<FormState>({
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
  const [categories, setCategories] = useState<Category[]>([]);
  const [catId, setCatId] = useState<string | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Fields OCR was unsure about (confidence < threshold).
  const lowConfidence = new Set<string>(
    ex?.confidence
      ? Object.entries(ex.confidence).filter(([, v]) => typeof v === 'number' && v < CONF_THRESHOLD).map(([k]) => k)
      : []
  );
  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const reclaim = checkReclaimable({
    document_type: form.document_type,
    etims_invoice_no: form.etims_invoice_no,
    merchant_kra_pin: form.merchant_kra_pin,
    vat_amount: toNum(form.vat_amount),
  });

  // Keep the category list fresh (new ones added on the Categories screen show up).
  useFocusEffect(
    useCallback(() => {
      if (!businessId) return;
      listCategories(supabase, businessId).then(setCategories).catch(() => {});
    }, [businessId])
  );

  // Edit mode: load the existing receipt into the form.
  useEffect(() => {
    if (!isEdit || !id) return;
    let active = true;
    setLoadingReceipt(true);
    getReceipt(supabase, id)
      .then((r) => {
        if (!active) return;
        setForm({
          document_type: r.document_type,
          merchant_name: r.merchant_name ?? '',
          receipt_date: r.receipt_date ?? '',
          receipt_time: r.receipt_time ? r.receipt_time.slice(0, 5) : '',
          invoice_no: r.invoice_no ?? '',
          etims_invoice_no: r.etims_invoice_no ?? '',
          cu_serial: r.cu_serial ?? '',
          merchant_kra_pin: r.merchant_kra_pin ?? '',
          buyer_kra_pin: r.buyer_kra_pin ?? '',
          subtotal: money(Number(r.subtotal)),
          vat_amount: money(Number(r.vat_amount)),
          total: 'KSh ' + money(Number(r.total)),
        });
        setCatId(r.category_id);
      })
      .catch(() => active && setSaveError('Could not load this receipt.'))
      .finally(() => active && setLoadingReceipt(false));
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  async function save() {
    if (saving) return;
    if (!businessId) {
      setSaveError('Setting up your account… try again in a moment.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const total = toNum(form.total);
      const base = {
        category_id: catId,
        merchant_name: form.merchant_name || null,
        merchant_kra_pin: form.merchant_kra_pin || null,
        buyer_kra_pin: form.buyer_kra_pin || null,
        document_type: form.document_type,
        invoice_no: form.invoice_no || null,
        etims_invoice_no: form.etims_invoice_no || null,
        cu_serial: form.cu_serial || null,
        receipt_date: form.receipt_date || null,
        receipt_time: form.receipt_time || null,
        subtotal: toNum(form.subtotal),
        vat_amount: toNum(form.vat_amount),
        total,
        status: reclaim.valid ? ('ready' as const) : ('needs_review' as const),
        tax_invoice_valid: reclaim.valid,
      };

      if (isEdit && id) {
        // Update existing row; keep its image, confidence and line items as-is.
        await saveReceipt(supabase, businessId, { id, ...base });
        router.replace(`/receipt/${id}`);
        return;
      }

      // New receipt: upload the photo (non-fatal) and persist OCR extras.
      let image_path: string | undefined;
      if (cap.imageBase64) {
        const path = `${businessId}/${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from(RECEIPTS_BUCKET)
          .upload(path, base64ToBytes(cap.imageBase64), { contentType: cap.mediaType ?? 'image/jpeg', upsert: true });
        if (!upErr) image_path = path;
      }

      const newId = await saveReceipt(supabase, businessId, {
        ...base,
        created_by: session?.user.id ?? null,
        confidence: ex?.confidence ?? {},
        image_path,
        line_items: (ex?.line_items ?? []).map((li) => ({
          description: li.description,
          quantity: li.quantity,
          unit_price: li.unit_price,
          line_total: li.line_total,
          vat_amount: li.vat_amount,
        })),
      });

      resetCapture();
      router.replace({
        pathname: '/save-confirm',
        params: {
          id: newId,
          merchant: form.merchant_name || 'Receipt',
          total: money(total),
          reclaim: reclaim.valid ? String(toNum(form.vat_amount)) : '',
        },
      });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save the receipt.');
    } finally {
      setSaving(false);
    }
  }

  if (loadingReceipt) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={theme.brand} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.ink }}>{isEdit ? 'Edit receipt' : 'Review & edit'}</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>Check the fields before saving</Text>
        </View>
        {lowConfidence.size > 0 && (
          <View style={styles.pill}><Text style={styles.pillTxt}>{lowConfidence.size} to check</Text></View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 13 }}>
        <View style={styles.docCard}>
          {!isEdit && cap.imageUri ? (
            <Image source={{ uri: cap.imageUri }} style={{ width: 58, height: 74, borderRadius: 8 }} resizeMode="cover" />
          ) : (
            <View style={{ width: 58, height: 74, backgroundColor: '#EDE9E3', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#B4AFA6', fontSize: 16 }}>🧾</Text>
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

        <Section title="Category" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
          {categories.map((c) => (
            <Pressable key={c.id} onPress={() => setCatId(c.id)} style={[styles.catChip, catId === c.id && { borderColor: c.color, backgroundColor: '#FFF7F1' }]}>
              <Text style={{ fontSize: 13, color: theme.ink }}><Text style={{ color: c.color }}>● </Text>{c.name}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => router.push('/categories')} style={styles.catManage}>
            <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 13 }}>＋ Manage</Text>
          </Pressable>
        </ScrollView>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        {saveError && <Text style={styles.saveError}>{saveError}</Text>}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => { if (!isEdit) resetCapture(); router.back(); }} style={styles.discard}><Text style={{ color: '#6B7280', fontWeight: '600' }}>{isEdit ? 'Cancel' : 'Discard'}</Text></Pressable>
          <Pressable onPress={save} style={[styles.save, saving && { opacity: 0.7 }]} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{isEdit ? 'Save changes' : 'Save receipt'}</Text>}
          </Pressable>
        </View>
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
  catChip: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: '#fff' },
  catManage: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D9D5CD', borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9 },
  footer: { gap: 10, padding: 20, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.line },
  saveError: { color: '#C0392B', fontSize: 12.5, fontWeight: '600' },
  discard: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: theme.fieldBorder },
  save: { flex: 1, backgroundColor: theme.brand, alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
});
