import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Modal, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listCategories, listBudgets, spendByCategory, upsertBudget } from '@slipp/api';
import type { Category, Budget, SpendByCategory } from '@slipp/types';
import { theme, ksh } from '../lib/theme';
import { monthKey } from '../lib/dates';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';

const num = (v: unknown) => Number(v ?? 0) || 0;

export default function Budgets() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { businessId } = useSession();
  const month = monthKey();
  const monthLabel = new Date(month + 'T00:00:00').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });

  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [spends, setSpends] = useState<SpendByCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Category | null>(null);
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!businessId) return;
    setLoading(true);
    Promise.all([
      listCategories(supabase, businessId),
      listBudgets(supabase, businessId, month),
      spendByCategory(supabase, businessId, month),
    ])
      .then(([c, b, s]) => { setCategories(c); setBudgets(b); setSpends(s); })
      .catch(() => { setCategories([]); setBudgets([]); setSpends([]); })
      .finally(() => setLoading(false));
  }, [businessId, month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const budgetMap: Record<string, number> = {};
  budgets.forEach((b) => { if (b.category_id) budgetMap[b.category_id] = num(b.amount); });
  const spendMap: Record<string, number> = {};
  spends.forEach((s) => { if (s.category_id) spendMap[s.category_id] = num(s.total_spend); });

  const rows = categories.map((c) => ({ c, budget: budgetMap[c.id] ?? 0, spend: spendMap[c.id] ?? 0 }));
  const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
  const totalSpend = spends.reduce((s, r) => s + num(r.total_spend), 0);
  const pctUsed = totalBudget > 0 ? Math.round((totalSpend / totalBudget) * 100) : 0;
  const over = rows.filter((r) => r.budget > 0 && r.spend > r.budget);

  function openEditor(c: Category, current: number) {
    setEditing(c);
    setAmount(current > 0 ? String(current) : '');
  }

  async function saveBudget() {
    if (!editing || !businessId || saving) return;
    setSaving(true);
    try {
      await upsertBudget(supabase, businessId, {
        category_id: editing.id,
        period_month: month,
        amount: num(amount),
      });
      setEditing(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 11, color: theme.muted }}>{monthLabel}</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.ink }}>Budgets</Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
        <View style={styles.hero}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: theme.muted }}>Total monthly budget</Text>
            {totalBudget > 0 && <Text style={{ fontSize: 12, color: theme.muted }}>{pctUsed}% used</Text>}
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginVertical: 4, marginBottom: 10 }}>
            {ksh(totalSpend)} {totalBudget > 0 && <Text style={{ fontSize: 14, color: '#6B6862', fontWeight: '600' }}>/ {totalBudget.toLocaleString('en-KE')}</Text>}
          </Text>
          <View style={{ height: 9, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 5, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, pctUsed)}%`, height: '100%', backgroundColor: pctUsed > 100 ? '#E5604D' : theme.brand }} />
          </View>
        </View>

        {over.map((r) => (
          <View key={r.c.id} style={styles.alert}>
            <Text style={{ fontSize: 14 }}>⚠️</Text>
            <Text style={{ flex: 1, fontSize: 12.5, color: '#9B2C22', lineHeight: 18 }}>
              <Text style={{ fontWeight: '700' }}>{r.c.name} is over budget</Text> by {ksh(r.spend - r.budget)}.
            </Text>
          </View>
        ))}

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 20 }} />
        ) : (
          rows.map(({ c, budget, spend }) => {
            const isOver = budget > 0 && spend > budget;
            const pct = budget > 0 ? Math.min(100, (spend / budget) * 100) : 0;
            return (
              <Pressable key={c.id} onPress={() => openEditor(c, budget)} style={styles.row}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.ink }}><Text style={{ color: c.color }}>● </Text>{c.name}</Text>
                  {budget > 0 ? (
                    <Text style={{ fontSize: 12, color: isOver ? '#C0392B' : theme.muted, fontWeight: isOver ? '600' : '400' }}>{ksh(spend)} / {budget.toLocaleString('en-KE')}</Text>
                  ) : (
                    <Text style={{ fontSize: 12, color: theme.brand, fontWeight: '600' }}>Set budget ›</Text>
                  )}
                </View>
                {budget > 0 && (
                  <>
                    <View style={{ height: 8, backgroundColor: '#F0EEE9', borderRadius: 4, overflow: 'hidden' }}>
                      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: isOver ? '#C0392B' : c.color, borderRadius: 4 }} />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '600', marginTop: 7, color: isOver ? '#C0392B' : theme.green }}>
                      {isOver ? `Over by ${ksh(spend - budget)}` : `${ksh(budget - spend)} remaining`}
                    </Text>
                  </>
                )}
              </Pressable>
            );
          })
        )}
        {!loading && rows.length === 0 && (
          <Text style={{ color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 20 }}>Add categories first (Settings → Categories) to set budgets.</Text>
        )}
      </ScrollView>

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <Pressable style={styles.overlay} onPress={() => setEditing(null)}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.ink }}>
                <Text style={{ color: editing?.color }}>● </Text>{editing?.name}
              </Text>
              <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2, marginBottom: 14 }}>Monthly budget · {monthLabel}</Text>
              <View style={styles.amtRow}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: theme.muted }}>KSh</Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={theme.muted}
                  autoFocus
                  style={{ flex: 1, fontSize: 22, fontWeight: '800', color: theme.ink }}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Pressable onPress={() => setEditing(null)} style={styles.cancel}><Text style={{ color: '#6B7280', fontWeight: '600' }}>Cancel</Text></Pressable>
                <Pressable onPress={saveBudget} disabled={saving} style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Save budget</Text>}
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff' },
  back: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#F4F3F0', alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: theme.ink, borderRadius: 16, padding: 16 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#F3C3C3', borderRadius: 13, padding: 12 },
  row: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 14 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 28 },
  sheet: { backgroundColor: '#fff', borderRadius: 18, padding: 20 },
  amtRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: theme.fieldBorder, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  cancel: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: theme.fieldBorder },
  saveBtn: { flex: 1, backgroundColor: theme.brand, alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
});
