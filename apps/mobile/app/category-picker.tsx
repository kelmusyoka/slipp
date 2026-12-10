import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

interface Cat { name: string; icon: string; bg: string; recent?: boolean }

const CATS: Cat[] = [
  { name: 'Groceries', icon: '🛒', bg: '#FFEEDD', recent: true },
  { name: 'Fuel & transport', icon: '⛽', bg: '#E7F0FF', recent: true },
  { name: 'Office supplies', icon: '🧾', bg: '#EDE7FF' },
  { name: 'Meals & entertainment', icon: '🍽️', bg: '#E3F5EC' },
  { name: 'Utilities', icon: '💡', bg: '#FDEFCF' },
  { name: 'Airtime & data', icon: '📡', bg: '#FDE7EC' },
  { name: 'Repairs & maintenance', icon: '🛠️', bg: '#E7F0FF' },
  { name: 'Inventory & stock', icon: '📦', bg: '#EDEBE6' },
];

export default function CategoryPicker() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState('Groceries');

  const match = (c: Cat) => c.name.toLowerCase().includes(q.trim().toLowerCase());
  const recent = CATS.filter((c) => c.recent && match(c));
  const all = CATS.filter((c) => !c.recent && match(c));

  const Row = ({ c }: { c: Cat }) => (
    <Pressable onPress={() => setSel(c.name)} style={[styles.cat, sel === c.name && styles.catSel]}>
      <View style={[styles.dot, { backgroundColor: c.bg }]}><Text>{c.icon}</Text></View>
      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.ink, flex: 1 }}>{c.name}</Text>
      {sel === c.name && <Text style={{ color: theme.brand, fontWeight: '800' }}>✓</Text>}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
        <Text style={{ fontSize: 16, fontWeight: '800', color: theme.ink }}>Choose category</Text>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8, backgroundColor: '#fff' }}>
        <View style={styles.search}>
          <Text style={{ color: theme.muted }}>🔍</Text>
          <TextInput value={q} onChangeText={setQ} placeholder="Search categories" placeholderTextColor={theme.muted} style={{ flex: 1, fontSize: 14, color: theme.ink }} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 8 }}>
        {recent.length > 0 && <Text style={styles.sec}>RECENT</Text>}
        {recent.map((c) => <Row key={c.name} c={c} />)}
        {all.length > 0 && <Text style={[styles.sec, { marginTop: 6 }]}>ALL CATEGORIES</Text>}
        {all.map((c) => <Row key={c.name} c={c} />)}
        <View style={styles.create}>
          <View style={styles.plus}><Text style={{ color: theme.brand }}>+</Text></View>
          <Text style={{ color: theme.brand, fontWeight: '600', fontSize: 14 }}>Create new category</Text>
        </View>
      </ScrollView>
      <View style={{ padding: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: theme.line }}>
        <Pressable onPress={() => router.back()} style={styles.apply}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Apply</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: theme.line },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#F4F3F0', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10 },
  sec: { fontSize: 11, fontWeight: '700', color: theme.muted, letterSpacing: 0.4 },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 13 },
  catSel: { borderColor: theme.brand, backgroundColor: '#FFF7F1' },
  dot: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  create: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D9D5CD', borderRadius: 13, padding: 13 },
  plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0E6', alignItems: 'center', justifyContent: 'center' },
  apply: { backgroundColor: theme.brand, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
});
