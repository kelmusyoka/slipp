import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../lib/theme';

export default function ReceiptDetail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  // Demo data; `id` would select the real record once wired to @slipp/api.
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: theme.ink }}>Receipt{id ? ` #${id}` : ''}</Text>
        <Pressable onPress={() => router.push('/review')} style={styles.iconBtn}><Text>✎</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', gap: 13, alignItems: 'flex-start' }}>
          <View style={styles.thumb}><Text style={{ color: '#B4AFA6', fontSize: 10, textAlign: 'center' }}>{'Tap to\nview image'}</Text></View>
          <View style={{ flex: 1, paddingTop: 2 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.ink }}>{'Naivas\nSupermarket'}</Text>
            <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 5 }}>09 Dec 2026 · 14:32</Text>
            <View style={styles.valid}><Text style={{ fontSize: 9, fontWeight: '700', color: theme.green }}>● TAX INVOICE · VALID</Text></View>
          </View>
        </View>

        <View style={styles.total}>
          <View>
            <Text style={{ fontSize: 11, color: theme.muted }}>Total paid · M-Pesa</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginTop: 2 }}>KSh 4,250.00</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={{ backgroundColor: 'rgba(23,166,115,0.18)', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.green }}>● Synced</Text>
            </View>
            <Text style={{ fontSize: 10, color: '#6B6862', marginTop: 6 }}>QuickBooks · 14:33</Text>
          </View>
        </View>

        <H t="VAT breakdown" />
        <View style={styles.card}>
          <KV k="Subtotal (excl. VAT)" v="KSh 3,664.00" />
          <KV k="VAT @ 16%" v="KSh 586.00" vColor={theme.brand} />
          <KV k="Total" v="KSh 4,250.00" bold last />
        </View>
        <View style={styles.reclaim}><Text style={{ fontSize: 12, color: '#9A4A17' }}>↻  KSh 586 is reclaimable input VAT</Text></View>

        <H t="Tax details" />
        <View style={styles.card}>
          <KV k="ETIMS invoice no." v="0240081234000045" />
          <KV k="Control unit serial" v="KRACU0300000123" />
          <KV k="Seller KRA PIN" v="P051987654Z" />
          <KV k="Buyer KRA PIN" v="P051234567X" last />
        </View>

        <H t="Details" />
        <View style={styles.card}>
          <KV k="Category" v="● Groceries" />
          <KV k="Receipt no." v="INV-0092418" />
          <KV k="Line items" v="4 items" last />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Pressable onPress={() => router.back()} style={styles.btn}><Text style={{ fontSize: 13, fontWeight: '600', color: '#D14D6B' }}>Delete</Text></Pressable>
        <Pressable onPress={() => router.push('/integrations')} style={[styles.btn, { flex: 1, alignItems: 'center' }]}><Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.ink }}>Re-sync</Text></Pressable>
        <Pressable onPress={() => router.push('/review')} style={[styles.btn, { flex: 1, alignItems: 'center', backgroundColor: theme.brand, borderColor: theme.brand }]}><Text style={{ fontSize: 13.5, fontWeight: '700', color: '#fff' }}>Edit</Text></Pressable>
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
      <Text style={{ fontSize: bold ? 15 : 12.5, fontWeight: '700', color: vColor ?? theme.ink }}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  iconBtn: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 94, height: 122, backgroundColor: '#EDE9E3', borderRadius: 11, borderWidth: 1, borderColor: '#E3DED5', alignItems: 'center', justifyContent: 'center' },
  valid: { alignSelf: 'flex-start', backgroundColor: '#E3F5EC', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3, marginTop: 8 },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.ink, borderRadius: 16, padding: 16, marginTop: 16 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, paddingHorizontal: 14 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: theme.line },
  reclaim: { backgroundColor: '#FFF7F1', borderWidth: 1, borderColor: '#F7D9C2', borderRadius: 12, padding: 11, marginTop: 9 },
  footer: { flexDirection: 'row', gap: 9, padding: 18, paddingTop: 11, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.line },
  btn: { paddingHorizontal: 15, paddingVertical: 13, borderRadius: 12, borderWidth: 1.5, borderColor: theme.fieldBorder },
});
