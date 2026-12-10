import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Animated, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { financialHealth, generateBudgetTips } from '@slipp/logic';
import { theme, ksh } from '../../lib/theme';

// Demo numbers mirror apps/web/lib/demo.ts
type Cat = { name: string; color: string; spend: number; budget: number; prevSpend: number };
const MONTHS = ['Oct', 'Nov', 'Dec'] as const;
type Month = (typeof MONTHS)[number];
const BY_MONTH: Record<Month, Cat[]> = {
  Oct: [
    { name: 'Groceries', color: '#F2641E', spend: 31200, budget: 30000, prevSpend: 29000 },
    { name: 'Fuel', color: '#2F6BD6', spend: 22400, budget: 25000, prevSpend: 20000 },
    { name: 'Utilities', color: '#B5760B', spend: 12100, budget: 15000, prevSpend: 11500 },
    { name: 'Meals', color: '#17A673', spend: 7900, budget: 10000, prevSpend: 7000 },
  ],
  Nov: [
    { name: 'Groceries', color: '#F2641E', spend: 28600, budget: 30000, prevSpend: 31200 },
    { name: 'Fuel', color: '#2F6BD6', spend: 25100, budget: 25000, prevSpend: 22400 },
    { name: 'Utilities', color: '#B5760B', spend: 13400, budget: 15000, prevSpend: 12100 },
    { name: 'Meals', color: '#17A673', spend: 9200, budget: 10000, prevSpend: 7900 },
  ],
  Dec: [
    { name: 'Groceries', color: '#F2641E', spend: 26900, budget: 30000, prevSpend: 28600 },
    { name: 'Fuel', color: '#2F6BD6', spend: 27300, budget: 25000, prevSpend: 25100 },
    { name: 'Utilities', color: '#B5760B', spend: 14700, budget: 15000, prevSpend: 13400 },
    { name: 'Meals', color: '#17A673', spend: 11500, budget: 10000, prevSpend: 9200 },
  ],
};
const VAT = { reclaimable: 11904, validCount: 14, nonCompliantCount: 6, recoverableVat: 2100 };
const TOTAL_BUDGET = 120000;
const TOTAL_SPEND = 86400;

const R = 32;
const CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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
  const [month, setMonth] = useState<Month>('Dec');

  const health = useMemo(
    () => financialHealth({
      totalSpend: TOTAL_SPEND, totalBudget: TOTAL_BUDGET,
      reclaimableInvoices: VAT.validCount, nonCompliantInvoices: VAT.nonCompliantCount,
      receiptsThisMonth: 18,
    }),
    [],
  );
  const cats = BY_MONTH[month];
  const tips = useMemo(
    () => generateBudgetTips(
      BY_MONTH[month].map((c) => ({ categoryId: null, ...c })),
      { nonCompliantCount: VAT.nonCompliantCount, recoverableVat: VAT.recoverableVat },
    ),
    [month],
  );
  const maxSpend = Math.max(...cats.map((c) => Math.max(c.spend, c.budget)));
  const pctUsed = Math.round((TOTAL_SPEND / TOTAL_BUDGET) * 100);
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
        {/* Animated health gauge */}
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
            <Text style={styles.statLbl}>SPENT · DEC</Text>
            <Text style={styles.statVal}>{ksh(TOTAL_SPEND)}</Text>
            <Text style={{ fontSize: 11, color: theme.green, fontWeight: '600', marginTop: 2 }}>↓ 8% vs Nov</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLbl}>VAT RECLAIMABLE</Text>
            <Text style={styles.statVal}>{ksh(VAT.reclaimable)}</Text>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{VAT.validCount} tax invoices</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 11 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink }}>Monthly budget</Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>KSh 86.4k / 120k</Text>
          </View>
          <View style={styles.track10}><View style={{ width: `${pctUsed}%`, height: '100%', backgroundColor: theme.brand }} /></View>
          <Text style={{ fontSize: 11.5, color: theme.green, fontWeight: '600', marginTop: 8 }}>{pctUsed}% used · {ksh(TOTAL_BUDGET - TOTAL_SPEND)} left for 21 days</Text>
        </View>

        {/* Category breakdown with month filter */}
        <View style={styles.card}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.ink, marginBottom: 10 }}>By category</Text>
          <View style={{ flexDirection: 'row', gap: 7, marginBottom: 12 }}>
            {MONTHS.map((m) => (
              <Pressable key={m} onPress={() => setMonth(m)} style={[styles.mo, month === m && styles.moOn]}>
                <Text style={[styles.moTxt, month === m && { color: '#fff' }]}>{m}</Text>
              </Pressable>
            ))}
          </View>
          {cats.map((c) => (
            <View key={c.name} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.ink }}><Text style={{ color: c.color }}>● </Text>{c.name}</Text>
                <Text style={{ fontSize: 12.5, color: '#6B7280' }}>{ksh(c.spend)}</Text>
              </View>
              <View style={styles.track7}><View style={{ width: `${(c.spend / maxSpend) * 100}%`, height: '100%', backgroundColor: c.color }} /></View>
            </View>
          ))}
        </View>

        {/* Budget tips */}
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
