import type { MediaCategory } from '../types/esports';

export interface CompressedImageResult {
  dataUrl: string;
  contentType: 'image/webp' | 'image/jpeg';
  sizeBytes: number;
  width: number;
  height: number;
}

const MAX_DATA_URL_LENGTH = 700_000; // safely below 750 KB rule cap & 1 MiB Firestore doc cap

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

async function loadImageSource(file: File): Promise<{
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image file.'));
    el.src = objectUrl;
  });

  return {
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const out = canvas.toDataURL(mime, quality);
  // Some browsers silently fall back to PNG if webp isn't supported
  if (!out.startsWith(`data:${mime};base64,`)) {
    return canvas.toDataURL('image/jpeg', quality);
  }
  return out;
}

export async function compressImageToDataUrl(
  file: File,
  category: MediaCategory
): Promise<CompressedImageResult> {
  const { source, width, height, cleanup } = await loadImageSource(file);
  try {
    const maxDim = category === 'Logo' ? 512 : 1280;
    let scale = Math.min(1, maxDim / Math.max(width, height, 1));
    let targetW = Math.max(1, Math.round(width * scale));
    let targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }

    const mimeAttempts: ('image/webp' | 'image/jpeg')[] = ['image/webp', 'image/jpeg'];
    const qualityAttempts = [0.85, 0.72, 0.6, 0.48, 0.36];

    for (let shrinkRound = 0; shrinkRound < 4; shrinkRound++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(source, 0, 0, targetW, targetH);

      for (const mime of mimeAttempts) {
        for (const q of qualityAttempts) {
          const dataUrl = encodeCanvas(canvas, mime, q);
          if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
            const actualMime: 'image/webp' | 'image/jpeg' = dataUrl.startsWith(
              'data:image/webp;base64,'
            )
              ? 'image/webp'
              : 'image/jpeg';
            return {
              dataUrl,
              contentType: actualMime,
              sizeBytes: estimateBase64Bytes(dataUrl),
              width: targetW,
              height: targetH,
            };
          }
        }
      }

      scale *= 0.75;
      targetW = Math.max(120, Math.round(width * scale));
      targetH = Math.max(120, Math.round(height * scale));
    }

    throw new Error('Image could not be compressed small enough. Please choose a smaller image.');
  } finally {
    cleanup();
  }
}
