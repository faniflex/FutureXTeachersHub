import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, PlusCircle, RotateCcw, Sigma, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  validateLatexStructure,
  validateLatexWithMathJax,
  type LatexValidationReport,
} from '@/services/latexValidator';
import { formatInlineMathJax } from '@/services/mathJaxRenderer';
import { useEditorStore } from '@/store/editorStore';
import type { MathPlacementMode } from '@/types/editor';
import { cn } from '@/utils/cn';
import { InsertEquationDialog } from './InsertEquationDialog';
import { LatexEditor } from './LatexEditor';
import { MathPreview } from './MathPreview';
import {
  findNextPlaceholderRange,
  insertMathTemplate,
} from './MathTemplateInserter';
import { MathToolbar } from './MathToolbar';
import { MathValidator } from './MathValidator';

interface EquationBuilderTabProps {
  debounceMs?: number;
  showCloseButton?: boolean;
  onClose?: () => void;
}

const EMPTY_REPORT: LatexValidationReport = {
  isValid: false,
  bracketsBalanced: false,
  environmentsClosed: false,
  commandsValid: false,
  fractionsValid: false,
  matricesValid: false,
  placeholdersFilled: false,
  mathJaxCompiled: false,
  issues: [],
};

export const EquationBuilderTab: React.FC<EquationBuilderTabProps> = ({
  debounceMs = 90,
  showCloseButton = false,
  onClose,
}) => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const pendingMathEdit = useEditorStore((s) => s.pendingMathEdit);
  const clearPendingMathEdit = useEditorStore((s) => s.clearPendingMathEdit);
  const insertMathEquation = useEditorStore((s) => s.insertMathEquation);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [latex, setLatex] = useState('');
  const [displayMode, setDisplayMode] = useState<'inline' | 'display'>('inline');
  const [isValidating, setIsValidating] = useState(false);
  const [validationReport, setValidationReport] =
    useState<LatexValidationReport>(EMPTY_REPORT);
  const [previewSvgHtml, setPreviewSvgHtml] = useState('');
  const [previewStyleCss, setPreviewStyleCss] = useState('');
  const [compileError, setCompileError] = useState<string | null>(null);
  const [insertDialogOpen, setInsertDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync when teacher edits an existing saved equation
  useEffect(() => {
    if (!pendingMathEdit) return;
    setLatex(pendingMathEdit.latex);
    setDisplayMode(pendingMathEdit.displayMode);
  }, [pendingMathEdit]);

  // Immediate + debounced live MathJax validation & preview
  useEffect(() => {
    const trimmed = latex.trim();
    if (!trimmed) {
      setIsValidating(false);
      setValidationReport(EMPTY_REPORT);
      setPreviewSvgHtml('');
      setCompileError(null);
      return;
    }

    const structural = validateLatexStructure(trimmed);
    setIsValidating(true);

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void validateLatexWithMathJax(trimmed, {
        display: displayMode === 'display',
      })
        .then(({ report, svgHtml, styleCss }) => {
          if (cancelled) return;
          setValidationReport(report);
          setPreviewSvgHtml(svgHtml);
          setPreviewStyleCss(styleCss);
          // Show preview SVG cleanly even when only unfilled □ placeholders remain,
          // while displaying compilation errors for true syntax errors.
          const onlyPlaceholderIssue =
            report.issues.length > 0 &&
            report.issues.every((i) => i.category === 'placeholder');
          setCompileError(
            report.isValid || (onlyPlaceholderIssue && report.mathJaxCompiled)
              ? null
              : report.issues[0]?.message || 'Invalid MathJax syntax.',
          );
          setIsValidating(false);
        })
        .catch((err) => {
          if (cancelled) return;
          const msg =
            err instanceof Error ? err.message : 'MathJax compilation failed.';
          setValidationReport({
            ...structural,
            mathJaxCompiled: false,
            isValid: false,
            issues: [
              ...structural.issues,
              { category: 'mathjax', message: msg, start: 0, end: trimmed.length },
            ],
          });
          setPreviewSvgHtml('');
          setCompileError(msg);
          setIsValidating(false);
        });
    }, debounceMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [latex, displayMode, debounceMs]);

  const applySelectionToInput = (start: number, end: number) => {
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      try {
        el.focus();
        el.setSelectionRange(start, end);
      } catch {
        // ignore focus/selection errors in restricted environments
      }
    });
  };

  const handleInsertTemplate = (template: string) => {
    const el = textareaRef.current;
    const selStart = el?.selectionStart ?? latex.length;
    const selEnd = el?.selectionEnd ?? latex.length;

    const result = insertMathTemplate(latex, selStart, selEnd, template);
    setLatex(result.nextLatex);
    applySelectionToInput(result.selectionStart, result.selectionEnd);
  };

  const handleJumpNextPlaceholder = () => {
    const el = textareaRef.current;
    const from = el?.selectionEnd ?? 0;
    const range = findNextPlaceholderRange(latex, from);
    if (range) {
      applySelectionToInput(range.start, range.end);
    }
  };

  const hasSelection = Boolean(
    (selectedElement?.kind === 'text' && selectedElement.hasTextSelection) ||
      selectedElement?.kind === 'math' ||
      selectedElement?.kind === 'image',
  );
  const isUpdatingExistingMath = Boolean(pendingMathEdit?.mathId);

  const canInsert =
    Boolean(parsedDoc) &&
    Boolean(latex.trim()) &&
    !isValidating &&
    validationReport.isValid &&
    Boolean(previewSvgHtml);

  const handleConfirmInsert = (placement: MathPlacementMode) => {
    if (!canInsert) return;
    insertMathEquation({
      placement,
      latex: latex.trim(),
      svgHtml: previewSvgHtml,
      displayMode,
    });
    toast.success(
      isUpdatingExistingMath
        ? 'Equation updated in note.'
        : 'Equation inserted into note.',
    );
    onClose?.();
  };

  const formattedMathJax = latex.trim()
    ? displayMode === 'display'
      ? `\\[${latex.trim()}\\]`
      : formatInlineMathJax(latex)
    : '';

  const handleCopy = async () => {
    if (!formattedMathJax) return;
    try {
      await navigator.clipboard.writeText(formattedMathJax);
      setCopied(true);
      toast.success('MathJax formula copied.');
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0066FF] to-[#38BDF8] text-white shadow-sm">
            <Sigma className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
              Math Equation Builder
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Click symbols to build equations visually with live MathJax validation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isUpdatingExistingMath && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => clearPendingMathEdit()}
            >
              <RotateCcw className="h-3 w-3" />
              New Equation
            </Button>
          )}

          <div
            role="group"
            aria-label="Equation display mode"
            className="inline-flex rounded-lg border bg-muted/50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setDisplayMode('inline')}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                displayMode === 'inline'
                  ? 'bg-[#0066FF] text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Inline \( ... \)
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('display')}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                displayMode === 'display'
                  ? 'bg-[#0066FF] text-white'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Display Block
            </button>
          </div>

          {showCloseButton && onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close Equation Builder"
              onClick={onClose}
              className="h-8 w-8 rounded-lg"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Two-pane layout: LEFT = Equation Builder, RIGHT = Live MathJax Preview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANE: Equation Builder */}
        <div className="space-y-3 lg:col-span-7">
          <MathToolbar onInsertTemplate={handleInsertTemplate} />

          <LatexEditor
            value={latex}
            hasError={!validationReport.isValid && Boolean(latex.trim())}
            textareaRef={textareaRef}
            onChange={setLatex}
            onJumpNextPlaceholder={handleJumpNextPlaceholder}
            onClear={() => setLatex('')}
          />
        </div>

        {/* RIGHT PANE: Live MathJax Preview + Validation + Insert */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <MathPreview
            latex={latex}
            svgHtml={previewSvgHtml}
            styleCss={previewStyleCss}
            compileError={compileError}
            isCompiling={isValidating}
            displayMode={displayMode}
          />

          <MathValidator
            latex={latex}
            report={validationReport}
            isValidating={isValidating}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {formattedMathJax ? (
              <code
                title="MathJax LaTeX format"
                className="max-w-[230px] truncate rounded-md border bg-muted/50 px-2 py-1 font-mono text-[11px] text-foreground"
              >
                {formattedMathJax}
              </code>
            ) : !parsedDoc ? (
              <span className="text-[11px] text-muted-foreground">
                Open a lesson in Note Editor to insert.
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                Formatted as \( ... \) inline MathJax.
              </span>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canInsert && !formattedMathJax}
                onClick={() => void handleCopy()}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copy
              </Button>
              <Button
                type="button"
                disabled={!canInsert}
                onClick={() => setInsertDialogOpen(true)}
              >
                <PlusCircle className="h-4 w-4" />
                {isUpdatingExistingMath ? 'Update Equation' : 'Insert Equation'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <InsertEquationDialog
        open={insertDialogOpen}
        onOpenChange={setInsertDialogOpen}
        hasSelection={hasSelection}
        isUpdatingExistingMath={isUpdatingExistingMath}
        onConfirm={handleConfirmInsert}
      />
    </div>
  );
};
