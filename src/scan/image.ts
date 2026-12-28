import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_SIDE_PX = 1600;
const JPEG_QUALITY = 0.7;

/**
 * Resizes a photo so its longest side is at most 1600 px and re-encodes it as
 * JPEG (~0.7 quality). Returns raw base64 with no `data:` prefix, as the scan
 * API expects.
 */
export async function prepareScanImage(uri: string, width: number, height: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  try {
    if (Math.max(width, height) > MAX_SIDE_PX) {
      context.resize(width >= height ? { width: MAX_SIDE_PX, height: null } : { width: null, height: MAX_SIDE_PX });
    }
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY, base64: true });
      if (!result.base64) throw new Error('Image encoding returned no data');
      return result.base64;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
