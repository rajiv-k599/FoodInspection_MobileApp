import TextRecognition from '@react-native-ml-kit/text-recognition';
import { Platform } from 'react-native';

import { findIngredientSection, type IngredientSection } from '@/scan/ingredientSection';

/**
 * Below this many non-space characters the photo is almost certainly blurry,
 * too far away or not a label. Tune on real labels.
 */
const MIN_TEXT_CHARS = 20;

export type LabelReading =
  /** Text was read; `section` is null if no ingredient list was found in it. */
  | { status: 'ok'; rawText: string; section: IngredientSection | null }
  /** Nothing readable: ask for a retake, send nothing. */
  | { status: 'noText' }
  | { status: 'tooLittleText' }
  /** ML Kit isn't in this build (Expo Go, web) or failed: fall back to image-only scans. */
  | { status: 'unavailable' };

/** Runs on-device ML Kit text recognition and the ingredient-section finder. */
export async function readLabel(imageUri: string): Promise<LabelReading> {
  if (Platform.OS === 'web') return { status: 'unavailable' };

  let rawText: string;
  let blocks: string[];
  try {
    const result = await TextRecognition.recognize(imageUri);
    rawText = result.text ?? '';
    blocks = (result.blocks ?? []).map((b) => b.text);
  } catch {
    return { status: 'unavailable' };
  }

  const charCount = rawText.replace(/\s/g, '').length;
  if (charCount === 0) return { status: 'noText' };
  if (charCount < MIN_TEXT_CHARS) return { status: 'tooLittleText' };

  return { status: 'ok', rawText, section: findIngredientSection(rawText, blocks) };
}
