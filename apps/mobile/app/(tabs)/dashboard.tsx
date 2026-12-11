import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Animated, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { financialHealth, generateBudgetTips } from '@slipp/logic';
import { spendByCategory, vatSummary, listBudgets } from '@slipp/api';
import type { SpendByCategory, VatSummary, Budget } from '@slipp/types';
import { theme, ksh } from '../../lib/theme';
import { recentMonthKeys, monthShort } from '../../lib/dates';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

const R = 32;
const CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const num = (v: unknown) => Number(v ?? 0) || 0;

function Gauge({ score }: { score: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = anim.addListener(({ value }) => setShown(Math.round(value)));
    Animated.timing(anim, { toValue: score, duration: 1200, useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [anim, score]);
  const offset = anim.interpolate({ inputRange: [0, 100], outputRange: [CIRC, 0] });
  return (
    <View style={{ width: 76, height: 76 }}>
      <Svg width={76} height={76} viewBox="0 0 76 76" style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={38} cy={38} r={R} stroke="rgba(255,255,255,0.14)" strokeWidth={7} fill="none" />
        <AnimatedCircle cx={38} cy={38} r={R} stroke={theme.brand} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={offset} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{shown}</Text>
      </View>
    </View>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { businessId } = useSession();

  const months = useMemo(() => recentMonthKeys(3), []);
  const [monthIdx, setMonthIdx] = useState(months.length - 1);
  const sel = months[monthIdx] ?? months[months.length - 1]!;

  const [cats, setCats] = useState<SpendByCategory[]>([]);
  const [vat, setVat] = useState<VatSummary | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const [c, v, b] = await Promise.all([
        spendByCategory(supabase, businessId, sel),
        vatSummary(supabase, businessId, sel),
        listBudgets(supabase, businessId, sel),
      ]);
      setCats(c);
      setVat(v);
      setBudgets(b);
    } catch {
      setCats([]);
      setVat(null);
      setBudgets([]);
    } finally {
      setLoading(false);
    }
  }, [businessId, sel]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const budgetMap = useMemo(() => {
    const m: Record<string, number> = {};
    budgets.forEach((b) => { m[b.category_id ?? 'uncat'] = num(b.amount); });
    return m;
  }, [budgets]);

  const catsView = cats.map((c) => ({
    categoryId: c.category_id,
    name: c.category_name ?? 'Uncategorized',
    color: c.category_color ?? '#9A978F',
    spend: num(c.total_spend),
    budget: budgetMap[c.category_id ?? 'uncat'] ?? 0,
    prevSpend: 0,
  }));

  const totalSpend = catsView.reduce((s, c) => s + c.spend, 0);
  const totalBudget = budgets.reduce((s, b) => s + num(b.amount), 0);
  const receiptsThisMonth = cats.reduce((s, c) => s + num(c.receipt_count), 0);
  const validCount = num(vat?.valid_invoice_count);
  const nonCompliant = num(vat?.non_compliant_count);
  const reclaimable = num(vat?.reclaimable_vat);

  const health = financialHealth({
    totalSpend,
    totalBudget,
    reclaimableInvoices: validCount,
    nonCompliantInvoices: nonCompliant,
    receiptsThisMonth,
  });
  const tips = generateBudgetTips(catsView, { nonCompliantCount: nonCompliant, recoverableVat: 0 });

  const maxSpend = Math.max(1, ...catsView.map((c) => Math.max(c.spend, c.budget)));
  const pctUsed = totalBudget > 0 ? Math.round((totalSpend / totalBudget) * 100) : 0;
  const bandColor = health.band === 'At risk' ? '#E5604D' : health.band === 'Fair' ? '#F0A825' : '#2FBF84';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 11, color: theme.muted }}>Insights</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.ink }}>Financial health</Text>
        </View>
        <Pressable onPress={() => router.push('/budgets')} style={styles.budgetsBtn}><Text style={{ fontSize: 12, fontWeight: '600', color: theme.brand }}>Budgets</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 15 }}>
        <View style={styles.gaugeCard}>
          <Gauge score={health.score} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Financial health</Text>
              <View style={{ backgroundColor: 'rgba(47,191,132,0.16)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: bandColor }}>{health.band}</Text>
              </View>
            </View>
            <Text style={{ fontSize: 12, color: '#B9B8B3', marginTop: 5, lineHeight: 17 }}>
              Budget {health.components.budgetAdherence} · VAT {health.components.vatCompliance} · Habit {health.components.captureHabit}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 11 }}>
          <View style={styles.stat}>
            <Text style={styles.statLbl}>SPENT · {monthShort(sel).toUpperCase()}</Text>
            <Text style={styles.statVal}>{ksh(totalSpend)}</Text>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{receiptsThisMonth} receipt{receiptsThisMonth === 1 ? '' : 's'}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLbl}>VAT RECLAIMABLE</Text>
            <Text style={styles.statVal}>{ksh(reclaimable)}</Text>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{validCount} tax invoice{validCount === 1 ? '' : 's'}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 11 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink }}>Monthly budget</Text>
            {totalBudget > 0 && <Text style={{ fontSize: 12, color: theme.muted }}>{ksh(totalSpend)} / {ksh(totalBudget)}</Text>}
          </View>
          {totalBudget > 0 ? (
            <>
              <View style={styles.track10}><View style={{ width: `${Math.min(100, pctUsed)}%`, height: '100%', backgroundColor: pctUsed > 100 ? '#E5604D' : theme.brand }} /></View>
              <Text style={{ fontSize: 11.5, color: pctUsed > 100 ? '#E5604D' : theme.green, fontWeight: '600', marginTop: 8 }}>
                {pctUsed}% used · {ksh(Math.max(0, totalBudget - totalSpend))} left
              </Text>
            </>
          ) : (
            <Pressable onPress={() => router.push('/budgets')}>
              <Text style={{ fontSize: 12.5, color: theme.brand, fontWeight: '600' }}>No budget set — tap to add one ›</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.card}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink, marginBottom: 10 }}>By category</Text>
          <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
            {months.map((m, i) => (
              <Pressable key={m} onPress={() => setMonthIdx(i)} style={[styles.mo, monthIdx === i && styles.moOn]}>
                <Text style={[styles.moTxt, monthIdx === i && { color: '#fff' }]}>{monthShort(m)}</Text>
              </Pressable>
            ))}
          </View>
          {loading ? (
            <ActivityIndicator color={theme.brand} style={{ marginVertical: 16 }} />
          ) : catsView.length === 0 ? (
            <Text style={{ fontSize: 12.5, color: theme.muted, paddingVertical: 8 }}>No expenses in {monthShort(sel)} yet.</Text>
          ) : (
            catsView.map((c) => (
              <View key={c.categoryId ?? c.name} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.ink }}><Text style={{ color: c.color }}>● </Text>{c.name}</Text>
                  <Text style={{ fontSize: 12.5, color: '#6B7280' }}>{ksh(c.spend)}</Text>
                </View>
                <View style={styles.track7}><View style={{ width: `${(c.spend / maxSpend) * 100}%`, height: '100%', backgroundColor: c.color }} /></View>
              </View>
            ))
          )}
        </View>

        <View style={styles.tips}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 11 }}>
            <View style={styles.tipIc}><Text style={{ color: '#fff', fontWeight: '800' }}>★</Text></View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.ink }}>Ways to save</Text>
          </View>
          {tips.length === 0 && <Text style={{ fontSize: 12.5, color: '#7A4B2A' }}>You are on track. No tips this month.</Text>}
          <View style={{ gap: 10 }}>
            {tips.map((t, i) => (
              <View key={t.id} style={{ flexDirection: 'row', gap: 10 }}>
                <Text style={{ color: theme.brand, fontWeight: '800' }}>{i + 1}</Text>
                <Text style={{ flex: 1, fontSize: 12.5, color: '#7A4B2A', lineHeight: 18 }}>
                  <Text style={{ fontWeight: '700' }}>{t.title}. </Text>{t.detail}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff' },
  budgetsBtn: { backgroundColor: '#FFF0E6', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  gaugeCard: { flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: theme.ink, borderRadius: 18, padding: 15, overflow: 'hidden' },
  stat: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 13 },
  statLbl: { fontSize: 11, color: theme.muted, fontWeight: '600' },
  statVal: { fontSize: 19, fontWeight: '800', color: theme.ink, marginTop: 3 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 16, padding: 15 },
  track10: { height: 10, backgroundColor: '#F0EEE9', borderRadius: 5, overflow: 'hidden' },
  track7: { height: 7, backgroundColor: '#F0EEE9', borderRadius: 4, overflow: 'hidden' },
  mo: { backgroundColor: '#F4F3F0', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  moOn: { backgroundColor: theme.brand },
  moTxt: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  tips: { backgroundColor: '#FFF7F1', borderWidth: 1, borderColor: '#F7D9C2', borderRadius: 16, padding: 15 },
  tipIc: { width: 28, height: 28, borderRadius: 9, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center' },
});
