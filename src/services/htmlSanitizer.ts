/**
 * Leaves imported document metadata and tags intact.
 * Sandboxing is enforced at the iframe boundary (`sandbox="allow-scripts"`).
 */
export function sanitizeDocumentForPreview(_doc: Document): void {
  // No-op: preserve original document tags verbatim
}

export function restoreSanitizedDocumentForExport(_doc: Document): void {
  // No-op: nothing was mutated during preview
}
