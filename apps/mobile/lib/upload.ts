import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { resetCapture, setCapture } from './capture-store';

type Nav = ReturnType<typeof useRouter>;

/**
 * Lets the user pick an existing receipt photo from their library and sends it
 * through the same OCR -> review flow as the camera. Returns false if cancelled.
 */
export async function uploadReceiptFromLibrary(nav: Nav): Promise<boolean> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 });
  const asset = res.assets?.[0];
  if (res.canceled || !asset?.base64) return false;
  resetCapture();
  setCapture({ imageUri: asset.uri, imageBase64: asset.base64, mediaType: asset.mimeType ?? 'image/jpeg' });
  nav.push('/processing');
  return true;
}
