import type { ExtractedReceipt } from '@slipp/types';

/**
 * Tiny module-level store to carry a captured receipt between the
 * camera -> processing -> review screens (base64 images are too big for route params).
 */
export type CaptureState = {
  imageUri?: string;
  imageBase64?: string;
  mediaType?: string;
  extracted?: ExtractedReceipt | null;
  error?: string;
};

let state: CaptureState = {};

export function setCapture(patch: Partial<CaptureState>) {
  state = { ...state, ...patch };
}
export function getCapture(): CaptureState {
  return state;
}
export function resetCapture() {
  state = {};
}
