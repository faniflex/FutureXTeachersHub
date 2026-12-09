import React from 'react';
import { ArrowRight, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { PLACEHOLDER_CHAR } from './MathTemplateInserter';

interface LatexEditorProps {
  value: string;
  hasError: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  onChange: (nextValue: string) => void;
  onJumpNextPlaceholder: () => void;
  onClear: () => void;
}

export const LatexEditor: React.FC<LatexEditorProps> = ({
  value,
  hasError,
  textareaRef,
  onChange,
  onJumpNextPlaceholder,
  onClear,
}) => {
  const hasPlaceholders = value.includes(PLACEHOLDER_CHAR);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && hasPlaceholders) {
      e.preventDefault();
      onJumpNextPlaceholder();
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="fx-equation-latex-input"
          className="text-xs font-semibold text-foreground"
        >
          Equation Input
          <span className="ml-1.5 font-normal text-muted-foreground">
            (click symbols above, or type to fill □ slots)
          </span>
        </label>

        <div className="flex items-center gap-1.5">
          {hasPlaceholders && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onJumpNextPlaceholder}
              className="h-7 gap-1 px-2 text-[11px]"
              title="Jump to next □ placeholder (Tab)"
            >
              <ArrowRight className="h-3 w-3 text-[#0066FF]" />
              Next □
            </Button>
          )}
          {value.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
            >
              <Eraser className="h-3 w-3" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <textarea
        ref={textareaRef}
        id="fx-equation-latex-input"
        rows={3}
        value={value}
        spellCheck={false}
        onKeyDown={handleKeyDown}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Click symbols above (e.g. Fraction, √x, Matrix) or type MathJax LaTeX directly..."
        className={cn(
          'w-full rounded-xl border bg-muted/35 p-3 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2',
          hasError && value.trim()
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
            : 'border-border focus:border-[#0066FF] focus:ring-[#0066FF]/20',
        )}
      />
    </div>
  );
};
