import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

const FEATURES = [
  { icon: '▤', text: 'Auto-extract ETIMS invoice & control unit numbers' },
  { icon: '%', text: 'Track reclaimable 16% VAT automatically' },
  { icon: '↺', text: 'One-tap sync to your accounting software' },
];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onPrimary = () => (mode === 'signup' ? router.push('/profile-setup') : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: theme.ink }}>
      <View style={styles.glow} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 28, paddingTop: insets.top + 32, paddingBottom: 24, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <View style={styles.logo}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>S</Text></View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff', letterSpacing: -0.5 }}>Slipp</Text>
          </View>
          <Text style={{ fontSize: 34, lineHeight: 37, fontWeight: '800', color: '#fff', letterSpacing: -1 }}>{'Snap a receipt.\nSkip the data entry.'}</Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: '#B9B8B3', marginTop: 12 }}>
            Slipp reads your tax invoices, pulls every ETIMS & VAT field, and syncs straight to QuickBooks — made for Kenyan businesses.
          </Text>
          <View style={{ gap: 12, marginTop: 26 }}>
            {FEATURES.map((f) => (
              <View key={f.text} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.fIcon}><Text style={{ color: theme.brand, fontWeight: '700' }}>{f.icon}</Text></View>
                <Text style={{ flex: 1, fontSize: 14, color: '#E7E6E1' }}>{f.text}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.seg}>
            {(['signup', 'signin'] as const).map((m) => (
              <Pressable key={m} onPress={() => setMode(m)} style={[styles.segBtn, mode === m && { backgroundColor: '#fff' }]}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: mode === m ? theme.ink : theme.muted }}>{m === 'signup' ? 'Create account' : 'Sign in'}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.lbl}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="you@business.co.ke" placeholderTextColor={theme.muted} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
          <Text style={styles.lbl}>Password</Text>
          <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={theme.muted} secureTextEntry style={styles.input} />
          <Pressable onPress={onPrimary} style={styles.primary}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{mode === 'signup' ? 'Create account' : 'Sign in'}</Text>
          </Pressable>
          <Pressable onPress={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
            <Text style={{ textAlign: 'center', fontSize: 13, color: '#6B7280' }}>
              {mode === 'signup' ? 'Already have an account? ' : 'New to Slipp? '}
              <Text style={{ color: theme.brand, fontWeight: '700' }}>{mode === 'signup' ? 'Sign in' : 'Create account'}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: -80, right: -60, width: 260, height: 260, borderRadius: 130, backgroundColor: theme.brand, opacity: 0.25 },
  logo: { width: 44, height: 44, borderRadius: 13, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center' },
  fIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: 'rgba(242,100,30,0.18)', alignItems: 'center', justifyContent: 'center' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingTop: 26, gap: 10 },
  seg: { flexDirection: 'row', backgroundColor: '#F4F3F0', borderRadius: 12, padding: 4, marginBottom: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  lbl: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  input: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14, color: theme.ink },
  primary: { backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
});
