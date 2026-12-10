import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme, ksh } from '../lib/theme';

const ROWS = [
  { name: 'Groceries', color: '#F2641E', spend: 26900, budget: 35000 },
  { name: 'Fuel & transport', color: '#2F6BD6', spend: 27300, budget: 25000 },
  { name: 'Utilities', color: '#B5760B', spend: 14700, budget: 20000 },
  { name: 'Meals', color: '#17A673', spend: 11500, budget: 15000 },
];

export default function Budgets() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const total = 120000, used = 86400;
  const over = ROWS.filter((r) => r.spend > r.budget);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 11, color: theme.muted }}>December 2026</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.ink }}>Budgets</Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
        <View style={styles.hero}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: theme.muted }}>Total monthly budget</Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>{Math.round((used / total) * 100)}% used</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginVertical: 4, marginBottom: 10 }}>
            {ksh(used)} <Text style={{ fontSize: 14, color: '#6B6862', fontWeight: '600' }}>/ 120,000</Text>
          </Text>
          <View style={{ height: 9, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 5, overflow: 'hidden' }}>
            <View style={{ width: `${(used / total) * 100}%`, height: '100%', backgroundColor: theme.brand }} />
          </View>
        </View>

        {over.map((r) => (
          <View key={r.name} style={styles.alert}>
            <Text style={{ fontSize: 14 }}>⚠️</Text>
            <Text style={{ flex: 1, fontSize: 12.5, color: '#9B2C22', lineHeight: 18 }}>
              <Text style={{ fontWeight: '700' }}>{r.name} is over budget</Text> by {ksh(r.spend - r.budget)}. Alerts are on.
            </Text>
          </View>
        ))}

        {ROWS.map((r) => {
          const isOver = r.spend > r.budget;
          const pct = Math.min(100, (r.spend / r.budget) * 100);
          return (
            <View key={r.name} style={styles.row}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.ink }}><Text style={{ color: r.color }}>● </Text>{r.name}</Text>
                <Text style={{ fontSize: 12, color: isOver ? '#C0392B' : theme.muted, fontWeight: isOver ? '600' : '400' }}>{ksh(r.spend)} / {r.budget.toLocaleString('en-KE')}</Text>
              </View>
              <View style={{ height: 8, backgroundColor: '#F0EEE9', borderRadius: 4, overflow: 'hidden' }}>
                <View style={{ width: `${pct}%`, height: '100%', backgroundColor: isOver ? '#C0392B' : r.color, borderRadius: 4 }} />
              </View>
              <Text style={{ fontSize: 11, fontWeight: '600', marginTop: 7, color: isOver ? '#C0392B' : theme.green }}>
                {isOver ? `Over by ${ksh(r.spend - r.budget)}` : `${ksh(r.budget - r.spend)} remaining`}
              </Text>
            </View>
          );
        })}

        <View style={styles.add}>
          <View style={styles.plus}><Text style={{ color: theme.brand }}>+</Text></View>
          <Text style={{ color: theme.brand, fontWeight: '600', fontSize: 14 }}>Add a category budget</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff' },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: theme.ink, borderRadius: 16, padding: 16 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#F3C3C3', borderRadius: 13, padding: 12 },
  row: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 14 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D9D5CD', borderRadius: 14, padding: 14 },
  plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0E6', alignItems: 'center', justifyContent: 'center' },
});
