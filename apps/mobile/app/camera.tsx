import { useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../lib/theme';
import { setCapture, resetCapture } from '../lib/capture-store';

/** Capture a receipt with the camera (or pick from the library), then send it to OCR. */
export default function Camera() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [busy, setBusy] = useState(false);

  if (!permission) return <View style={styles.root} />;

  if (!permission.granted) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permSub}>Slipp uses the camera to capture receipts.</Text>
        <Pressable onPress={requestPermission} style={styles.permBtn}><Text style={styles.permBtnTxt}>Grant access</Text></Pressable>
        <Pressable onPress={() => router.back()} style={{ marginTop: 14 }}><Text style={styles.permCancel}>Not now</Text></Pressable>
      </View>
    );
  }

  async function capture() {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
      if (!photo?.base64) throw new Error('capture failed');
      resetCapture();
      setCapture({ imageUri: photo.uri, imageBase64: photo.base64, mediaType: 'image/jpeg' });
      router.push('/processing');
    } catch {
      setBusy(false);
    }
  }

  async function pickFromLibrary() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 });
    const asset = res.assets?.[0];
    if (res.canceled || !asset?.base64) return;
    resetCapture();
    setCapture({ imageUri: asset.uri, imageBase64: asset.base64, mediaType: asset.mimeType ?? 'image/jpeg' });
    router.push('/processing');
  }

  return (
    <View style={styles.root}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" flash={flash} />

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.close}><Text style={{ color: '#fff', fontSize: 16 }}>✕</Text></Pressable>
        <Pressable onPress={() => setFlash((f) => (f === 'off' ? 'on' : 'off'))} style={[styles.chip, flash === 'on' && { backgroundColor: theme.brand }]}>
          <Text style={styles.chipTxt}>⚡ {flash === 'on' ? 'Flash on' : 'Flash off'}</Text>
        </Pressable>
      </View>

      <View style={styles.frame} pointerEvents="none">
        <View style={[styles.corner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[styles.corner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
        <View style={[styles.corner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[styles.corner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />
      </View>
      <View style={styles.hintWrap} pointerEvents="none"><View style={styles.hint}><Text style={styles.hintTxt}>Fit the whole receipt in the frame</Text></View></View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <Pressable onPress={pickFromLibrary} style={styles.sideBtn} accessibilityLabel="Choose from library"><Text style={{ fontSize: 20 }}>🖼️</Text></Pressable>
        <Pressable onPress={capture} style={styles.shutterOuter} accessibilityLabel="Capture">
          {busy ? <ActivityIndicator color={theme.brand} /> : <View style={styles.shutterInner} />}
        </Pressable>
        <View style={{ width: 52 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0C0C0B' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 30 },
  permTitle: { color: '#fff', fontSize: 19, fontWeight: '800', marginBottom: 8 },
  permSub: { color: '#B9B8B3', fontSize: 14, textAlign: 'center', marginBottom: 20 },
  permBtn: { backgroundColor: theme.brand, borderRadius: 12, paddingHorizontal: 22, paddingVertical: 13 },
  permBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  permCancel: { color: '#9A978F', fontSize: 14 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  chip: { backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  chipTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  frame: { position: 'absolute', top: '24%', bottom: '24%', left: '10%', right: '10%' },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: '#fff' },
  hintWrap: { position: 'absolute', bottom: 150, left: 0, right: 0, alignItems: 'center' },
  hint: { backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  hintTxt: { color: '#fff', fontSize: 12.5, fontWeight: '600' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 40 },
  sideBtn: { width: 52, height: 52, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  shutterOuter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.brand },
});
