const SYMBOL_MAP: Array<[RegExp, string]> = [
  [/\binfinity\b|\binf\b/gi, '\\infty'],
  [/\balpha\b/gi, '\\alpha'],
  [/\bbeta\b/gi, '\\beta'],
  [/\bgamma\b/gi, '\\gamma'],
  [/\bdelta\b/g, '\\delta'],
  [/\bDelta\b/g, '\\Delta'],
  [/\btheta\b/gi, '\\theta'],
  [/\blambda\b/gi, '\\lambda'],
  [/\bmu\b/gi, '\\mu'],
  [/\bpi\b/gi, '\\pi'],
  [/\bsigma\b/g, '\\sigma'],
  [/\bSigma\b/g, '\\Sigma'],
  [/\bomega\b/g, '\\omega'],
  [/\bOmega\b/g, '\\Omega'],
  [/\bint\b/g, '\\int'],
  [/\bsum\b/g, '\\sum'],
  [/\bprod\b/g, '\\prod'],
  [/\blim\b/g, '\\lim'],
  [/<=/g, '\\le '],
  [/>=/g, '\\ge '],
  [/!=/g, '\\ne '],
  [/\+-/g, '\\pm '],
  [/->/g, '\\to '],
  [/\*/g, ' \\cdot '],
];

/**
 * Converts plain-text math notation (e.g. "x^2 + (a+b)/c = sqrt(x+1)")
 * into clean LaTeX wrapped in MathJax delimiters.
 */
export function convertExpressionToLatex(rawInput: string): string {
  let expr = rawInput.trim();
  if (!expr) return '';

  // Strip surrounding MathJax delimiters if the user pasted already-delimited TeX
  if (
    (expr.startsWith('$$') && expr.endsWith('$$')) ||
    (expr.startsWith('\\[') && expr.endsWith('\\]')) ||
    (expr.startsWith('\\(') && expr.endsWith('\\)'))
  ) {
    expr = expr.slice(2, -2).trim();
  } else if (expr.startsWith('$') && expr.endsWith('$') && expr.length > 2) {
    expr = expr.slice(1, -1).trim();
  }

  // Convert sqrt(...) -> \sqrt{...}
  expr = expr.replace(/\bsqrt\(([^()]+)\)/gi, '\\sqrt{$1}');

  // Convert parenthesized fractions (a)/(b) or token/token -> \frac{...}{...}
  expr = expr.replace(
    /\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g,
    '\\frac{$1}{$2}',
  );
  expr = expr.replace(
    /\(([^()]+)\)\s*\/\s*([A-Za-z0-9]+)/g,
    '\\frac{$1}{$2}',
  );
  expr = expr.replace(
    /([A-Za-z0-9]+)\s*\/\s*\(([^()]+)\)/g,
    '\\frac{$1}{$2}',
  );
  expr = expr.replace(
    /(?<![\\A-Za-z])([A-Za-z0-9]+)\s*\/\s*([A-Za-z0-9]+)(?![A-Za-z])/g,
    '\\frac{$1}{$2}',
  );

  // Convert multi-character superscripts/subscripts like x^(2n) or a_(i+1)
  expr = expr.replace(/\^\(([^()]+)\)/g, '^{$1}');
  expr = expr.replace(/_\(([^()]+)\)/g, '_{$1}');

  // Convert plain math keywords & operators (skip already-escaped TeX commands)
  for (const [pattern, replacement] of SYMBOL_MAP) {
    expr = expr.replace(pattern, (match, offset: number, full: string) => {
      if (offset > 0 && full[offset - 1] === '\\') return match;
      return replacement;
    });
  }

  return expr.replace(/\s{2,}/g, ' ').trim();
}

export function formatMathJaxDelimiter(
  latex: string,
  displayMode: 'inline' | 'display',
): string {
  const clean = latex.trim();
  if (!clean) return '';
  return displayMode === 'display' ? `$$${clean}$$` : `\\(${clean}\\)`;
}
