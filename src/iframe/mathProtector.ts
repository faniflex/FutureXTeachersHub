const SKIP_MATH_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'CODE',
  'PRE',
  'TEXTAREA',
  'MJX-CONTAINER',
  'MJX-ASSISTIVE-MML',
  'MATH',
]);

// Matches display math ($$...$$, \[...\]) and inline math (\(...\), $...$)
// while ignoring escaped \$ and avoiding multiline unmatched single $.
const LATEX_TOKEN_RE =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(?<!\\)\$(?!\s)([^\n$]*?[^\s\\$]|[^\s\\$])\$(?!\d))/g;

export function isInsideMathContainer(node: Node | null): boolean {
  let current: Node | null = node;
  let guard = 0;
  while (current && guard++ < 200) {
    if (current.nodeType === 1) {
      const el = current as Element;
      const tag = el.tagName;
      if (
        tag === 'MJX-CONTAINER' ||
        tag === 'MJX-ASSISTIVE-MML' ||
        tag === 'MATH' ||
        el.hasAttribute('data-vhe-math-raw') ||
        el.hasAttribute('data-math-type') ||
        el.classList.contains('fx-math-node')
      ) {
        return true;
      }
      if (
        el.classList.contains('MathJax') ||
        el.classList.contains('MathJax_Preview') ||
        el.classList.contains('MathJax_Display') ||
        el.classList.contains('MathJax_SVG')
      ) {
        return true;
      }
    }
    current = current.parentNode;
  }
  return false;
}

/**
 * Wraps raw LaTeX expressions in atomic non-editable spans before enabling
 * contenteditable on a text block so delimiters cannot be split during typing.
 */
export function protectRawMathInElement(root: Element): number {
  const doc = root.ownerDocument;
  if (!doc) return 0;

  // Mark rendered MathJax containers non-editable
  root
    .querySelectorAll('mjx-container, .fx-math-node, .MathJax, .MathJax_Display, .MathJax_SVG')
    .forEach((mjx) => {
      mjx.setAttribute('contenteditable', 'false');
    });

  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      let p = node.parentElement;
      while (p && p !== root.parentElement) {
        if (
          SKIP_MATH_TAGS.has(p.tagName) ||
          p.hasAttribute('data-vhe-math-raw') ||
          p.hasAttribute('data-math-type') ||
          p.classList.contains('fx-math-node')
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        p = p.parentElement;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  let current: Node | null = walker.nextNode();
  while (current) {
    textNodes.push(current as Text);
    current = walker.nextNode();
  }

  let wrappedCount = 0;
  for (const textNode of textNodes) {
    const value = textNode.nodeValue || '';
    LATEX_TOKEN_RE.lastIndex = 0;
    if (!LATEX_TOKEN_RE.test(value)) continue;

    LATEX_TOKEN_RE.lastIndex = 0;
    const frag = doc.createDocumentFragment();
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = LATEX_TOKEN_RE.exec(value)) !== null) {
      if (match.index > lastIndex) {
        frag.appendChild(doc.createTextNode(value.slice(lastIndex, match.index)));
      }
      const span = doc.createElement('span');
      span.setAttribute('data-vhe-math-raw', 'true');
      span.setAttribute('contenteditable', 'false');
      span.setAttribute('tabindex', '-1');
      span.textContent = match[0];
      frag.appendChild(span);
      wrappedCount++;
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < value.length) {
      frag.appendChild(doc.createTextNode(value.slice(lastIndex)));
    }

    textNode.parentNode?.replaceChild(frag, textNode);
  }

  return wrappedCount;
}

/**
 * Unwraps temporary atomic raw-math spans back into clean text nodes.
 */
export function unprotectRawMathInElement(root: Element): void {
  const doc = root.ownerDocument;
  if (!doc) return;

  root.querySelectorAll('span[data-vhe-math-raw]').forEach((span) => {
    const text = doc.createTextNode(span.textContent || '');
    span.parentNode?.replaceChild(text, span);
  });

  root
    .querySelectorAll('mjx-container[contenteditable], .MathJax[contenteditable]')
    .forEach((el) => {
      el.removeAttribute('contenteditable');
    });

  root.normalize();
}
