import { describe, expect, it } from 'vitest';
import { parseHtmlDocument } from '@/services/htmlParser';

describe('htmlParser', () => {
  it('allows JavaScript and MathJax scripts by default on import', () => {
    const html = `<!DOCTYPE html>
<html lang="en" class="theme-light">
<head>
  <title>Physics Notes</title>
  <style>body { color: #111; }</style>
  <script>window.MathJax = { tex: { inlineMath: [['$', '$']] } };</script>
  <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script>
  <script>console.log('custom widget');</script>
</head>
<body data-course="phy101">
  <p>Velocity is $v = dx/dt$.</p>
  <img src="images/diagram.png" alt="Diagram" />
</body>
</html>`;

    const parsed = parseHtmlDocument(html);

    expect(parsed.title).toBe('Physics Notes');
    expect(parsed.hasMathJax).toBe(true);
    expect(parsed.htmlAttributes).toEqual({ lang: 'en', class: 'theme-light' });
    expect(parsed.bodyAttributes).toEqual({ 'data-course': 'phy101' });
    expect(parsed.disabledScriptCount).toBe(0);
    expect(parsed.headHtml).toContain('window.MathJax');
    expect(parsed.headHtml).toContain('tex-svg.js');
    expect(parsed.headHtml).toContain("console.log('custom widget');");
    expect(parsed.headHtml).not.toContain('data-vhe-disabled-script');
    expect(parsed.externalAssetUrls).toEqual(['images/diagram.png']);
  });

  it('can still pause non-MathJax scripts when runScripts is explicitly false', () => {
    const html = `<html><head><script>window.x = 1;</script></head><body><p>Hi</p></body></html>`;
    const parsed = parseHtmlDocument(html, { runScripts: false });
    expect(parsed.disabledScriptCount).toBe(1);
    expect(parsed.headHtml).toContain('data-vhe-disabled-script');
  });
});
