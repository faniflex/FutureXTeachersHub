import { describe, expect, it } from 'vitest';
import { buildIframeSrcDoc } from '@/services/srcdocBuilder';
import { parseHtmlDocument } from '@/services/htmlParser';
import { buildStandaloneHtmlDocument } from '@/services/htmlExporter';
import { readMediaFileAsDataUrl } from '@/utils/fileReader';

describe('bridgeFlow & minimal Base64 media embedding', () => {
  it('embeds VHE_BRIDGE_HELLO handshake, inline + buttons, and minimal Base64 image insertion', () => {
    const parsed = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>Test</title></head><body><h1>Heading</h1><p>Paragraph</p></body></html>',
    );
    const srcDoc = buildIframeSrcDoc(parsed, 'tok-123', 'edit');

    expect(srcDoc).toContain('VHE_BRIDGE_HELLO');
    expect(srcDoc).toContain('VHE_OPEN_ADD_MENU');
    expect(srcDoc).toContain('vhe-inline-add');
    expect(srcDoc).toContain('tok-123');
    // Minimal Base64 insertion should not wrap images in figure/data-vhe-wrap
    expect(srcDoc).not.toContain("createdWrap.setAttribute('data-vhe-wrap', 'image')");
  });

  it('converts image and audio files to Base64 Data URLs and strips inline + buttons on export', async () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const audioBytes = new Uint8Array([
      0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ]);

    const imgFile = new File([pngBytes], 'diagram.png', { type: 'image/png' });
    const audioFile = new File([audioBytes], 'voice.mp3', { type: 'audio/mpeg' });

    const imgResult = await readMediaFileAsDataUrl(imgFile, 'image');
    const audioResult = await readMediaFileAsDataUrl(audioFile, 'audio');

    expect(imgResult.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(audioResult.dataUrl.startsWith('data:audio/mpeg;base64,')).toBe(true);

    const raw =
      '<!DOCTYPE html><html><head><title>T</title></head><body><p>Hi</p></body></html>';
    const parsed = parseHtmlDocument(raw);
    const liveBody = `
      <h1>Heading<button class="vhe-inline-add" data-vhe-internal="add-btn" contenteditable="false">+</button></h1>
      <img src="${imgResult.dataUrl}" style="max-width: 100%; height: auto;">
      <audio controls src="${audioResult.dataUrl}" style="max-width: 100%;"></audio>
    `;

    const exported = await buildStandaloneHtmlDocument(parsed, liveBody, {
      filename: 'out.html',
      embedOfflineMathJax: false,
      rawSourceHtml: raw,
    });

    expect(exported).not.toContain('vhe-inline-add');
    expect(exported).not.toContain('data-vhe-internal');
    expect(exported).not.toContain('data-vhe-wrap');
    expect(exported).toContain(`<img src="${imgResult.dataUrl}"`);
    expect(exported).toContain(`<audio controls="" src="${audioResult.dataUrl}"`);
  });
});
