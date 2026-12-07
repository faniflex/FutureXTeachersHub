import type { MediaKind } from '@/types/editor';
import {
  isSupportedMediaFile,
  readMediaFileAsDataUrl,
} from '@/utils/fileReader';
import { formatBytes } from '@/utils/domHelpers';

export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
export const RECOMMENDED_MEDIA_BYTES = 12 * 1024 * 1024;

export interface ProcessedMediaResult {
  dataUrl: string;
  mimeType: string;
  filename: string;
  byteSize: number;
  warning: string | null;
}

export async function processMediaFile(
  file: File,
  kind: MediaKind,
): Promise<ProcessedMediaResult> {
  if (!isSupportedMediaFile(file, kind)) {
    throw new Error(
      kind === 'image'
        ? 'Unsupported image format. Please select a PNG, JPG, GIF, WebP, SVG, or BMP file.'
        : 'Unsupported audio format. Please select an MP3, WAV, OGG, M4A, AAC, or FLAC file.',
    );
  }

  if (file.size === 0) {
    throw new Error(
      'This file appears to be empty or is still downloading from cloud storage.',
    );
  }

  if (file.size > MAX_MEDIA_BYTES) {
    throw new Error(
      `This file is ${formatBytes(file.size)}. Please choose a ${kind} file under ${formatBytes(MAX_MEDIA_BYTES)}.`,
    );
  }

  const { dataUrl, mimeType, byteSize } = await readMediaFileAsDataUrl(file, kind);

  const warning =
    byteSize > RECOMMENDED_MEDIA_BYTES
      ? `Large ${kind} file (${formatBytes(byteSize)}) embedded. Exporting may take a moment.`
      : null;

  return {
    dataUrl,
    mimeType,
    filename: file.name || `${kind}.${kind === 'image' ? 'png' : 'mp3'}`,
    byteSize,
    warning,
  };
}
