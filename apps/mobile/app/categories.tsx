import { useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listCategories, createCategory, deleteCategory } from '@slipp/api';
import type { Category } from '@slipp/types';
import { theme } from '../lib/theme';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';

const PALETTE = ['#F2641E', '#2F6BD6', '#17A673', '#B5760B', '#9B51E0', '#E5604D', '#0E9AA7', '#6B7280'];

export default function Categories() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { businessId } = useSession();
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]!);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!businessId) return;
    setLoading(true);
    listCategories(supabase, businessId)
      .then(setCats)
      .catch(() => setCats([]))
      .finally(() => setLoading(false));
  }, [businessId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function add() {
    const trimmed = name.trim();
    if (!trimmed || saving || !businessId) return;
    setSaving(true);
    try {
      await createCategory(supabase, businessId, { name: trimmed, color });
      setName('');
      setColor(PALETTE[0]!);
      load();
    } catch (e) {
      Alert.alert('Could not add category', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(c: Category) {
    Alert.alert('Delete category?', `Remove "${c.name}"? Receipts keep their data but become uncategorised.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteCategory(supabase, c.id);
            load();
          } catch (e) {
            Alert.alert('Could not delete', e instanceof Error ? e.message : 'Please try again.');
          }
        },
      },
    ]);
  }

  const custom = cats.filter((c) => c.business_id !== null);
  const defaults = cats.filter((c) => c.business_id === null);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <Text style={{ fontSize: 16, fontWeight: '800', color: theme.ink }}>Categories</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <View style={styles.addCard}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.ink, marginBottom: 9 }}>New category</Text>
          <TextInput value={name} onChangeText={setName} placeholder="e.g. Marketing" placeholderTextColor={theme.muted} style={styles.input} />
          <View style={{ flexDirection: 'row', gap: 9, marginTop: 11, flexWrap: 'wrap' }}>
            {PALETTE.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]} />
            ))}
          </View>
          <Pressable onPress={add} disabled={!name.trim() || saving} style={[styles.addBtn, (!name.trim() || saving) && { opacity: 0.5 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Add category</Text>}
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 20 }} />
        ) : (
          <>
            <Text style={styles.sec}>YOUR CATEGORIES</Text>
            {custom.length === 0 && <Text style={{ fontSize: 12.5, color: theme.muted }}>None yet — add one above.</Text>}
            {custom.map((c) => (
              <View key={c.id} style={styles.row}>
                <Text style={{ color: c.color, fontSize: 18 }}>●</Text>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.ink }}>{c.name}</Text>
                <Pressable onPress={() => confirmDelete(c)} hitSlop={8}><Text style={{ color: '#D14D6B', fontWeight: '700', fontSize: 13 }}>Delete</Text></Pressable>
              </View>
            ))}

            <Text style={[styles.sec, { marginTop: 8 }]}>DEFAULTS</Text>
            {defaults.map((c) => (
              <View key={c.id} style={styles.row}>
                <Text style={{ color: c.color, fontSize: 18 }}>●</Text>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.ink }}>{c.name}</Text>
                <Text style={{ fontSize: 10, color: theme.muted, fontWeight: '700' }}>DEFAULT</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  addCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 16, padding: 15 },
  input: { borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, color: theme.ink },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: theme.ink },
  addBtn: { backgroundColor: theme.brand, borderRadius: 11, paddingVertical: 13, alignItems: 'center', marginTop: 13 },
  sec: { fontSize: 11, fontWeight: '700', color: theme.muted, letterSpacing: 0.4, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 13, padding: 13 },
});
