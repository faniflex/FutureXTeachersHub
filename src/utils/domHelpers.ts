export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeExportFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ');
  if (!cleaned) return 'notes-edited.html';
  return /\.(html?|xhtml)$/i.test(cleaned) ? cleaned : `${cleaned}.html`;
}

export function defaultEditedFilename(originalName: string): string {
  const base = originalName.replace(/\.(html?|xhtml)$/i, '').trim() || 'notes';
  if (base.endsWith('-edited')) return `${base}.html`;
  return `${base}-edited.html`;
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildAttributesString(attrs: Record<string, string>): string {
  const entries = Object.entries(attrs);
  if (entries.length === 0) return '';
  return (
    ' ' +
    entries
      .map(([k, v]) => (v === '' ? k : `${k}="${escapeHtmlAttr(v)}"`))
      .join(' ')
  );
}
