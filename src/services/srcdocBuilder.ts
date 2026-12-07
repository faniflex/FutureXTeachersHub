import type { EditorMode, ParsedHtmlDocument } from '@/types/editor';
import { buildAttributesString } from '@/utils/domHelpers';
import { BRIDGE_CSS } from '@/iframe/bridgeStyles';
import { buildBridgeScript } from '@/iframe/bridgeScript';

export function buildIframeSrcDoc(
  parsed: ParsedHtmlDocument,
  sessionToken: string,
  initialMode: EditorMode,
): string {
  const htmlAttrsObj = { ...parsed.htmlAttributes };
  if (initialMode === 'edit') {
    htmlAttrsObj['data-vhe-mode'] = 'edit';
  }
  const htmlAttrs = buildAttributesString(htmlAttrsObj);
  const bodyAttrs = buildAttributesString(parsed.bodyAttributes);

  const injectedStyle = `<style data-vhe-internal="styles">${BRIDGE_CSS}</style>`;
  const injectedBridge = `<script data-vhe-internal="bridge">${buildBridgeScript(
    sessionToken,
    initialMode,
  )}</script>`;

  return `${parsed.doctype}
<html${htmlAttrs}>
<head>
${parsed.headHtml}
${injectedStyle}
</head>
<body${bodyAttrs}>
${parsed.bodyHtml}
${injectedBridge}
</body>
</html>`;
}
