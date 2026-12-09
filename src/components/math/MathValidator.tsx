import React from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import type { LatexValidationReport } from '@/services/latexValidator';
import { cn } from '@/utils/cn';

interface MathValidatorProps {
  latex: string;
  report: LatexValidationReport;
  isValidating: boolean;
}

export const MathValidator: React.FC<MathValidatorProps> = ({
  latex,
  report,
  isValidating,
}) => {
  if (!latex.trim()) {
    return (
      <div className="rounded-xl border bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
        Select symbols or templates on the left to build an equation.
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'rounded-xl border px-3.5 py-2.5 text-xs transition-colors',
        isValidating
          ? 'border-border bg-muted/30 text-foreground'
          : report.isValid
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
            : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold">
          {isValidating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#0066FF]" />
              <span>Validating equation…</span>
            </>
          ) : report.isValid ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>✅ Equation Ready</span>
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <span>❌ Invalid Equation</span>
            </>
          )}
        </div>
      </div>

      {!isValidating && !report.isValid && report.issues.length > 0 && (
        <ul className="mt-1.5 space-y-0.5 text-[11px]">
          {report.issues.slice(0, 3).map((issue, idx) => (
            <li key={`${issue.category}-${idx}`}>• {issue.message}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
