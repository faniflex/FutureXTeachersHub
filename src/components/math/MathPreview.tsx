import React from 'react';
import { AlertTriangle, Eye, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

class MathPreviewErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey: string },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Failed to render MathJax preview.',
    };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-xs text-rose-700 dark:text-rose-300"
        >
          <AlertTriangle className="h-5 w-5" />
          <span className="font-semibold">MathJax preview crashed</span>
          <span>{this.state.errorMessage}</span>
        </div>
      );
    }
    return this.props.children;
  }
}

interface MathPreviewProps {
  latex: string;
  svgHtml: string;
  styleCss: string;
  compileError: string | null;
  isCompiling: boolean;
  displayMode: 'inline' | 'display';
}

const MathPreviewInner: React.FC<MathPreviewProps> = ({
  latex,
  svgHtml,
  styleCss,
  compileError,
  isCompiling,
  displayMode,
}) => {
  const hasLatex = latex.trim().length > 0;

  return (
    <div className="flex flex-col rounded-2xl border bg-card/80 p-3.5 shadow-sm sm:p-4 lg:h-full">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#0066FF] dark:text-[#38BDF8]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Live MathJax Preview
          </h3>
        </div>
        <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {displayMode === 'display' ? 'Display Block' : 'Inline \\( ... \\)'}
        </span>
      </div>

      <div
        className={cn(
          'relative flex min-h-[112px] items-center justify-center overflow-x-auto overflow-y-hidden rounded-xl border p-4 transition-colors sm:min-h-[140px] lg:flex-1',
          compileError && hasLatex
            ? 'border-rose-400/60 bg-rose-50/60 dark:border-rose-500/40 dark:bg-rose-950/20'
            : 'border-border/80 bg-white text-slate-900',
        )}
      >
        {styleCss && <style>{styleCss}</style>}

        {isCompiling && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Rendering…
          </div>
        )}

        {!hasLatex ? (
          <p className="text-center text-xs text-slate-500">
            Rendered MathJax equation will appear here immediately.
          </p>
        ) : compileError ? (
          <div
            role="alert"
            className="flex max-w-md flex-col items-center gap-1.5 text-center text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p className="font-semibold">Syntax / MathJax Error</p>
            <p className="font-mono text-[11px]">{compileError}</p>
          </div>
        ) : svgHtml ? (
          <div
            data-testid="mathjax-preview-output"
            className={cn(
              'max-w-full overflow-x-auto text-slate-900 [&>mjx-container]:max-w-full [&>mjx-container>svg]:max-w-full',
              displayMode === 'display' ? 'text-xl' : 'text-lg',
            )}
            dangerouslySetInnerHTML={{ __html: svgHtml }}
          />
        ) : null}
      </div>
    </div>
  );
};

export const MathPreview: React.FC<MathPreviewProps> = (props) => (
  <MathPreviewErrorBoundary resetKey={`${props.latex}:${props.svgHtml}`}>
    <MathPreviewInner {...props} />
  </MathPreviewErrorBoundary>
);
