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

/**
 * Resolves a structurally valid DOM insertion point right at the target block's
 * `+` position without ever nesting media inside <p>, <ul>, <ol>, <table>, <tr>, or <tbody>,
 * and without jumping past remaining sibling blocks or list/table items.
 */
export function resolveSafeInsertionPoint(
  doc: Document,
  startEl: Element | null,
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
  let parent: Element | null = null;
  let before: ChildNode | null = null;

  if (node === doc.body) {
    parent = doc.body;
    before = null;
  } else if (tag === 'LI' || tag === 'TD' || tag === 'TH' || tag === 'DD') {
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
    tag === 'TFOOT' ||
    tag === 'CAPTION'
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
