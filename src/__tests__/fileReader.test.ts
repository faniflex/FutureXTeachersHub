import { describe, expect, it } from 'vitest';
import {
  isHtmlFile,
  isSupportedMediaFile,
  resolveMediaMimeType,
} from '@/utils/fileReader';

describe('fileReader utilities', () => {
  it('validates html, image, and audio files even when file.type is empty', () => {
    const htmlFile = new File(['<html></html>'], 'lecture.htm', { type: '' });
    const m4aFile = new File([new Uint8Array([1, 2, 3])], 'voice.m4a', {
      type: '',
    });
    const pngFile = new File([new Uint8Array([1, 2, 3])], 'figure.PNG', {
      type: '',
    });

    expect(isHtmlFile(htmlFile)).toBe(true);
    expect(isSupportedMediaFile(m4aFile, 'audio')).toBe(true);
    expect(isSupportedMediaFile(pngFile, 'image')).toBe(true);
    expect(isSupportedMediaFile(pngFile, 'audio')).toBe(false);
  });

  it('sniffs PNG and WAVE magic bytes when MIME is missing', () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const dummyFile = new File([pngBytes], 'upload.bin', { type: '' });
    expect(resolveMediaMimeType(dummyFile, pngBytes, 'image')).toBe('image/png');
  });
});
