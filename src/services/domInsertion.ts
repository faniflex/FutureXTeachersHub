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
   * anchors inside a list item are lifted to immediately after the enclosing list
   * while keeping table cells (<td>, <th>, <caption>) intact.
   */
  liftOutOfList?: boolean;
}

/**
 * Resolves a structurally valid DOM insertion point right at the target block's
 * `+` position without ever nesting blocks/media inside <p>, <ul>, <ol>, <table>, <tr>, or <tbody>,
 * and without jumping past remaining sibling blocks or table cells.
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
    } else if (
      tag === 'LI' ||
      tag === 'TD' ||
      tag === 'TH' ||
      tag === 'CAPTION' ||
      tag === 'DD'
    ) {
      // Insert right at the end of this list item / table cell where '+' was clicked,
      // rather than jumping after the entire list or table.
      parent = node;
      before = null;
    } else if (tag === 'DT') {
      parent = node.parentElement;
      before = node.nextSibling;
      if (parent && parent.tagName === 'DL') {
        const dl = parent;
        parent = dl.parentElement;
        before = dl.nextSibling;
      }
    } else if (
      tag === 'TR' ||
      tag === 'THEAD' ||
      tag === 'TBODY' ||
      tag === 'TFOOT'
    ) {
      const table = node.closest('table');
      if (table) {
        parent = table.parentElement;
        before = table.nextSibling;
      }
    } else {
      // For <p>, <h1>..<h6>, <blockquote>, <div>, <section>, <ul>, <table>, etc.,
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
        cur.tagName === 'TD' ||
        cur.tagName === 'TH' ||
        cur.tagName === 'CAPTION'
      ) {
        break;
      }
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
