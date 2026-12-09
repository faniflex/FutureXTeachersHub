import type { ExportOptions, ParsedHtmlDocument } from '@/types/editor';
import { buildAttributesString, sanitizeExportFilename } from '@/utils/domHelpers';
import { restoreSanitizedDocumentForExport } from './htmlSanitizer';

const OFFLINE_MATHJAX_LOCAL_PATH = '/mathjax/tex-svg.js';
const OFFLINE_MATHJAX_CDN_FALLBACK =
  'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js';

const EDITOR_ONLY_CLASSES = new Set([
  'vhe-editing',
  'vhe-selected',
  'vhe-inline-add',
]);

const EDITOR_ONLY_ATTRS = new Set([
  'data-vhe-block-id',
  'data-vhe-media-id',
  'data-vhe-math-id',
  'data-vhe-math-raw',
  'data-vhe-internal',
  'data-vhe-active',
  'data-vhe-wrap',
]);

export function restoreDisabledScripts(root: ParentNode): void {
  root.querySelectorAll('template[data-vhe-disabled-script]').forEach((tpl) => {
    const doc = tpl.ownerDocument;
    if (!doc) return;
    const holder = doc.createElement('div');
    holder.innerHTML = tpl.innerHTML;
    const script = holder.querySelector('script');
    if (script) {
      tpl.parentNode?.replaceChild(script, tpl);
    } else {
      tpl.parentNode?.removeChild(tpl);
    }
  });
}

export function cleanEditorArtifacts(root: Element): void {
  // Remove only temporary editor UI nodes
  root.querySelectorAll('[data-vhe-internal], [data-vne-control], .vhe-inline-add').forEach((el) => {
    el.remove();
  });

  // Unwrap temporary raw math protection spans back into pure text nodes
  root.querySelectorAll('span[data-vhe-math-raw]').forEach((span) => {
    const doc = span.ownerDocument;
    if (!doc) return;
    const parent = span.parentNode;
    const textNode = doc.createTextNode(span.textContent || '');
    parent?.replaceChild(textNode, span);
    if (parent && parent instanceof Element) {
      parent.normalize();
    }
  });

  const all = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const el of all) {
    // Only strip contenteditable if this element was an active editor block/math guard
    if (
      el.classList.contains('vhe-editing') ||
      el.tagName === 'MJX-CONTAINER' ||
      el.classList.contains('MathJax')
    ) {
      el.removeAttribute('contenteditable');
    }

    if (el.classList.length > 0) {
      const toRemove: string[] = [];
      el.classList.forEach((cls) => {
        if (EDITOR_ONLY_CLASSES.has(cls) || cls.startsWith('vne-')) {
          toRemove.push(cls);
        }
      });
      toRemove.forEach((cls) => el.classList.remove(cls));
      if (el.classList.length === 0) el.removeAttribute('class');
    }

    const attrNames: string[] = [];
    for (let i = 0; i < el.attributes.length; i++) {
      attrNames.push(el.attributes[i].name);
    }
    for (const name of attrNames) {
      if (EDITOR_ONLY_ATTRS.has(name) || name.startsWith('data-vne-')) {
        el.removeAttribute(name);
      }
    }
  }
}

function cleanBodyHtmlFragment(bodyHtml: string): string {
  const doc = new DOMParser().parseFromString(`<body>${bodyHtml}</body>`, 'text/html');
  restoreDisabledScripts(doc.body);
  cleanEditorArtifacts(doc.body);
  return doc.body.innerHTML;
}

/**
 * Replaces ONLY the inner content between <body...> and </body> in the original
 * raw HTML string so DOCTYPE, <html>, <head>, scripts, styles, comments, and
 * whitespace outside body edits remain completely unchanged.
 */
function spliceCleanBodyIntoOriginalHtml(
  rawSourceHtml: string,
  cleanedBodyHtml: string,
): string | null {
  const headCloseMatch = /<\/head\s*>/i.exec(rawSourceHtml);
  const searchStart = headCloseMatch
    ? headCloseMatch.index + headCloseMatch[0].length
    : 0;

  const bodyOpenRe = /<body\b[^>]*>/i;
  const sliceAfterHead = rawSourceHtml.slice(searchStart);
  const bodyOpenMatch = bodyOpenRe.exec(sliceAfterHead);
  if (!bodyOpenMatch) return null;

  const bodyContentStart =
    searchStart + bodyOpenMatch.index + bodyOpenMatch[0].length;
  const bodyCloseIndex = rawSourceHtml.toLowerCase().lastIndexOf('</body>');
  if (bodyCloseIndex < bodyContentStart) return null;

  return (
    rawSourceHtml.slice(0, bodyContentStart) +
    cleanedBodyHtml +
    rawSourceHtml.slice(bodyCloseIndex)
  );
}

async function fetchOfflineMathJaxSource(): Promise<string> {
  try {
    const localResp = await fetch(OFFLINE_MATHJAX_LOCAL_PATH);
    if (localResp.ok) {
      const text = await localResp.text();
      if (text.length > 50000 && !text.trimStart().startsWith('<!')) {
        return text;
      }
    }
  } catch {
    // Fallback to CDN
  }

  const cdnResp = await fetch(OFFLINE_MATHJAX_CDN_FALLBACK);
  if (!cdnResp.ok) {
    throw new Error(
      'Unable to download the offline MathJax runtime. Please check your internet connection or place tex-svg.js in public/mathjax/.',
    );
  }
  return await cdnResp.text();
}

function injectOfflineMathJax(doc: Document, mathJaxCode: string): void {
  doc.querySelectorAll('script[src]').forEach((script) => {
    const src = script.getAttribute('src') || '';
    if (/mathjax/i.test(src)) {
      script.remove();
    }
  });

  const safeCode = mathJaxCode.replace(/<\/script>/gi, '<\\/script>');
  const inlineScript = doc.createElement('script');
  inlineScript.textContent = safeCode;
  (doc.head || doc.body || doc.documentElement).appendChild(inlineScript);
}

export async function buildStandaloneHtmlDocument(
  parsed: ParsedHtmlDocument,
  cleanBodyHtml: string,
  options: ExportOptions & { rawSourceHtml?: string | null },
): Promise<string> {
  const cleanedBody = cleanBodyHtmlFragment(cleanBodyHtml);

  // Preserve original DOCTYPE, <html>, <head>, scripts, styles, and <body> attributes verbatim
  if (options.rawSourceHtml && !options.embedOfflineMathJax) {
    const spliced = spliceCleanBodyIntoOriginalHtml(
      options.rawSourceHtml,
      cleanedBody,
    );
    if (spliced !== null) {
      return spliced;
    }
  }

  const htmlAttrs = buildAttributesString(parsed.htmlAttributes);
  const bodyAttrs = buildAttributesString(parsed.bodyAttributes);

  const rawCombined = `${parsed.doctype}\n<html${htmlAttrs}>\n<head>${parsed.headHtml}</head>\n<body${bodyAttrs}>${cleanedBody}</body>\n</html>`;

  const parser = new DOMParser();
  const outDoc = parser.parseFromString(rawCombined, 'text/html');

  restoreDisabledScripts(outDoc.documentElement);
  restoreSanitizedDocumentForExport(outDoc);
  cleanEditorArtifacts(outDoc.documentElement);

  if (options.embedOfflineMathJax) {
    const mathJaxCode = await fetchOfflineMathJaxSource();
    injectOfflineMathJax(outDoc, mathJaxCode);
  }

  return `${parsed.doctype}\n${outDoc.documentElement.outerHTML}`;
}

export function triggerHtmlDownload(htmlContent: string, filename: string): string {
  const safeName = sanitizeExportFilename(filename);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return safeName;
}
