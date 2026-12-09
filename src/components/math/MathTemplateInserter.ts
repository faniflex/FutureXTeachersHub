export type MathCategoryId =
  | 'basic'
  | 'fractions'
  | 'powers'
  | 'brackets'
  | 'greek'
  | 'calculus'
  | 'arrows'
  | 'matrices';

export interface MathTemplateItem {
  id: string;
  label: string;
  title: string;
  template: string;
  /** Optional subtle hint shown under/next to visual label */
  badge?: string;
}

export interface MathCategory {
  id: MathCategoryId;
  label: string;
  items: MathTemplateItem[];
}

export const PLACEHOLDER_CHAR = '□';

export const MATH_TOOL_CATEGORIES: MathCategory[] = [
  {
    id: 'basic',
    label: 'Basic Operators',
    items: [
      { id: 'op-plus', label: '+', title: 'Plus', template: '+' },
      { id: 'op-minus', label: '−', title: 'Minus', template: '-' },
      { id: 'op-times', label: '×', title: 'Multiply', template: '\\times ' },
      { id: 'op-div', label: '÷', title: 'Divide', template: '\\div ' },
      { id: 'op-eq', label: '=', title: 'Equals', template: '=' },
      { id: 'op-neq', label: '≠', title: 'Not equal', template: '\\neq ' },
      { id: 'op-lt', label: '<', title: 'Less than', template: '<' },
      { id: 'op-gt', label: '>', title: 'Greater than', template: '>' },
      { id: 'op-le', label: '≤', title: 'Less than or equal', template: '\\le ' },
      { id: 'op-ge', label: '≥', title: 'Greater than or equal', template: '\\ge ' },
    ],
  },
  {
    id: 'fractions',
    label: 'Fractions',
    items: [
      {
        id: 'frac-standard',
        label: 'a / b',
        title: 'Fraction template',
        template: '\\frac{□}{□}',
      },
      {
        id: 'frac-mixed',
        label: 'c a/b',
        title: 'Mixed fraction template',
        template: '□\\frac{□}{□}',
      },
    ],
  },
  {
    id: 'powers',
    label: 'Powers & Roots',
    items: [
      {
        id: 'pow-sup',
        label: 'xⁿ',
        title: 'Superscript / Power',
        template: '^{□}',
      },
      {
        id: 'pow-sub',
        label: 'xₙ',
        title: 'Subscript',
        template: '_{□}',
      },
      {
        id: 'root-sqrt',
        label: '√x',
        title: 'Square root',
        template: '\\sqrt{□}',
      },
      {
        id: 'root-nth',
        label: 'ⁿ√x',
        title: 'n-th root',
        template: '\\sqrt[□]{□}',
      },
    ],
  },
  {
    id: 'brackets',
    label: 'Brackets',
    items: [
      {
        id: 'brk-paren',
        label: '( )',
        title: 'Parentheses',
        template: '(□)',
      },
      {
        id: 'brk-square',
        label: '[ ]',
        title: 'Square brackets',
        template: '[□]',
      },
      {
        id: 'brk-curly',
        label: '{ }',
        title: 'Curly braces',
        template: '\\{□\\}',
      },
      {
        id: 'brk-abs',
        label: '| |',
        title: 'Absolute value bars',
        template: '|□|',
      },
    ],
  },
  {
    id: 'greek',
    label: 'Greek Letters',
    items: [
      { id: 'gr-alpha', label: 'α', title: 'Alpha', template: '\\alpha ' },
      { id: 'gr-beta', label: 'β', title: 'Beta', template: '\\beta ' },
      { id: 'gr-gamma', label: 'γ', title: 'Gamma', template: '\\gamma ' },
      { id: 'gr-delta', label: 'δ', title: 'Delta', template: '\\delta ' },
      { id: 'gr-theta', label: 'θ', title: 'Theta', template: '\\theta ' },
      { id: 'gr-lambda', label: 'λ', title: 'Lambda', template: '\\lambda ' },
      { id: 'gr-mu', label: 'μ', title: 'Mu', template: '\\mu ' },
      { id: 'gr-pi', label: 'π', title: 'Pi', template: '\\pi ' },
      { id: 'gr-sigma', label: 'σ', title: 'Sigma', template: '\\sigma ' },
      { id: 'gr-omega', label: 'ω', title: 'Omega', template: '\\omega ' },
    ],
  },
  {
    id: 'calculus',
    label: 'Calculus',
    items: [
      {
        id: 'calc-int',
        label: '∫',
        title: 'Definite / indefinite integral',
        template: '\\int_{□}^{□} ',
      },
      {
        id: 'calc-sum',
        label: '∑',
        title: 'Summation',
        template: '\\sum_{□}^{□} ',
      },
      {
        id: 'calc-prod',
        label: '∏',
        title: 'Product',
        template: '\\prod_{□}^{□} ',
      },
      {
        id: 'calc-partial',
        label: '∂',
        title: 'Partial derivative',
        template: '\\partial ',
      },
      {
        id: 'calc-nabla',
        label: '∇',
        title: 'Nabla / Gradient',
        template: '\\nabla ',
      },
    ],
  },
  {
    id: 'arrows',
    label: 'Arrows',
    items: [
      { id: 'arr-right', label: '→', title: 'Right arrow', template: '\\rightarrow ' },
      { id: 'arr-left', label: '←', title: 'Left arrow', template: '\\leftarrow ' },
      { id: 'arr-both', label: '↔', title: 'Left-right arrow', template: '\\leftrightarrow ' },
      { id: 'arr-R', label: '⇒', title: 'Implies', template: '\\Rightarrow ' },
      { id: 'arr-Long', label: '⟹', title: 'Long implies', template: '\\Longrightarrow ' },
      {
        id: 'arr-xright',
        label: 'xrightarrow',
        title: 'Labeled right arrow',
        template: '\\xrightarrow{□}',
      },
    ],
  },
  {
    id: 'matrices',
    label: 'Matrices',
    items: [
      {
        id: 'mat-2x2',
        label: '2×2',
        title: '2×2 Matrix',
        template: buildMatrixTemplate(2, 2, 'pmatrix'),
      },
      {
        id: 'mat-3x3',
        label: '3×3',
        title: '3×3 Matrix',
        template: buildMatrixTemplate(3, 3, 'pmatrix'),
      },
    ],
  },
];

export type MatrixBracketStyle = 'pmatrix' | 'bmatrix' | 'vmatrix';

export function buildMatrixTemplate(
  rows: number,
  cols: number,
  env: MatrixBracketStyle = 'pmatrix',
): string {
  const safeRows = Math.min(6, Math.max(1, Math.round(rows)));
  const safeCols = Math.min(6, Math.max(1, Math.round(cols)));
  const rowStrings: string[] = [];
  for (let r = 0; r < safeRows; r++) {
    rowStrings.push(Array(safeCols).fill(PLACEHOLDER_CHAR).join(' & '));
  }
  return `\\begin{${env}} ${rowStrings.join(' \\\\ ')} \\end{${env}}`;
}

export interface TemplateInsertionResult {
  nextLatex: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Inserts a MathJax template at the current cursor/selection and moves the cursor
 * inside the first `□` placeholder automatically. If text was selected and the
 * template contains `□`, wraps the selection inside the first `□` and focuses
 * the next placeholder (or places cursor at the end if none remain).
 */
export function insertMathTemplate(
  currentLatex: string,
  selStart: number,
  selEnd: number,
  template: string,
): TemplateInsertionResult {
  const start = Math.max(0, Math.min(selStart, currentLatex.length));
  const end = Math.max(start, Math.min(selEnd, currentLatex.length));
  const selectedText = currentLatex.slice(start, end);

  let inserted = template;
  let cursorOffsetInInserted: number | null = null;
  let selectLen = 0;

  const firstPlaceholder = template.indexOf(PLACEHOLDER_CHAR);
  if (firstPlaceholder !== -1) {
    if (selectedText.length > 0) {
      inserted =
        template.slice(0, firstPlaceholder) +
        selectedText +
        template.slice(firstPlaceholder + 1);
      const nextSlot = inserted.indexOf(
        PLACEHOLDER_CHAR,
        firstPlaceholder + selectedText.length,
      );
      if (nextSlot !== -1) {
        cursorOffsetInInserted = nextSlot;
        selectLen = 1;
      } else {
        cursorOffsetInInserted = inserted.length;
        selectLen = 0;
      }
    } else {
      cursorOffsetInInserted = firstPlaceholder;
      selectLen = 1;
    }
  } else {
    cursorOffsetInInserted = inserted.length;
    selectLen = 0;
  }

  const nextLatex =
    currentLatex.slice(0, start) + inserted + currentLatex.slice(end);
  const nextSelStart = start + cursorOffsetInInserted;
  return {
    nextLatex,
    selectionStart: nextSelStart,
    selectionEnd: nextSelStart + selectLen,
  };
}

/**
 * Finds the next `□` placeholder starting after `fromIndex` (wrapping around).
 */
export function findNextPlaceholderRange(
  latex: string,
  fromIndex: number,
): { start: number; end: number } | null {
  const after = latex.indexOf(PLACEHOLDER_CHAR, Math.max(0, fromIndex));
  if (after !== -1) {
    return { start: after, end: after + 1 };
  }
  const wrapped = latex.indexOf(PLACEHOLDER_CHAR);
  if (wrapped !== -1) {
    return { start: wrapped, end: wrapped + 1 };
  }
  return null;
}
