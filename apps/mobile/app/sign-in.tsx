import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { theme } from '../lib/theme';

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const creds = { email: email.trim(), password };
      if (mode === 'up') {
        const { error: e } = await supabase.auth.signUp(creds);
        if (e) throw e;
        const { data } = await supabase.auth.getSession();
        if (!data.session) setNotice('Account created. Check your email to confirm, then sign in.');
      } else {
        const { error: e } = await supabase.auth.signInWithPassword(creds);
        if (e) throw e;
      }
      // On success the auth listener flips the session and the gate routes to the app.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top, paddingHorizontal: 26, justifyContent: 'center' }}>
        <View style={styles.logo}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 22 }}>S</Text></View>
        <Text style={styles.title}>{mode === 'in' ? 'Welcome back' : 'Create your account'}</Text>
        <Text style={styles.sub}>Snap receipts, track spend, stay KRA-ready.</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder="you@example.com"
          placeholderTextColor={theme.muted}
          style={styles.input}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="••••••••"
          placeholderTextColor={theme.muted}
          style={styles.input}
        />

        {error && <Text style={styles.error}>{error}</Text>}
        {notice && <Text style={styles.notice}>{notice}</Text>}

        <Pressable onPress={submit} style={[styles.primary, busy && { opacity: 0.7 }]} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryTxt}>{mode === 'in' ? 'Sign in' : 'Create account'}</Text>}
        </Pressable>

        <Pressable onPress={() => { setMode((m) => (m === 'in' ? 'up' : 'in')); setError(null); setNotice(null); }} style={{ marginTop: 18, alignItems: 'center' }}>
          <Text style={styles.switch}>
            {mode === 'in' ? "New to Slipp? " : 'Already have an account? '}
            <Text style={{ color: theme.brand, fontWeight: '700' }}>{mode === 'in' ? 'Create one' : 'Sign in'}</Text>
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { width: 52, height: 52, borderRadius: 14, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  title: { fontSize: 26, fontWeight: '800', color: theme.ink },
  sub: { fontSize: 14, color: theme.muted, marginTop: 6, marginBottom: 28 },
  label: { fontSize: 12, fontWeight: '600', color: theme.muted, marginBottom: 6, marginTop: 14 },
  input: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 13, fontSize: 15, color: theme.ink, backgroundColor: '#fff' },
  error: { color: '#C0392B', fontSize: 13, marginTop: 14 },
  notice: { color: theme.green, fontSize: 13, marginTop: 14 },
  primary: { backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 24 },
  primaryTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  switch: { fontSize: 14, color: theme.muted },
});
