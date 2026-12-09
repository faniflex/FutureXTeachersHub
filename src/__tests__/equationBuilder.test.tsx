import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';
import { EquationBuilderTab } from '@/components/math/EquationBuilderTab';
import {
  buildMatrixTemplate,
  findNextPlaceholderRange,
  insertMathTemplate,
  MATH_TOOL_CATEGORIES,
} from '@/components/math/MathTemplateInserter';
import { MediaUploaderProvider } from '@/components/media/MediaUploader';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MathConverterView } from '@/components/views/MathConverterView';
import { buildBridgeScript } from '@/iframe/bridgeScript';
import { buildStandaloneHtmlDocument } from '@/services/htmlExporter';
import { parseHtmlDocument } from '@/services/htmlParser';
import { validateLatexWithMathJax } from '@/services/latexValidator';
import { buildPersistedMathHtml, renderLatexToMathJax } from '@/services/mathJaxRenderer';
import { useEditorStore } from '@/store/editorStore';

describe('Math Equation Builder workflow', () => {
  beforeAll(async () => {
    // Warm lazy MathJax module transform once in Vitest
    await renderLatexToMathJax('x');
  }, 20000);

  beforeEach(() => {
    cleanup();
    useEditorStore.getState().clearDocument();
    useEditorStore.getState().setBridgeSend(null);
    useEditorStore.getState().setFocusIframe(null);
    useEditorStore.getState().setEquationBuilderOpen(false);
    useEditorStore.getState().setActiveSection('editor');
  });

  it('provides all 8 math tool categories and inserts templates with cursor positioned on placeholders', () => {
    expect(MATH_TOOL_CATEGORIES.map((c) => c.label)).toEqual([
      'Basic Operators',
      'Fractions',
      'Powers & Roots',
      'Brackets',
      'Greek Letters',
      'Calculus',
      'Arrows',
      'Matrices',
    ]);

    const frac = insertMathTemplate('', 0, 0, '\\frac{□}{□}');
    expect(frac.nextLatex).toBe('\\frac{□}{□}');
    expect(frac.nextLatex.slice(frac.selectionStart, frac.selectionEnd)).toBe('□');
    expect(frac.selectionStart).toBe(6);

    const sqrt = insertMathTemplate('', 0, 0, '\\sqrt{□}');
    expect(sqrt.nextLatex).toBe('\\sqrt{□}');
    expect(sqrt.nextLatex.slice(sqrt.selectionStart, sqrt.selectionEnd)).toBe('□');

    const arrow = insertMathTemplate('', 0, 0, '\\xrightarrow{□}');
    expect(arrow.nextLatex).toBe('\\xrightarrow{□}');
    expect(arrow.nextLatex.slice(arrow.selectionStart, arrow.selectionEnd)).toBe('□');

    const nextSlot = findNextPlaceholderRange(frac.nextLatex, frac.selectionEnd);
    expect(nextSlot).toEqual({ start: 9, end: 10 });

    const matrix = buildMatrixTemplate(2, 3, 'bmatrix');
    expect(matrix).toBe('\\begin{bmatrix} □ & □ & □ \\\\ □ & □ & □ \\end{bmatrix}');
  });

  it('validates brackets, environments, commands, fractions, matrices, placeholders, and MathJax compilation', async () => {
    const valid = await validateLatexWithMathJax('\\frac{a+b}{c}', {
      display: false,
    });
    expect(valid.report.isValid).toBe(true);
    expect(valid.report.bracketsBalanced).toBe(true);
    expect(valid.report.environmentsClosed).toBe(true);
    expect(valid.report.commandsValid).toBe(true);
    expect(valid.report.fractionsValid).toBe(true);
    expect(valid.report.matricesValid).toBe(true);
    expect(valid.report.placeholdersFilled).toBe(true);
    expect(valid.report.mathJaxCompiled).toBe(true);

    const emptyFrac = await validateLatexWithMathJax('\\frac{}{2}');
    expect(emptyFrac.report.isValid).toBe(false);
    expect(emptyFrac.report.fractionsValid).toBe(false);

    const badMatrix = await validateLatexWithMathJax(
      '\\begin{pmatrix} 1 & 2 \\\\ 3 \\end{pmatrix}',
    );
    expect(badMatrix.report.isValid).toBe(false);
    expect(badMatrix.report.matricesValid).toBe(false);

    const unfilledPlaceholder = await validateLatexWithMathJax('\\frac{□}{2}');
    expect(unfilledPlaceholder.report.isValid).toBe(false);
    expect(unfilledPlaceholder.report.placeholdersFilled).toBe(false);

    const unbalanced = await validateLatexWithMathJax('(x + 1');
    expect(unbalanced.report.isValid).toBe(false);
    expect(unbalanced.report.bracketsBalanced).toBe(false);

    const badCmd = await validateLatexWithMathJax('\\invalidcmd{x}');
    expect(badCmd.report.isValid).toBe(false);
    expect(badCmd.report.commandsValid).toBe(false);
    expect(badCmd.report.mathJaxCompiled).toBe(false);
  });

  it('replaces MathConverterView with EquationBuilderTab and opens integrated builder inside Note Editor without leaving the page', async () => {
    render(<MathConverterView />);
    expect(screen.getByText('Math Equation Builder')).toBeInTheDocument();
    expect(screen.getByText('Live MathJax Preview')).toBeInTheDocument();
    expect(screen.queryByText(/Image to Math/i)).not.toBeInTheDocument();
    cleanup();

    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>Lesson</title></head><body><p>Equation here:</p></body></html>',
    );
    await act(async () => {
      useEditorStore.setState({
        rawSourceHtml: '<!DOCTYPE html><html><body><p>Equation here:</p></body></html>',
        parsedDoc,
        activeSection: 'editor',
        mode: 'edit',
      });
    });

    await act(async () => {
      render(
        <TooltipProvider>
          <MediaUploaderProvider>
            <EditorWorkspace />
          </MediaUploaderProvider>
        </TooltipProvider>,
      );
    });

    const eqBtn = screen.getByRole('button', { name: 'Insert Equation' });
    fireEvent.click(eqBtn);

    expect(useEditorStore.getState().activeSection).toBe('editor');
    expect(useEditorStore.getState().isEquationBuilderOpen).toBe(true);
    expect(
      screen.getByRole('region', { name: /Integrated Math Equation Builder/i }),
    ).toBeInTheDocument();
  });

  it('constructs a visual fraction, validates live preview, gates invalid states, and inserts with cursor default', async () => {
    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>Math</title></head><body><p>Result:</p></body></html>',
    );
    const sendMock = vi.fn();
    useEditorStore.setState({
      rawSourceHtml: '<!DOCTYPE html><html><body><p>Result:</p></body></html>',
      parsedDoc,
      mode: 'edit',
      bridgeSend: sendMock,
    });

    render(<EquationBuilderTab debounceMs={15} />);

    // Open Fractions category and click Fraction template
    fireEvent.click(screen.getByRole('tab', { name: /Fractions/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Fraction template' }));

    const input = screen.getByLabelText(/Equation Input/i) as HTMLTextAreaElement;
    expect(input.value).toBe('\\frac{□}{□}');

    // Unfilled placeholder should show Invalid Equation & keep Insert disabled
    const insertBtn = screen.getByRole('button', { name: /Insert Equation/i });
    await waitFor(() => {
      expect(screen.getByText(/❌ Invalid Equation/i)).toBeInTheDocument();
      expect(insertBtn).toBeDisabled();
    });

    // Replace placeholders cleanly
    fireEvent.change(input, { target: { value: '\\frac{a+b}{c}' } });
    await waitFor(() => {
      expect(screen.getByText(/✅ Equation Ready/i)).toBeInTheDocument();
      expect(insertBtn).toBeEnabled();
    });
    expect(screen.getByTestId('mathjax-preview-output').innerHTML).toContain('<mjx-container');

    // Open insertion modal -> defaults to Insert at current cursor
    fireEvent.click(insertBtn);
    const cursorRadio = await screen.findByRole('radio', {
      name: /Insert at current cursor/i,
    });
    expect(cursorRadio).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('radio', { name: /Insert above selected block/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Insert below selected block/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Replace selected content/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirm Insert/i }));

    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'VHE_INSERT_MATH',
        placement: 'cursor',
        latex: '\\frac{a+b}{c}',
        displayMode: 'inline',
      }),
    );
    const sentHtml = sendMock.mock.calls[0][0].html as string;
    expect(sentHtml).toContain('&quot;type&quot;:&quot;math&quot;');
    expect(sentHtml).toContain('&quot;latex&quot;:&quot;\\\\frac{a+b}{c}&quot;');
    expect(sentHtml).toContain('&quot;displayMode&quot;:false');
    expect(sentHtml).toContain('data-math-tex="\\(\\frac{a+b}{c}\\)"');
  });

  it('stores {type, latex, displayMode} metadata in DOM, supports re-editing in workspace, and exports cleanly', async () => {
    const html = buildPersistedMathHtml({
      latex: '\\frac{a+b}{c}',
      svgHtml: '<mjx-container jax="SVG"><svg></svg></mjx-container>',
      displayMode: 'inline',
    });

    document.body.innerHTML = `<p id="p1">Compute ${html}</p>`;

    const posted: Array<Record<string, unknown>> = [];
    const fakePort = {
      postMessage: (msg: Record<string, unknown>) => posted.push(msg),
      start: vi.fn(),
      onmessage: null as ((ev: { data: unknown }) => void) | null,
    };

    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const script = buildBridgeScript('tok-eq', 'edit');
    // eslint-disable-next-line no-new-func
    new Function(script)();

    const handshakeCalls = addListenerSpy.mock.calls.filter((c) => c[0] === 'message');
    const onHandshake = handshakeCalls[handshakeCalls.length - 1]?.[1] as (
      ev: MessageEvent,
    ) => void;
    addListenerSpy.mockRestore();

    onHandshake({
      source: window.parent,
      data: { type: 'VHE_INIT_PORT', token: 'tok-eq' },
      ports: [fakePort],
    } as unknown as MessageEvent);

    const mathEl = document.querySelector('.fx-math-node')!;
    const meta = JSON.parse(mathEl.getAttribute('data-math-meta') || '{}');
    expect(meta).toEqual({
      type: 'math',
      latex: '\\frac{a+b}{c}',
      displayMode: false,
    });

    posted.length = 0;
    mathEl.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    const openMsg = posted.find((m) => m.type === 'VHE_OPEN_MATH_EDIT');
    expect(openMsg).toBeDefined();
    expect(openMsg?.latex).toBe('\\frac{a+b}{c}');
    expect(openMsg?.displayMode).toBe('inline');

    // Reopening equation in store keeps user inside Note Editor workspace
    useEditorStore.getState().openMathEditorForNode({
      mathId: String(openMsg?.mathId),
      latex: '\\frac{a+b}{c}',
      displayMode: 'inline',
    });
    expect(useEditorStore.getState().activeSection).toBe('editor');
    expect(useEditorStore.getState().isEquationBuilderOpen).toBe(true);

    const raw = '<!DOCTYPE html><html><head><title>T</title></head><body><p>Hi</p></body></html>';
    const parsed = parseHtmlDocument(raw);
    const exported = await buildStandaloneHtmlDocument(parsed, document.body.innerHTML, {
      filename: 'eq-out.html',
      embedOfflineMathJax: false,
      rawSourceHtml: raw,
    });
    expect(exported).toContain('data-math-meta=');
    expect(exported).toContain('<mjx-container');
    expect(exported).not.toContain('data-vhe-');
  });
});
