import React, { useMemo, useState } from 'react';
import { Calculator, Check, Copy, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  convertExpressionToLatex,
  formatMathJaxDelimiter,
} from '@/services/mathExpressionConverter';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/utils/cn';

const QUICK_EXAMPLES = [
  'x^2 + 3x - 5 = 0',
  '(a + b)/(c + d)',
  'sqrt(x^2 + y^2)',
  'int_0^1 x^2 dx = 1/3',
  'sum_(i=1)^n i = n(n+1)/2',
  'alpha + beta >= pi',
];

export const MathConverterView: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const insertHtmlBlock = useEditorStore((s) => s.insertHtmlBlock);

  const [expression, setExpression] = useState('(-b +- sqrt(b^2 - 4ac)) / (2a)');
  const [displayMode, setDisplayMode] = useState<'inline' | 'display'>('display');
  const [copied, setCopied] = useState(false);

  const latex = useMemo(() => convertExpressionToLatex(expression), [expression]);
  const mathJaxOutput = useMemo(
    () => formatMathJaxDelimiter(latex, displayMode),
    [latex, displayMode],
  );

  const handleCopy = async () => {
    if (!mathJaxOutput) return;
    try {
      await navigator.clipboard.writeText(mathJaxOutput);
      setCopied(true);
      toast.success('MathJax expression copied.');
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  const handleInsert = () => {
    if (!parsedDoc || !mathJaxOutput) {
      toast.error('Open a lesson in Note Editor first.');
      return;
    }
    const targetBlockId =
      selectedElement?.kind === 'text' ? selectedElement.blockId : null;
    insertHtmlBlock(`<p>${mathJaxOutput}</p>`, {
      targetBlockId,
      fromToolbar: true,
    });
    toast.success('MathJax equation inserted.');
  };

  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0066FF] to-[#38BDF8] text-white shadow-fx-glow">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              MathJax Converter
            </h2>
            <p className="text-xs text-muted-foreground">
              Convert plain math expressions into MathJax LaTeX.
            </p>
          </div>
        </div>

        <section className="fx-card space-y-4 p-5 sm:p-6">
          <div className="space-y-1.5">
            <label
              htmlFor="fx-math-expr-input"
              className="text-xs font-semibold text-foreground"
            >
              Math Expression
            </label>
            <textarea
              id="fx-math-expr-input"
              rows={3}
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              placeholder="e.g. (a+b)/c + sqrt(x^2 + 1) >= 0"
              className="w-full rounded-xl border bg-muted/40 p-3 font-mono text-sm text-foreground focus:border-[#0066FF] focus:bg-card focus:outline-none focus:ring-2 focus:ring-[#0066FF]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExpression(ex)}
                className="rounded-lg border bg-muted/40 px-2.5 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-[#0066FF]/40 hover:text-foreground"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDisplayMode('inline')}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                displayMode === 'inline'
                  ? 'bg-[#0066FF] text-white'
                  : 'border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              Inline \(...\)
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('display')}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                displayMode === 'display'
                  ? 'bg-[#0066FF] text-white'
                  : 'border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              Display $$...$$
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-foreground">
              MathJax Output
            </div>
            <pre className="overflow-x-auto rounded-xl border bg-[#081426] p-3.5 font-mono text-sm text-[#38BDF8]">
              {mathJaxOutput || '—'}
            </pre>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={!mathJaxOutput}
              onClick={() => void handleCopy()}
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy MathJax
            </Button>
            <Button
              type="button"
              disabled={!parsedDoc || !mathJaxOutput}
              onClick={handleInsert}
            >
              <PlusCircle className="h-4 w-4" />
              Insert into Note
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
};
