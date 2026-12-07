import type { ParsedHtmlDocument } from '@/types/editor';
import { sanitizeDocumentForPreview } from './htmlSanitizer';

const EXECUTABLE_SCRIPT_TYPES = new Set([
  '',
  'text/javascript',
  'application/javascript',
  'module',
  'text/ecmascript',
  'application/ecmascript',
]);

export function isMathJaxScriptElement(script: HTMLScriptElement): boolean {
  const type = (script.getAttribute('type') || '').toLowerCase().trim();
  // Non-executable script types such as math/tex or application/json are safe data blocks
  if (!EXECUTABLE_SCRIPT_TYPES.has(type)) {
    return true;
  }

  const src = script.getAttribute('src') || '';
  if (/mathjax/i.test(src)) {
    return true;
  }

  const text = script.textContent || '';
  if (text.length < 30000 && /\bMathJax\b/.test(text)) {
    return true;
  }

  return false;
}

export function extractDoctype(doc: Document): string {
  const dt = doc.doctype;
  if (!dt) return '<!DOCTYPE html>';
  let out = `<!DOCTYPE ${dt.name}`;
  if (dt.publicId) out += ` PUBLIC "${dt.publicId}"`;
  if (dt.systemId) out += `${dt.publicId ? ' ' : ' SYSTEM'}"${dt.systemId}"`;
  return `${out}>`;
}

function collectAttributes(el: Element): Record<string, string> {
  const map: Record<string, string> = {};
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    map[attr.name] = attr.value;
  }
  return map;
}

function detectExternalRelativeAssets(doc: Document): string[] {
  const urls = new Set<string>();
  const elements = doc.querySelectorAll('img[src], audio[src], source[src], link[href]');
  elements.forEach((el) => {
    const raw = el.getAttribute('src') || el.getAttribute('href') || '';
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (
      trimmed.startsWith('data:') ||
      trimmed.startsWith('blob:') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('//') ||
      trimmed.startsWith('#')
    ) {
      return;
    }
    urls.add(trimmed);
  });
  return Array.from(urls);
}

export function parseHtmlDocument(
  htmlText: string,
  options: { runScripts?: boolean } = {},
): ParsedHtmlDocument {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');

  if (!doc || !doc.documentElement || !doc.body) {
    throw new Error('The file does not contain a valid HTML body.');
  }

  const hasMathJax =
    Array.from(doc.querySelectorAll('script')).some(isMathJaxScriptElement) ||
    doc.querySelector('mjx-container, .MathJax, script[type^="math/tex"]') !== null ||
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\))/.test(doc.body.textContent || '');

  const externalAssetUrls = detectExternalRelativeAssets(doc);

  const allowScripts = options.runScripts ?? true;
  let disabledScriptCount = 0;
  const scripts = Array.from(doc.querySelectorAll('script'));
  for (const script of scripts) {
    if (isMathJaxScriptElement(script)) continue;
    if (allowScripts) continue;

    const tpl = doc.createElement('template');
    tpl.setAttribute('data-vhe-disabled-script', '1');
    tpl.innerHTML = script.outerHTML;
    script.parentNode?.replaceChild(tpl, script);
    disabledScriptCount++;
  }

  sanitizeDocumentForPreview(doc);

  const title =
    doc.querySelector('title')?.textContent?.trim() || 'Untitled HTML Document';

  return {
    doctype: extractDoctype(doc),
    htmlAttributes: collectAttributes(doc.documentElement),
    headHtml: doc.head ? doc.head.innerHTML : '',
    bodyAttributes: collectAttributes(doc.body),
    bodyHtml: doc.body.innerHTML,
    title,
    hasMathJax,
    disabledScriptCount,
    externalAssetUrls,
  };
}
