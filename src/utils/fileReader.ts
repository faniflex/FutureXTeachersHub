import type { MediaKind } from '@/types/editor';

const IMAGE_EXTENSION_RE = /\.(png|jpe?g|gif|svg|webp|bmp|avif|ico|tiff?)$/i;
const AUDIO_EXTENSION_RE = /\.(mp3|wav|ogg|oga|aac|m4a|flac|opus|weba|webm|mid|midi)$/i;
const HTML_EXTENSION_RE = /\.(html?|xhtml)$/i;

const EXTENSION_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  bmp: 'image/bmp',
  avif: 'image/avif',
  ico: 'image/x-icon',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  opus: 'audio/opus',
  weba: 'audio/webm',
  webm: 'audio/webm',
  mid: 'audio/midi',
  midi: 'audio/midi',
};

export function isHtmlFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  return (
    HTML_EXTENSION_RE.test(file.name) ||
    mime === 'text/html' ||
    mime === 'application/xhtml+xml'
  );
}

export function isSupportedMediaFile(file: File, kind: MediaKind): boolean {
  const mime = (file.type || '').toLowerCase();
  if (kind === 'image') {
    return mime.startsWith('image/') || IMAGE_EXTENSION_RE.test(file.name);
  }
  return mime.startsWith('audio/') || AUDIO_EXTENSION_RE.test(file.name);
}

/**
 * Infers MIME type from File.type, filename extension, and magic-byte header.
 * Crucial on Android/iOS cloud pickers where file.type is frequently empty.
 */
export function resolveMediaMimeType(
  file: File,
  bytes: Uint8Array,
  kind: MediaKind,
): string {
  const declared = (file.type || '').toLowerCase().trim();
  if (declared && declared !== 'application/octet-stream') {
    return declared;
  }

  // Magic-byte sniffing
  if (bytes.length >= 12) {
    // PNG
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return 'image/png';
    }
    // JPEG
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image/jpeg';
    }
    // GIF
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
      return 'image/gif';
    }
    // RIFF WAVE / WebP
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46
    ) {
      const tag = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (tag === 'WEBP') return 'image/webp';
      if (tag === 'WAVE') return 'audio/wav';
    }
    // OGG
    if (
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53
    ) {
      return 'audio/ogg';
    }
    // FLAC
    if (
      bytes[0] === 0x66 &&
      bytes[1] === 0x4c &&
      bytes[2] === 0x61 &&
      bytes[3] === 0x43
    ) {
      return 'audio/flac';
    }
    // MP3 ID3
    if (
      (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
    ) {
      return 'audio/mpeg';
    }
  }

  const extMatch = /\.([a-z0-9]+)$/i.exec(file.name);
  if (extMatch) {
    const mapped = EXTENSION_MIME_MAP[extMatch[1].toLowerCase()];
    if (mapped) return mapped;
  }

  return kind === 'image' ? 'image/png' : 'audio/mpeg';
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x4000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

async function readArrayBufferWithFallback(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    try {
      return await file.arrayBuffer();
    } catch {
      // Fall through to FileReader compatibility fallback
    }
  }

  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Unexpected non-binary result while reading file.'));
      }
    };
    reader.onerror = () => {
      const errName = reader.error?.name ?? 'ReadError';
      if (errName === 'NotReadableError') {
        reject(
          new Error(
            'The file could not be accessed from cloud storage. Please save a copy locally to your device and try again.',
          ),
        );
      } else {
        reject(new Error(`Unable to read the selected file (${errName}).`));
      }
    };
    reader.onabort = () => reject(new Error('File reading was cancelled.'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Reads an HTML document as UTF-8 text using ArrayBuffer primary path + FileReader fallback.
 */
export async function readHtmlFileAsText(file: File): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error('The selected file is empty or inaccessible.');
  }
  try {
    const buffer = await readArrayBufferWithFallback(file);
    return new TextDecoder('utf-8').decode(buffer);
  } catch (err) {
    // Secondary text fallback for older browsers
    if (typeof file.text === 'function') {
      try {
        return await file.text();
      } catch {
        // rethrow original contextual error
      }
    }
    throw err instanceof Error
      ? err
      : new Error('The HTML document could not be read.');
  }
}

/**
 * Reads an image or audio File/Blob into a Base64 Data URL immediately without
 * dropping references on mobile cloud-backed file providers.
 */
export async function readMediaFileAsDataUrl(
  file: File,
  kind: MediaKind,
): Promise<{ dataUrl: string; mimeType: string; byteSize: number }> {
  if (!file || file.size === 0) {
    throw new Error('The selected media file is empty or inaccessible.');
  }

  try {
    const buffer = await readArrayBufferWithFallback(file);
    const bytes = new Uint8Array(buffer);
    const mimeType = resolveMediaMimeType(file, bytes, kind);
    const base64 = arrayBufferToBase64(buffer);
    return {
      dataUrl: `data:${mimeType};base64,${base64}`,
      mimeType,
      byteSize: bytes.byteLength,
    };
  } catch (err) {
    // Compatibility fallback via FileReader.readAsDataURL for constrained mobile browsers
    const fallbackUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
          resolve(reader.result);
        } else {
          reject(err instanceof Error ? err : new Error('Failed to encode file as Base64.'));
        }
      };
      reader.onerror = () => {
        reject(err instanceof Error ? err : new Error('Failed to read media file.'));
      };
      reader.readAsDataURL(file);
    });

    const mimeMatch = /^data:([^;]+);base64,/i.exec(fallbackUrl);
    return {
      dataUrl: fallbackUrl,
      mimeType: mimeMatch?.[1] || (kind === 'image' ? 'image/png' : 'audio/mpeg'),
      byteSize: file.size,
    };
  }
}
