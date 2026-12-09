import { renderLatexToMathJax, stripMathDelimiters } from './mathJaxRenderer';

export type ValidationRuleCategory =
  | 'empty'
  | 'placeholder'
  | 'brackets'
  | 'environments'
  | 'commands'
  | 'fractions'
  | 'matrices'
  | 'mathjax';

export interface LatexValidationIssue {
  category: ValidationRuleCategory;
  message: string;
  start: number;
  end: number;
  token?: string;
}

export interface LatexValidationReport {
  isValid: boolean;
  bracketsBalanced: boolean;
  environmentsClosed: boolean;
  commandsValid: boolean;
  fractionsValid: boolean;
  matricesValid: boolean;
  placeholdersFilled: boolean;
  mathJaxCompiled: boolean;
  issues: LatexValidationIssue[];
}

const KNOWN_LATEX_COMMANDS = new Set([
  // Fractions, roots, binomials
  'frac', 'dfrac', 'tfrac', 'cfrac', 'sqrt', 'binom', 'dbinom', 'tbinom', 'choose',
  // Extensible arrows & arrows
  'xrightarrow', 'xleftarrow', 'xleftrightarrow', 'xRightarrow', 'xLeftarrow',
  'xLeftrightarrow', 'rightarrow', 'leftarrow', 'leftrightarrow', 'Rightarrow', 'Longrightarrow',
  'Leftarrow', 'Longleftarrow', 'Leftrightarrow', 'Longleftrightarrow', 'to', 'gets', 'mapsto', 'longmapsto', 'implies',
  'iff', 'uparrow', 'downarrow', 'updownarrow', 'Uparrow', 'Downarrow', 'nearrow',
  'searrow', 'swarrow', 'nwarrow', 'hookrightarrow', 'hookleftarrow',
  // Big operators & calculus
  'sum', 'prod', 'coprod', 'int', 'iint', 'iiint', 'oint', 'bigcup', 'bigcap',
  'bigoplus', 'bigotimes', 'lim', 'limsup', 'liminf', 'sup', 'inf', 'max', 'min',
  'argmax', 'argmin', 'det', 'dim', 'gcd', 'hom', 'ker', 'lg', 'ln', 'log', 'exp',
  'Pr', 'deg', 'arg', 'partial', 'nabla', 'infty', 'prime', 'ell', 'hbar', 'imath', 'jmath',
  // Trig & hyperbolic
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch',
  // Greek lowercase & uppercase
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta',
  'theta', 'vartheta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'varpi',
  'rho', 'varrho', 'sigma', 'varsigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi',
  'psi', 'omega',
  'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega',
  // Relations & operators
  'cdot', 'cdots', 'ldots', 'vdots', 'ddots', 'times', 'div', 'pm', 'mp', 'ast',
  'star', 'circ', 'bullet', 'oplus', 'ominus', 'otimes', 'oslash', 'odot',
  'leq', 'le', 'geq', 'ge', 'neq', 'ne', 'approx', 'equiv', 'sim', 'simeq', 'cong',
  'propto', 'll', 'gg', 'prec', 'succ', 'preceq', 'succeq', 'parallel', 'perp', 'mid',
  'nmid', 'divides',
  // Set & logic
  'in', 'notin', 'ni', 'subset', 'subseteq', 'supset', 'supseteq', 'nsubseteq',
  'subsetneq', 'supsetneq', 'cup', 'cap', 'setminus', 'emptyset', 'varnothing',
  'forall', 'exists', 'nexists', 'neg', 'lnot', 'land', 'lor', 'wedge', 'vee',
  'top', 'bot', 'models', 'vdash', 'therefore', 'because', 'aleph', 'Re', 'Im', 'wp',
  // Delimiters & sizing
  'left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr',
  'langle', 'rangle', 'lceil', 'rceil', 'lfloor', 'rfloor', 'lvert', 'rvert', 'lVert', 'rVert',
  'middle', 'vert', 'Vert',
  // Accents, bars, decorations, stacks
  'hat', 'widehat', 'check', 'acute', 'grave', 'bar', 'overline', 'underline',
  'vec', 'tilde', 'widetilde', 'dot', 'ddot', 'dddot', 'overbrace', 'underbrace',
  'overset', 'underset', 'stackrel', 'boxed', 'cancel', 'bcancel', 'xcancel', 'sout',
  'not', 'phantom', 'hphantom', 'vphantom',
  // Fonts & text
  'text', 'textbf', 'textit', 'textrm', 'texttt', 'textsf', 'mathrm', 'mathbf',
  'mathit', 'mathsf', 'mathtt', 'mathcal', 'mathbb', 'mathfrak', 'boldsymbol', 'bm',
  'operatorname', 'mbox', 'color', 'textcolor', 'colorbox',
  // Environments & formatting
  'begin', 'end', 'quad', 'qquad', 'hspace', 'vspace', 'hfill', 'newline',
  'displaystyle', 'textstyle', 'scriptstyle', 'scriptscriptstyle', 'limits', 'nolimits',
  'hline', 'cline', 'multicolumn', 'tag', 'label', 'ref', 'eqref', 'pmod', 'bmod', 'mod',
  'angle', 'degree', 'triangle', 'square', 'diamond', 'star', 'dagger', 'ddagger',
  'dots', 'dotsb', 'dotsc', 'dotsi', 'dotsm', 'dotso', 'colon', 'setminus', 'smallsetminus',
  'cases', 'matrix', 'pmatrix', 'bmatrix', 'vmatrix', 'Vmatrix', 'Bmatrix',
]);

const KNOWN_ENVIRONMENTS = new Set([
  'matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'smallmatrix',
  'cases', 'dcases', 'rcases', 'aligned', 'align', 'align*', 'gathered', 'gather',
  'gather*', 'split', 'equation', 'equation*', 'multline', 'multline*', 'array',
  'eqnarray', 'eqnarray*', 'subarray',
]);

function isEscaped(src: string, index: number): boolean {
  let backslashes = 0;
  let i = index - 1;
  while (i >= 0 && src[i] === '\\') {
    backslashes++;
    i--;
  }
  return backslashes % 2 === 1;
}

export function validateLatexStructure(rawLatex: string): Omit<
  LatexValidationReport,
  'mathJaxCompiled'
> {
  const latex = stripMathDelimiters(rawLatex);
  const issues: LatexValidationIssue[] = [];

  if (!latex) {
    issues.push({
      category: 'empty',
      message: 'Equation cannot be empty.',
      start: 0,
      end: 0,
    });
    return {
      isValid: false,
      bracketsBalanced: false,
      environmentsClosed: false,
      commandsValid: false,
      fractionsValid: false,
      matricesValid: false,
      placeholdersFilled: false,
      issues,
    };
  }

  // 0. Check unfilled □ template placeholders
  let placeholdersFilled = true;
  const placeholderIdx = latex.indexOf('□');
  if (placeholderIdx !== -1) {
    placeholdersFilled = false;
    issues.push({
      category: 'placeholder',
      message: 'Replace all □ placeholders with values.',
      start: placeholderIdx,
      end: placeholderIdx + 1,
      token: '□',
    });
  }

  // 1. Brackets & \left...\right balance
  let bracketsBalanced = true;
  const braceStack: Array<{ ch: string; idx: number }> = [];
  const parenBracketStack: Array<{ ch: string; idx: number; isLeftRight: boolean }> = [];
  let leftCount = 0;

  for (let i = 0; i < latex.length; i++) {
    const ch = latex[i];

    // Skip command names
    if (ch === '\\') {
      if (latex.slice(i, i + 5) === '\\left' && !/[A-Za-z]/.test(latex[i + 5] || '')) {
        leftCount++;
        const afterLeft = latex.slice(i + 5).match(/^\s*([(\[{|.])/);
        if (afterLeft) {
          const delim = afterLeft[1];
          const delimIdx = i + 5 + afterLeft[0].length - 1;
          if (delim === '(' || delim === '[' || delim === '{') {
            parenBracketStack.push({ ch: delim, idx: delimIdx, isLeftRight: true });
          }
          i = delimIdx;
          continue;
        }
      } else if (latex.slice(i, i + 6) === '\\right' && !/[A-Za-z]/.test(latex[i + 6] || '')) {
        if (leftCount === 0) {
          bracketsBalanced = false;
          issues.push({
            category: 'brackets',
            message: 'Unmatched \\right delimiter without a preceding \\left.',
            start: i,
            end: i + 6,
            token: '\\right',
          });
        } else {
          leftCount--;
        }
        const afterRight = latex.slice(i + 6).match(/^\s*([)\]}|.])/);
        if (afterRight) {
          const delim = afterRight[1];
          const delimIdx = i + 6 + afterRight[0].length - 1;
          if (delim === ')' || delim === ']' || delim === '}') {
            const top = parenBracketStack[parenBracketStack.length - 1];
            if (top && top.isLeftRight) {
              parenBracketStack.pop();
            }
          }
          i = delimIdx;
          continue;
        }
      }
      // Skip next char if it's an escaped single-char delimiter like \{ \} \( \) \[ \] \\
      if (i + 1 < latex.length && !/[A-Za-z]/.test(latex[i + 1])) {
        i++;
      }
      continue;
    }

    if (ch === '{') {
      braceStack.push({ ch, idx: i });
    } else if (ch === '}') {
      if (braceStack.length === 0) {
        bracketsBalanced = false;
        issues.push({
          category: 'brackets',
          message: 'Unexpected closing brace "}" without matching "{".',
          start: i,
          end: i + 1,
          token: '}',
        });
      } else {
        braceStack.pop();
      }
    } else if (ch === '(' || ch === '[') {
      parenBracketStack.push({ ch, idx: i, isLeftRight: false });
    } else if (ch === ')' || ch === ']') {
      const expected = ch === ')' ? '(' : '[';
      const lastNonLeftRightIdx = [...parenBracketStack]
        .reverse()
        .findIndex((item) => !item.isLeftRight);
      if (lastNonLeftRightIdx === -1) {
        // Allow interval notation like (a, b] ONLY if inside \left...\right? Otherwise flag unbalanced
        bracketsBalanced = false;
        issues.push({
          category: 'brackets',
          message: `Unmatched closing "${ch}".`,
          start: i,
          end: i + 1,
          token: ch,
        });
      } else {
        const realIdx = parenBracketStack.length - 1 - lastNonLeftRightIdx;
        const opener = parenBracketStack[realIdx];
        if (opener.ch !== expected) {
          bracketsBalanced = false;
          issues.push({
            category: 'brackets',
            message: `Mismatched bracket "${opener.ch}" closed by "${ch}".`,
            start: i,
            end: i + 1,
            token: ch,
          });
        } else {
          parenBracketStack.splice(realIdx, 1);
        }
      }
    }
  }

  for (const unclosed of braceStack) {
    bracketsBalanced = false;
    issues.push({
      category: 'brackets',
      message: 'Unclosed opening brace "{".',
      start: unclosed.idx,
      end: unclosed.idx + 1,
      token: '{',
    });
  }

  for (const unclosed of parenBracketStack) {
    bracketsBalanced = false;
    issues.push({
      category: 'brackets',
      message: `Unclosed "${unclosed.ch}".`,
      start: unclosed.idx,
      end: unclosed.idx + 1,
      token: unclosed.ch,
    });
  }

  if (leftCount > 0) {
    bracketsBalanced = false;
    issues.push({
      category: 'brackets',
      message: 'Unclosed \\left delimiter missing matching \\right.',
      start: latex.lastIndexOf('\\left'),
      end: latex.lastIndexOf('\\left') + 5,
      token: '\\left',
    });
  }

  // 2. Environments closed (\begin{env} ... \end{env})
  let environmentsClosed = true;
  const envStack: Array<{ name: string; idx: number }> = [];
  const envRe = /\\(begin|end)\s*\{([^}]+)\}/g;
  let envMatch: RegExpExecArray | null;
  while ((envMatch = envRe.exec(latex)) !== null) {
    if (isEscaped(latex, envMatch.index)) continue;
    const kind = envMatch[1];
    const name = envMatch[2].trim();
    if (!KNOWN_ENVIRONMENTS.has(name)) {
      environmentsClosed = false;
      issues.push({
        category: 'environments',
        message: `Unknown LaTeX environment "${name}".`,
        start: envMatch.index,
        end: envMatch.index + envMatch[0].length,
        token: envMatch[0],
      });
    }
    if (kind === 'begin') {
      envStack.push({ name, idx: envMatch.index });
    } else {
      const top = envStack.pop();
      if (!top) {
        environmentsClosed = false;
        issues.push({
          category: 'environments',
          message: `Unexpected \\end{${name}} without matching \\begin{${name}}.`,
          start: envMatch.index,
          end: envMatch.index + envMatch[0].length,
          token: envMatch[0],
        });
      } else if (top.name !== name) {
        environmentsClosed = false;
        issues.push({
          category: 'environments',
          message: `Environment mismatch: \\begin{${top.name}} closed with \\end{${name}}.`,
          start: envMatch.index,
          end: envMatch.index + envMatch[0].length,
          token: envMatch[0],
        });
      }
    }
  }
  for (const openEnv of envStack) {
    environmentsClosed = false;
    issues.push({
      category: 'environments',
      message: `Unclosed environment \\begin{${openEnv.name}}.`,
      start: openEnv.idx,
      end: openEnv.idx + openEnv.name.length + 8,
      token: `\\begin{${openEnv.name}}`,
    });
  }

  // 3. Command validity check
  let commandsValid = true;
  if (/\\$/.test(latex) && !isEscaped(latex, latex.length - 1)) {
    commandsValid = false;
    issues.push({
      category: 'commands',
      message: 'Trailing backslash "\\" at end of expression.',
      start: latex.length - 1,
      end: latex.length,
      token: '\\',
    });
  }

  const cmdRe = /\\([A-Za-z]+)/g;
  let cmdMatch: RegExpExecArray | null;
  while ((cmdMatch = cmdRe.exec(latex)) !== null) {
    if (isEscaped(latex, cmdMatch.index)) continue;
    const cmdName = cmdMatch[1];
    if (!KNOWN_LATEX_COMMANDS.has(cmdName)) {
      commandsValid = false;
      issues.push({
        category: 'commands',
        message: `Unrecognized or misspelled LaTeX command "\\${cmdName}".`,
        start: cmdMatch.index,
        end: cmdMatch.index + cmdMatch[0].length,
        token: `\\${cmdName}`,
      });
    }
  }

  // Check proper fractions (\frac / \dfrac / \tfrac / \cfrac need 2 non-empty arguments)
  let fractionsValid = true;
  const fracRe = /\\(?:d|t|c)?frac(?![A-Za-z])/g;
  let fracMatch: RegExpExecArray | null;
  while ((fracMatch = fracRe.exec(latex)) !== null) {
    if (isEscaped(latex, fracMatch.index)) continue;
    let cursor = fracMatch.index + fracMatch[0].length;
    let argCount = 0;
    let emptyArg = false;
    while (argCount < 2 && cursor < latex.length) {
      while (cursor < latex.length && /\s/.test(latex[cursor])) cursor++;
      if (cursor >= latex.length) break;
      if (latex[cursor] === '{') {
        const openAt = cursor;
        let depth = 1;
        cursor++;
        while (cursor < latex.length && depth > 0) {
          if (latex[cursor] === '\\') {
            cursor += 2;
            continue;
          }
          if (latex[cursor] === '{') depth++;
          else if (latex[cursor] === '}') depth--;
          cursor++;
        }
        if (depth === 0) {
          const inner = latex.slice(openAt + 1, cursor - 1).trim();
          if (!inner) emptyArg = true;
          argCount++;
        } else {
          break;
        }
      } else if (/[A-Za-z0-9]/.test(latex[cursor])) {
        argCount++;
        cursor++;
      } else {
        break;
      }
    }
    if (argCount < 2 || emptyArg) {
      fractionsValid = false;
      issues.push({
        category: 'fractions',
        message: 'Fraction requires non-empty numerator and denominator arguments.',
        start: fracMatch.index,
        end: fracMatch.index + fracMatch[0].length,
        token: fracMatch[0],
      });
    }
  }

  // Check proper matrices (consistent column count and non-empty cells inside matrix environments)
  let matricesValid = true;
  const matrixBlockRe =
    /\\begin\s*\{(matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix)\}([\s\S]*?)\\end\s*\{\1\}/g;
  let matrixMatch: RegExpExecArray | null;
  while ((matrixMatch = matrixBlockRe.exec(latex)) !== null) {
    const body = matrixMatch[2].trim();
    if (!body) {
      matricesValid = false;
      issues.push({
        category: 'matrices',
        message: `Matrix environment "${matrixMatch[1]}" cannot be empty.`,
        start: matrixMatch.index,
        end: matrixMatch.index + matrixMatch[0].length,
        token: matrixMatch[1],
      });
      continue;
    }
    const rows = body.split(/\\\\/).map((r) => r.trim());
    const colCounts = rows.map((row) => row.split('&').length);
    const firstCount = colCounts[0];
    if (colCounts.some((c) => c !== firstCount)) {
      matricesValid = false;
      issues.push({
        category: 'matrices',
        message: `Matrix rows must have equal columns (${colCounts.join(' vs ')}).`,
        start: matrixMatch.index,
        end: matrixMatch.index + matrixMatch[0].length,
        token: matrixMatch[1],
      });
    }
  }

  const isValid =
    bracketsBalanced &&
    environmentsClosed &&
    commandsValid &&
    fractionsValid &&
    matricesValid &&
    placeholdersFilled &&
    issues.length === 0;

  return {
    isValid,
    bracketsBalanced,
    environmentsClosed,
    commandsValid,
    fractionsValid,
    matricesValid,
    placeholdersFilled,
    issues,
  };
}

export async function validateLatexWithMathJax(
  rawLatex: string,
  options: { display?: boolean } = {},
): Promise<{
  report: LatexValidationReport;
  svgHtml: string;
  styleCss: string;
}> {
  const structure = validateLatexStructure(rawLatex);
  const renderResult = await renderLatexToMathJax(rawLatex, options);

  const issues = [...structure.issues];
  if (!renderResult.ok && renderResult.error) {
    if (!(issues.length > 0 && issues[0].category === 'empty')) {
      issues.push({
        category: 'mathjax',
        message: renderResult.error,
        start: 0,
        end: rawLatex.length,
      });
    }
  }

  const mathJaxCompiled = renderResult.ok;
  const isValid =
    structure.bracketsBalanced &&
    structure.environmentsClosed &&
    structure.commandsValid &&
    structure.fractionsValid &&
    structure.matricesValid &&
    structure.placeholdersFilled &&
    mathJaxCompiled &&
    issues.length === 0;

  return {
    report: {
      isValid,
      bracketsBalanced: structure.bracketsBalanced,
      environmentsClosed: structure.environmentsClosed,
      commandsValid: structure.commandsValid,
      fractionsValid: structure.fractionsValid,
      matricesValid: structure.matricesValid,
      placeholdersFilled: structure.placeholdersFilled,
      mathJaxCompiled,
      issues,
    },
    svgHtml: renderResult.svgHtml,
    styleCss: renderResult.styleCss,
  };
}
