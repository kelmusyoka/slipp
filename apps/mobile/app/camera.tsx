import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';

/** Capture screen. Camera view is a framed placeholder; swap for expo-camera later. */
export default function Camera() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [flash, setFlash] = useState(false);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.close}><Text style={{ color: '#fff', fontSize: 16 }}>✕</Text></Pressable>
        <View style={styles.pagePill}><Text style={styles.pillTxt}>Page 1 of 1</Text></View>
        <Pressable onPress={() => setFlash((f) => !f)} style={[styles.chip, flash && { backgroundColor: theme.brand }]}>
          <Text style={styles.chipTxt}>⚡ {flash ? 'Flash on' : 'Flash off'}</Text>
        </Pressable>
      </View>

      <View style={styles.viewfinder}>
        <View style={styles.stage} />
        <View style={styles.paper}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#2A2A28' }}>NAIVAS SUPERMARKET</Text>
          <Text style={{ fontSize: 9, color: '#777' }}>PIN: P051987654Z · TAX INVOICE</Text>
          <View style={styles.rule} />
          <Text style={{ fontSize: 9, lineHeight: 15, color: '#555' }}>
            {'Maize Flour 2kg      340.00\nCooking Oil 1L      520.00\nMilk 500ml x6      390.00\nDetergent             680.00'}
          </Text>
          <View style={styles.rule} />
          <Text style={{ fontSize: 10, fontWeight: '700', color: '#2A2A28' }}>{'VAT 16%    586.00\nTOTAL    KSh 4,250'}</Text>
          <Text style={{ fontSize: 8, color: '#888', marginTop: 6 }}>ETIMS: 0240081234000045</Text>
        </View>
        <View style={styles.frame} pointerEvents="none">
          <View style={[styles.corner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
          <View style={[styles.corner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
          <View style={[styles.corner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
          <View style={[styles.corner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />
        </View>
        <View style={styles.hint}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>✓ Edges detected · hold steady</Text></View>
      </View>

      <View style={styles.chipsRow}>
        <View style={styles.chip}><Text style={styles.chipTxt}>⟲ Retake</Text></View>
        <View style={styles.chip}><Text style={styles.chipTxt}>⧉ Multi-page</Text></View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <View style={{ width: 46 }} />
        <Pressable onPress={() => router.push('/processing')} style={styles.shutterOuter} accessibilityLabel="Capture">
          <View style={styles.shutterInner} />
        </Pressable>
        <View style={{ width: 46 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0C0C0B' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  pagePill: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  pillTxt: { color: '#fff', fontSize: 13, fontWeight: '600' },
  chip: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  chipTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  viewfinder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 },
  stage: { position: 'absolute', top: 14, left: 14, right: 14, bottom: 14, backgroundColor: '#1A1A18', borderRadius: 14 },
  paper: { width: 250, height: 360, backgroundColor: '#F3F1EC', borderRadius: 6, padding: 16, transform: [{ rotate: '-2deg' }] },
  rule: { height: 1, backgroundColor: '#D8D4CC', marginVertical: 8 },
  frame: { position: 'absolute', width: 258, height: 368, transform: [{ rotate: '-2deg' }] },
  corner: { position: 'absolute', width: 26, height: 26, borderColor: theme.brand },
  hint: { position: 'absolute', bottom: 26, backgroundColor: 'rgba(242,100,30,0.92)', borderRadius: 20, paddingHorizontal: 13, paddingVertical: 6 },
  chipsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 20, paddingBottom: 14 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30 },
  shutterOuter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.brand },
});
