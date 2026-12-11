import { supabase } from './supabase';
import type { ExtractedReceipt } from '@slipp/types';

/**
 * Sends a base64 receipt image to the `extract-receipt` edge function and
 * returns the structured fields. The Anthropic key stays server-side.
 */
export async function extractReceipt(
  imageBase64: string,
  mediaType = 'image/jpeg'
): Promise<ExtractedReceipt> {
  const { data, error } = await supabase.functions.invoke('extract-receipt', {
    body: { image_base64: imageBase64, media_type: mediaType },
  });
  if (error) throw new Error(error.message ?? 'Could not reach the scanner.');
  if (data?.error) throw new Error(String(data.error));
  if (!data?.extracted) throw new Error('The scanner returned no data.');
  return data.extracted as ExtractedReceipt;
}
