import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

const CURRENCIES = ['KES', 'USD', 'UGX'] as const;
const SECTORS = ['Retail & trade', 'Professional services', 'Hospitality', 'Construction'];

export default function ProfileSetup() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('Duka Labs Ltd');
  const [pin, setPin] = useState('P051234567X');
  const [vat, setVat] = useState(true);
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>('KES');
  const [sector, setSector] = useState(SECTORS[0]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <View>
          <Text style={{ fontSize: 11, color: theme.muted, fontWeight: '600' }}>STEP 2 OF 2</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: theme.ink }}>Set up your business</Text>
        </View>
      </View>
      <View style={{ height: 4, backgroundColor: theme.fieldBorder, marginHorizontal: 22, borderRadius: 4 }}>
        <View style={{ width: '100%', height: '100%', backgroundColor: theme.brand, borderRadius: 4 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 22, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={styles.lbl}>Business name</Text>
          <TextInput value={name} onChangeText={setName} style={styles.fld} />
        </View>
        <View>
          <Text style={styles.lbl}>KRA PIN</Text>
          <TextInput value={pin} onChangeText={(t) => setPin(t.toUpperCase())} autoCapitalize="characters" style={[styles.fld, { letterSpacing: 1, fontWeight: '600' }]} />
          <Text style={{ fontSize: 11, color: theme.muted, marginTop: 5 }}>Used on every tax invoice as the buyer PIN.</Text>
        </View>
        <View>
          <Text style={styles.lbl}>VAT registered?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Toggle on={vat} label="Yes, registered" onPress={() => setVat(true)} />
            <Toggle on={!vat} label="Not registered" onPress={() => setVat(false)} />
          </View>
        </View>
        {vat && (
          <View style={styles.note}>
            <Text style={{ fontSize: 12.5, color: '#9A4A17', lineHeight: 18 }}>
              We'll default VAT to <Text style={{ fontWeight: '700' }}>16%</Text> and total your reclaimable input VAT each month.
            </Text>
          </View>
        )}
        <View>
          <Text style={styles.lbl}>Currency</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {CURRENCIES.map((c) => <Chip key={c} on={currency === c} label={c} onPress={() => setCurrency(c)} />)}
          </View>
        </View>
        <View>
          <Text style={styles.lbl}>Business sector</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SECTORS.map((s) => <Chip key={s} on={sector === s} label={s} onPress={() => setSector(s)} />)}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable onPress={() => router.replace('/')} style={styles.primary}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Finish setup</Text></Pressable>
      </View>
    </View>
  );
}

function Toggle({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toggle, on && { borderColor: theme.brand, backgroundColor: '#FEF3EC' }]}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: on ? theme.ink : '#6B7280' }}>{label}</Text>
    </Pressable>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && { borderColor: theme.brand, backgroundColor: '#FEF3EC' }]}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: on ? theme.ink : '#6B7280' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 10 },
  back: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EAE8E3', alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginBottom: 6 },
  fld: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14, color: theme.ink, backgroundColor: '#fff' },
  toggle: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 11, borderWidth: 1.5, borderColor: theme.fieldBorder, backgroundColor: '#fff' },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 11, borderWidth: 1.5, borderColor: theme.fieldBorder, backgroundColor: '#fff' },
  note: { backgroundColor: '#FEF3EC', borderWidth: 1, borderColor: '#F8D3BC', borderRadius: 12, padding: 13 },
  footer: { padding: 22, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#EAE8E3', backgroundColor: theme.bg },
  primary: { backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
});
