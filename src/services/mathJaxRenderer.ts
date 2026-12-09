export interface MathJaxRenderResult {
  ok: boolean;
  svgHtml: string;
  styleCss: string;
  error: string | null;
}

export function stripMathDelimiters(raw: string): string {
  let expr = raw.trim();
  if (
    (expr.startsWith('$$') && expr.endsWith('$$') && expr.length > 4) ||
    (expr.startsWith('\\[') && expr.endsWith('\\]') && expr.length > 4) ||
    (expr.startsWith('\\(') && expr.endsWith('\\)') && expr.length > 4)
  ) {
    expr = expr.slice(2, -2).trim();
  } else if (expr.startsWith('$') && expr.endsWith('$') && expr.length > 2) {
    expr = expr.slice(1, -1).trim();
  }
  return expr;
}

interface CompiledRuntime {
  render: (latex: string, display: boolean) => MathJaxRenderResult;
}

interface BrowserMathJaxApi {
  tex?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  options?: Record<string, unknown>;
  startup?: {
    typeset?: boolean;
    promise?: Promise<void>;
  };
  tex2svg?: (latex: string, options?: { display?: boolean }) => HTMLElement;
  svgStylesheet?: () => HTMLElement | null;
}

let runtimePromise: Promise<CompiledRuntime> | null = null;
let cachedRuntime: CompiledRuntime | null = null;

function isRealBrowserEnvironment(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false;
  }
  return true;
}

async function loadBrowserMathJaxRuntime(): Promise<CompiledRuntime> {
  const win = window as unknown as { MathJax?: BrowserMathJaxApi };

  if (!win.MathJax?.tex2svg) {
    win.MathJax = {
      tex: {
        inlineMath: [['\\(', '\\)']],
        displayMath: [['\\[', '\\]']],
      },
      svg: {
        fontCache: 'none',
      },
      options: {
        enableMenu: false,
      },
      startup: {
        typeset: false,
      },
    };

    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-fx-mathjax="true"]',
      );
      if (existing && win.MathJax?.tex2svg) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = '/mathjax/tex-svg.js';
      script.async = true;
      script.setAttribute('data-fx-mathjax', 'true');
      script.onload = () => resolve();
      script.onerror = () =>
        reject(new Error('Failed to load local MathJax renderer (/mathjax/tex-svg.js).'));
      document.head.appendChild(script);
    });
  }

  if (win.MathJax?.startup?.promise) {
    await win.MathJax.startup.promise;
  }

  const mj = win.MathJax;
  if (!mj || typeof mj.tex2svg !== 'function') {
    throw new Error('MathJax tex2svg API did not initialize.');
  }

  const sheetEl = typeof mj.svgStylesheet === 'function' ? mj.svgStylesheet() : null;
  const styleCss = sheetEl?.textContent || '';

  const runtime: CompiledRuntime = {
    render(rawLatex: string, display: boolean): MathJaxRenderResult {
      const clean = stripMathDelimiters(rawLatex);
      if (!clean) {
        return {
          ok: false,
          svgHtml: '',
          styleCss,
          error: 'Enter a LaTeX expression to preview.',
        };
      }

      try {
        const node = mj.tex2svg!(clean, { display });
        const outer = node?.outerHTML || '';
        const merrorEl = node?.querySelector?.('mjx-merror');
        const merrorAttr = merrorEl?.getAttribute('data-mjx-error');

        if (merrorEl || merrorAttr || /<mjx-merror/i.test(outer)) {
          return {
            ok: false,
            svgHtml: outer,
            styleCss,
            error:
              merrorAttr ||
              merrorEl?.textContent?.trim() ||
              'MathJax failed to compile this LaTeX expression.',
          };
        }

        return {
          ok: true,
          svgHtml: outer,
          styleCss,
          error: null,
        };
      } catch (err) {
        return {
          ok: false,
          svgHtml: '',
          styleCss,
          error:
            err instanceof Error
              ? err.message
              : 'MathJax compilation error.',
        };
      }
    },
  };

  cachedRuntime = runtime;
  return runtime;
}

async function loadNodeMathJaxRuntime(): Promise<CompiledRuntime> {
  if (typeof globalThis !== 'undefined') {
    const g = globalThis as Record<string, unknown>;
    if (typeof g.PACKAGE_VERSION === 'undefined') {
      g.PACKAGE_VERSION = '3.2.1';
    }
  }

  const [
    { mathjax },
    { TeX },
    { SVG },
    { liteAdaptor },
    { RegisterHTMLHandler },
    { AllPackages },
  ] = await Promise.all([
    import('mathjax-full/js/mathjax.js'),
    import('mathjax-full/js/input/tex.js'),
    import('mathjax-full/js/output/svg.js'),
    import('mathjax-full/js/adaptors/liteAdaptor.js'),
    import('mathjax-full/js/handlers/html.js'),
    import('mathjax-full/js/input/tex/AllPackages.js'),
  ]);

  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);

  let lastTexError: string | null = null;
  const safePackages = AllPackages.filter((pkg) => pkg !== 'noundefined');

  const tex = new TeX({
    packages: safePackages,
    formatError(jax: InstanceType<typeof TeX>, err: Error & { id?: string }) {
      lastTexError = err?.message || 'Invalid LaTeX syntax';
      return jax.formatError(err as never);
    },
  });

  const svg = new SVG({
    fontCache: 'none',
  });

  const htmlDoc = mathjax.document('', {
    InputJax: tex,
    OutputJax: svg,
  });

  const sheet = svg.styleSheet(htmlDoc);
  const styleCss = sheet ? adaptor.textContent(sheet as never) || '' : '';

  const runtime: CompiledRuntime = {
    render(rawLatex: string, display: boolean): MathJaxRenderResult {
      const clean = stripMathDelimiters(rawLatex);
      if (!clean) {
        return {
          ok: false,
          svgHtml: '',
          styleCss,
          error: 'Enter a LaTeX expression to preview.',
        };
      }

      lastTexError = null;
      try {
        const node = htmlDoc.convert(clean, { display });
        const outer = adaptor.outerHTML(node);

        const merrorMatch = /data-mjx-error="([^"]+)"/i.exec(outer);
        if (lastTexError || merrorMatch || /<mjx-merror/i.test(outer)) {
          const errMsg =
            lastTexError ||
            merrorMatch?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&') ||
            'MathJax failed to compile this LaTeX expression.';
          return {
            ok: false,
            svgHtml: outer,
            styleCss,
            error: errMsg,
          };
        }

        return {
          ok: true,
          svgHtml: outer,
          styleCss,
          error: null,
        };
      } catch (err) {
        return {
          ok: false,
          svgHtml: '',
          styleCss,
          error:
            err instanceof Error
              ? err.message
              : 'MathJax compilation error.',
        };
      }
    },
  };

  cachedRuntime = runtime;
  return runtime;
}

async function loadMathJaxRuntime(): Promise<CompiledRuntime> {
  if (cachedRuntime) return cachedRuntime;
  if (runtimePromise) return runtimePromise;

  runtimePromise = (
    isRealBrowserEnvironment()
      ? loadBrowserMathJaxRuntime()
      : loadNodeMathJaxRuntime()
  ).catch((err) => {
    runtimePromise = null;
    throw err;
  });

  return runtimePromise;
}

export async function renderLatexToMathJax(
  latex: string,
  options: { display?: boolean } = {},
): Promise<MathJaxRenderResult> {
  const display = options.display ?? true;
  const runtime = await loadMathJaxRuntime();
  return runtime.render(latex, display);
}

export interface StoredMathMetadata {
  type: 'math';
  latex: string;
  displayMode: boolean;
}

export function formatInlineMathJax(rawLatex: string): string {
  const clean = stripMathDelimiters(rawLatex);
  return clean ? `\\(${clean}\\)` : '';
}

/**
 * Formats an HTML snippet that stores BOTH the structured LaTeX source metadata
 * ({ type: "math", latex, displayMode }) and rendered MathJax SVG representation.
 */
export function buildPersistedMathHtml(params: {
  latex: string;
  svgHtml: string;
  displayMode: 'inline' | 'display';
}): string {
  const cleanLatex = stripMathDelimiters(params.latex);
  const isDisplay = params.displayMode === 'display';
  const escapedLatex = cleanLatex
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const escapedDelimited = (
    isDisplay ? `\\[${cleanLatex}\\]` : `\\(${cleanLatex}\\)`
  )
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const metaPayload: StoredMathMetadata = {
    type: 'math',
    latex: cleanLatex,
    displayMode: isDisplay,
  };

  const metaJson = JSON.stringify(metaPayload)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (isDisplay) {
    return `<span class="fx-math-node" data-math-type="math" data-math-mode="display" data-math-display="true" data-math-latex="${escapedLatex}" data-math-tex="${escapedDelimited}" data-math-rendered="true" data-math-meta="${metaJson}" contenteditable="false" style="display: block; text-align: center; margin: 14px 0;">${params.svgHtml}</span>`;
  }

  return `<span class="fx-math-node" data-math-type="math" data-math-mode="inline" data-math-display="false" data-math-latex="${escapedLatex}" data-math-tex="${escapedDelimited}" data-math-rendered="true" data-math-meta="${metaJson}" contenteditable="false" style="display: inline-block; vertical-align: middle;">${params.svgHtml}</span>`;
}
