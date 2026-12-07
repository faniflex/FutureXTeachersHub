import { describe, expect, it } from 'vitest';
import { parseHtmlDocument } from '@/services/htmlParser';
import { buildStandaloneHtmlDocument } from '@/services/htmlExporter';

describe('htmlExporter', () => {
  it('preserves original DOCTYPE, head, scripts, comments, and body attributes verbatim on export', async () => {
    const original = `<!DOCTYPE html>
<html lang="en">
<head>
  <!-- Keep this comment & exact formatting -->
  <title>Note</title>
  <style>.title { color: navy; }</style>
  <script>window.MathJax = { tex: {} };</script>
  <script>console.log('original-script');</script>
</head>
<body class="notes" data-theme="academic">
  <h1 class="title">Title</h1>
</body>
</html>`;

    const parsed = parseHtmlDocument(original);
    const dirtyBodyHtml = `
      <h1 class="title vhe-editing" contenteditable="true" data-vhe-block-id="vhe_b_1">Title Edited</h1>
      <p data-vhe-block-id="vhe_b_2" contenteditable="false">Original editable? <span data-vhe-math-raw="true" contenteditable="false">$x^2$</span></p>
      <img src="data:image/png;base64,AAA=" class="vhe-selected" data-vhe-media-id="vhe_m_1" style="max-width: 100%; height: auto;">
      <div id="vhe-resize-box" data-vhe-internal="resize-box"></div>
    `;

    const exported = await buildStandaloneHtmlDocument(parsed, dirtyBodyHtml, {
      filename: 'out.html',
      embedOfflineMathJax: false,
      rawSourceHtml: original,
    });

    expect(exported).toContain('<!-- Keep this comment & exact formatting -->');
    expect(exported).toContain('<body class="notes" data-theme="academic">');
    expect(exported).toContain('<style>.title { color: navy; }</style>');
    expect(exported).toContain("console.log('original-script')");
    expect(exported).toContain('window.MathJax');
    expect(exported).toContain('Original editable? $x^2$');
    expect(exported).toContain('data:image/png;base64,AAA=');
    expect(exported).not.toContain('vhe-editing');
    expect(exported).not.toContain('vhe-selected');
    expect(exported).not.toContain('data-vhe-');
    expect(exported).not.toContain('vhe-resize-box');
  });
});
