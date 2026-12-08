export const INLINE_TAGS = new Set([
  'SPAN',
  'A',
  'B',
  'I',
  'EM',
  'STRONG',
  'U',
  'S',
  'SMALL',
  'MARK',
  'SUB',
  'SUP',
  'CODE',
  'KBD',
  'SAMP',
  'VAR',
  'ABBR',
  'CITE',
  'Q',
  'TIME',
  'LABEL',
  'FONT',
  'BIG',
  'TT',
  'INS',
  'DEL',
  'BDI',
  'BDO',
  'IMG',
  'BR',
  'WBR',
  'MJX-CONTAINER',
]);

export const INVALID_MEDIA_PARENTS = new Set([
  'P',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'UL',
  'OL',
  'MENU',
  'DL',
  'TABLE',
  'THEAD',
  'TBODY',
  'TFOOT',
  'TR',
  'COLGROUP',
  'SELECT',
  'OPTGROUP',
  'TEXTAREA',
  'PRE',
  'SCRIPT',
  'STYLE',
]);

export interface InsertionPoint {
  parent: Element;
  before: ChildNode | null;
}

export interface InsertionOptions {
  /**
   * When true (for text blocks such as headings, paragraphs, lists, and quotes),
   * anchors inside a list item are lifted to immediately after the enclosing list.
   */
  liftOutOfList?: boolean;
}

/**
 * Resolves a structurally valid DOM insertion point `{ parent, before }` immediately
 * after the target block (p, h1-h6, li, blockquote, table cells, dl/dt/dd, etc.)
 * without nesting blocks/media inside invalid parents or falling back to end of <body>
 * unless no anchor exists.
 */
export function resolveSafeInsertionPoint(
  doc: Document,
  startEl: Element | null,
  options?: InsertionOptions,
): InsertionPoint | null {
  if (!doc || !doc.body) return null;

  let node: Element | null =
    startEl && startEl.nodeType === 1 && doc.body.contains(startEl)
      ? startEl
      : doc.body;

  const existingWrap = node.closest('[data-vhe-wrap],[data-vne-wrap]');
  if (existingWrap) {
    node = existingWrap;
  }

  let parent: Element | null = null;
  let before: ChildNode | null = null;

  if (node.tagName === 'IMG' || node.tagName === 'AUDIO') {
    parent = node.parentElement;
    before = node.nextSibling;
  } else {
    // Climb out of inline formatting tags (e.g. <strong>, <a>, <span>)
    let guard = 0;
    while (
      node &&
      node !== doc.body &&
      INLINE_TAGS.has(node.tagName) &&
      guard++ < 100
    ) {
      node = node.parentElement;
    }
    if (!node) node = doc.body;

    const tag = node.tagName;

    if (node === doc.body) {
      parent = doc.body;
      before = null;
    } else if (tag === 'LI') {
      if (options?.liftOutOfList) {
        const list = node.closest('ul, ol, menu');
        if (list && list.parentElement) {
          parent = list.parentElement;
          before = list.nextSibling;
        } else {
          parent = node.parentElement;
          before = node.nextSibling;
        }
      } else {
        // Insert right inside the clicked <li> or after its list when invalid
        parent = node;
        before = null;
      }
    } else if (tag === 'DD') {
      parent = node;
      before = null;
    } else if (tag === 'DT') {
      const dl = node.closest('dl');
      if (dl && dl.parentElement) {
        parent = dl.parentElement;
        before = dl.nextSibling;
      } else {
        parent = node.parentElement;
        before = node.nextSibling;
      }
    } else if (
      tag === 'TD' ||
      tag === 'TH' ||
      tag === 'CAPTION' ||
      tag === 'TR' ||
      tag === 'THEAD' ||
      tag === 'TBODY' ||
      tag === 'TFOOT' ||
      tag === 'TABLE'
    ) {
      const table = tag === 'TABLE' ? node : node.closest('table');
      if (table && table.parentElement) {
        parent = table.parentElement;
        before = table.nextSibling;
      }
    } else {
      // For <p>, <h1>..<h6>, <blockquote>, <ul>, <ol>, <dl>, <div>, <section>, etc.,
      // insert immediately after that block (before its nextSibling).
      parent = node.parentElement;
      before = node.nextSibling;
    }
  }

  if (options?.liftOutOfList && parent) {
    let cur: Element | null = parent;
    let guardList = 0;
    while (cur && cur !== doc.body && guardList++ < 100) {
      if (
        cur.tagName === 'UL' ||
        cur.tagName === 'OL' ||
        cur.tagName === 'MENU'
      ) {
        if (cur.parentElement) {
          parent = cur.parentElement;
          before = cur.nextSibling;
        }
        break;
      }
      cur = cur.parentElement;
    }
  }

  let guard2 = 0;
  while (
    parent &&
    parent !== doc.body &&
    (INLINE_TAGS.has(parent.tagName) || INVALID_MEDIA_PARENTS.has(parent.tagName)) &&
    guard2++ < 100
  ) {
    before = parent.nextSibling;
    parent = parent.parentElement;
  }

  if (!parent || parent.nodeType !== 1) {
    parent = doc.body;
    before = null;
  }

  return { parent, before };
}

/**
 * Inserts a node at a previously resolved InsertionPoint.
 */
export function insertNodeAtPoint(
  point: InsertionPoint | null,
  node: Node,
): boolean {
  if (!point || !point.parent) return false;
  if (point.before && point.before.parentNode === point.parent) {
    point.parent.insertBefore(node, point.before);
  } else {
    point.parent.appendChild(node);
  }
  return true;
}
