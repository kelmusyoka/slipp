import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Switch, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../lib/theme';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

interface RowProps { icon: string; bg: string; title: string; sub: string; subColor?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; last?: boolean }

function Row({ icon, bg, title, sub, subColor, onPress, right, danger, last }: RowProps) {
  return (
    <Pressable onPress={onPress} style={[styles.item, last && { borderBottomWidth: 0 }]}>
      <View style={[styles.ic, { backgroundColor: bg }]}><Text>{icon}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: danger ? '#C0392B' : theme.ink }}>{title}</Text>
        {!!sub && <Text style={{ fontSize: 11, color: subColor ?? theme.muted }}>{sub}</Text>}
      </View>
      {right ?? (onPress && !danger ? <Text style={{ color: '#C4BFB6' }}>›</Text> : null)}
    </Pressable>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.muted, marginLeft: 2, marginBottom: 7 }}>{label}</Text>
      <View style={styles.grp}>{children}</View>
    </View>
  );
}

export default function Settings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [notif, setNotif] = useState(true);
  const email = session?.user?.email ?? '';
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ padding: 20, paddingBottom: 10, backgroundColor: '#fff' }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: theme.ink }}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <View style={styles.profile}>
          <View style={styles.avatar}><Text style={{ color: '#fff', fontWeight: '800' }}>AM</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>{email || 'Signed in'}</Text>
            <Text style={{ fontSize: 11.5, color: theme.muted }}>Your Slipp account</Text>
          </View>
        </View>

        <Group label="BUSINESS">
          <Row icon="🏢" bg="#FFF0E6" title="Business profile" sub="Name, KRA PIN, VAT status" onPress={() => router.push('/profile-setup')} />
          <Row icon="🏷️" bg="#E7F0FF" title="Categories" sub="Add or remove expense categories" onPress={() => router.push('/categories')} />
          <Row icon="💱" bg="#E3F5EC" title="Currency & tax" sub="KES · VAT 16% default" onPress={() => {}} last />
        </Group>

        <Group label="APP">
          <Row icon="🔔" bg="#FDEFCF" title="Notifications" sub="Budget alerts, sync failures"
            right={<Switch value={notif} onValueChange={setNotif} trackColor={{ true: theme.brand, false: '#E8E6E1' }} thumbColor="#fff" />} />
          <Row icon="🔗" bg="#EDE7FF" title="Integrations" sub="QuickBooks connected" subColor={theme.green} onPress={() => router.push('/integrations')} />
          <Row icon="📤" bg="#E7F0FF" title="Export data" sub="CSV, PDF, KRA VAT return" onPress={() => {}} last />
        </Group>

        <Group label="ACCOUNT">
          <Row icon="⭐" bg="#FFF0E6" title="Subscription" sub="Pro · KSh 1,500/mo · renews 1 Jan" onPress={() => {}} />
          <Row icon="❓" bg="#E3F5EC" title="Help & support" sub="Guides, contact us" onPress={() => {}} />
          <Row icon="↪️" bg="#FDECEC" title="Sign out" sub="" danger onPress={() => supabase.auth.signOut()} last />
        </Group>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: theme.ink, borderRadius: 15, padding: 15 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center' },
  grp: { backgroundColor: '#fff', borderWidth: 1, borderColor: theme.line, borderRadius: 14, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderBottomWidth: 1, borderBottomColor: theme.line },
  ic: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
